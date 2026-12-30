import "server-only";

import { randomUUID } from "node:crypto";
import type { Readable } from "node:stream";

import { writeAuditLog } from "@/features/audit/service";
import type { AuditActor } from "@/features/audit/types";
import { prisma } from "@/lib/prisma";

import { FILE_TYPES } from "./constants";
import { AttachmentError } from "./errors";
import { getAccessRule } from "./registry";
import { storage } from "./storage";
import type { AttachmentRow } from "./types";

export async function listAttachments(
  resourceType: string,
  resourceId: string,
): Promise<AttachmentRow[]> {
  const { type, rule } = getAccessRule(resourceType);
  await rule.assertRead(resourceId);

  const rows = await prisma.attachment.findMany({
    where: { resourceType: type, resourceId, deletedAt: null },
    orderBy: { createdAt: "desc" },
    include: { uploadedBy: { select: { name: true } } },
  });

  return rows.map((row) => ({
    id: row.id,
    originalName: row.originalName,
    size: row.size,
    uploadedByName: row.uploadedBy.name,
    createdAt: row.createdAt,
  }));
}

export async function uploadAttachment(input: {
  resourceType: string;
  resourceId: string;
  fileName: string;
  body: Readable;
  actor: AuditActor;
}) {
  const { type, rule } = getAccessRule(input.resourceType);
  // 先校验权限，再接收文件
  const { label } = await rule.assertWrite(input.resourceId);

  const originalName = input.fileName.replace(/[\\/\u0000-\u001f]/g, "_").trim();
  const ext = originalName.split(".").pop()?.toLowerCase() ?? "";

  if (originalName.length > 200 || !Object.hasOwn(FILE_TYPES, ext)) {
    throw new AttachmentError("文件名过长或文件类型不支持");
  }

  const fileType = FILE_TYPES[ext as keyof typeof FILE_TYPES];
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const storageKey = `${now.getFullYear()}/${month}/${randomUUID()}.${ext}`;

  const size = await storage.save(storageKey, input.body);

  try {
    const head = await storage.head(storageKey, fileType.magic.length);
    if (size === 0 || !head.equals(Buffer.from(fileType.magic))) {
      throw new AttachmentError("文件内容与扩展名不符");
    }

    await prisma.$transaction(async (tx) => {
      const file = await tx.attachment.create({
        data: {
          resourceType: type,
          resourceId: input.resourceId,
          originalName,
          storageKey,
          mimeType: fileType.mime,
          size,
          uploadedById: input.actor.id,
        },
      });

      await writeAuditLog(tx, input.actor, {
        action: "attachment.upload",
        targetType: type,
        targetId: input.resourceId,
        targetLabel: label,
        details: { attachmentId: file.id, fileName: originalName, size },
      });
    });
  } catch (error) {
    // 文件不在数据库事务里，失败时手动清理
    await storage.remove(storageKey);
    throw error;
  }
}

// 按 ID 取附件，并按它所属的业务记录校验权限
async function findAttachment(id: string, mode: "assertRead" | "assertWrite") {
  const file = await prisma.attachment.findFirst({
    where: { id, deletedAt: null },
  });
  if (!file) throw new AttachmentError("附件不存在", 404);

  const { type, rule } = getAccessRule(file.resourceType);
  const { label } = await rule[mode](file.resourceId);

  return { file, type, label };
}

export async function openAttachment(id: string) {
  const { file } = await findAttachment(id, "assertRead");
  return { file, stream: await storage.open(file.storageKey) };
}

// 软删除，物理文件保留，便于误删恢复
export async function deleteAttachment(id: string, actor: AuditActor) {
  const { file, type, label } = await findAttachment(id, "assertWrite");

  await prisma.$transaction(async (tx) => {
    await tx.attachment.update({
      where: { id: file.id },
      data: { deletedAt: new Date() },
    });

    await writeAuditLog(tx, actor, {
      action: "attachment.delete",
      targetType: type,
      targetId: file.resourceId,
      targetLabel: label,
      details: { attachmentId: file.id, fileName: file.originalName },
    });
  });
}

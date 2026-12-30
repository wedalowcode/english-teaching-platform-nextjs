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

// 查询附件列表
export async function listAttachments(
  resourceType: string,
  resourceId: string,
): Promise<AttachmentRow[]> {
  const { type, rule } = getAccessRule(resourceType);

  // 查询前先检查业务数据权限
  await rule.assertRead(resourceId);

  const rows = await prisma.attachment.findMany({
    where: {
      resourceType: type,
      resourceId,
      deletedAt: null,
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      uploadedBy: {
        select: {
          name: true,
        },
      },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    originalName: row.originalName,
    size: row.size,
    uploadedByName: row.uploadedBy.name,
    createdAt: row.createdAt,
  }));
}

// 上传附件
export async function uploadAttachment(input: {
  resourceType: string;
  resourceId: string;
  fileName: string;
  body: Readable;
  actor: AuditActor;
}) {
  const { type, rule } = getAccessRule(input.resourceType);

  // 先检查权限，再接收文件
  const { label } = await rule.assertWrite(input.resourceId);

  // 清理文件名中的路径分隔符和控制字符
  const originalName = input.fileName
    .replace(/[\\/\u0000-\u001f]/g, "_")
    .trim();

  const ext = originalName.split(".").pop()?.toLowerCase() ?? "";

  if (
    originalName.length === 0 ||
    originalName.length > 200 ||
    !Object.hasOwn(FILE_TYPES, ext)
  ) {
    throw new AttachmentError("文件名无效或文件类型不支持");
  }

  const fileType = FILE_TYPES[ext as keyof typeof FILE_TYPES];

  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");

  // 物理文件名使用随机 UUID
  const storageKey =
    `${now.getFullYear()}/${month}/${randomUUID()}.${ext}`;

  // 先写入磁盘
  const size = await storage.save(storageKey, input.body);

  try {
    // 检查文件真实内容
    const head = await storage.head(
      storageKey,
      fileType.magic.length,
    );

    if (
      size === 0 ||
      !head.equals(Buffer.from(fileType.magic))
    ) {
      throw new AttachmentError("文件内容与扩展名不符");
    }

    // 数据库记录和审计日志放在同一个事务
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
        details: {
          attachmentId: file.id,
          fileName: originalName,
          size,
        },
      });
    });
  } catch (error) {
    // 文件不在数据库事务里，失败时手动清理
    await storage.remove(storageKey);
    throw error;
  }
}

// 根据附件 ID 查询，并检查所属业务对象的权限
async function findAttachment(
  id: string,
  mode: "assertRead" | "assertWrite",
) {
  const file = await prisma.attachment.findFirst({
    where: {
      id,
      deletedAt: null,
    },
  });

  if (!file) {
    throw new AttachmentError("附件不存在", 404);
  }

  const { type, rule } = getAccessRule(file.resourceType);

  const { label } = await rule[mode](file.resourceId);

  return {
    file,
    type,
    label,
  };
}

// 打开附件，供下载和预览接口使用
export async function openAttachment(id: string) {
  const { file } = await findAttachment(id, "assertRead");

  return {
    file,
    stream: await storage.open(file.storageKey),
  };
}

// 删除附件：只做软删除，保留物理文件
export async function deleteAttachment(
  id: string,
  actor: AuditActor,
) {
  const { file, type, label } = await findAttachment(
    id,
    "assertWrite",
  );

  await prisma.$transaction(async (tx) => {
    await tx.attachment.update({
      where: {
        id: file.id,
      },
      data: {
        deletedAt: new Date(),
      },
    });

    await writeAuditLog(tx, actor, {
      action: "attachment.delete",
      targetType: type,
      targetId: file.resourceId,
      targetLabel: label,
      details: {
        attachmentId: file.id,
        fileName: file.originalName,
      },
    });
  });
}
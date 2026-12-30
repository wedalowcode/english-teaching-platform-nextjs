import { beforeEach, describe, expect, it, vi } from "vitest";

import { randomUUID } from "node:crypto";
import { readdir } from "node:fs/promises";
import { Readable } from "node:stream";

import { prisma } from "@/lib/prisma";

import { requireUser } from "@/features/auth/session";

import { PermissionDeniedError } from "@/features/permissions/access";

import { deleteCustomer } from "@/features/customers/service";

import {
  AttachmentError,
  CustomerHasAttachmentsError,
} from "@/features/files/errors";

import {
  deleteAttachment,
  listAttachments,
  openAttachment,
  uploadAttachment,
} from "@/features/files/service";

import { storage } from "@/features/files/storage";
import { MAX_FILE_SIZE } from "@/features/files/constants";

import type { PermissionCode } from "@/features/permissions/constants";
import type { AuditActor } from "@/features/audit/types";

// 只模拟登录会话
vi.mock("@/features/auth/session", () => ({
  requireUser: vi.fn(),
}));

const PDF_CONTENT = Buffer.from("%PDF-1.4\n% test pdf");

// 创建 SELF 数据范围的用户
async function createOperator(
  permissions: PermissionCode[],
  scope: "SELF" | "ALL" = "SELF",
) {
  const user = await prisma.user.create({
    data: {
      id: randomUUID(),
      name: "测试销售",
      email: `${randomUUID()}@test.local`,
      status: "active",
    },
  });

  const role = await prisma.role.create({
    data: {
      name: "测试角色",
      code: `operator_${randomUUID()}`,
      isSystem: false,
    },
  });

  await prisma.rolePermission.createMany({
    data: permissions.map((permission) => ({
      roleId: role.id,
      permission,
    })),
  });

  await prisma.roleDataScope.create({
    data: {
      roleId: role.id,
      resource: "customer",
      scope,
    },
  });

  await prisma.userRole.create({
    data: {
      userId: user.id,
      roleId: role.id,
    },
  });

  return user;
}

// 创建客户
async function createCustomer(ownerId: string) {
  return prisma.customer.create({
    data: {
      name: "测试客户",
      phone: "13800000000",
      source: "referral",
      ownerId,
    },
  });
}

// 设置当前登录用户
function loginAs(user: {
  id: string;
  name: string;
  email: string;
  status: string | null;
}) {
  vi.mocked(requireUser).mockResolvedValue(
    user as Awaited<ReturnType<typeof requireUser>>,
  );
}

// 构造审计操作人
function actorOf(user: {
  id: string;
  name: string;
  email: string;
}): AuditActor {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

// 读取完整流内容
async function readStream(stream: Readable) {
  const chunks: Buffer[] = [];

  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk));
  }

  return Buffer.concat(chunks);
}

// 获取测试上传目录
function uploadRoot() {
  const dir = process.env.UPLOAD_DIR;

  if (!dir) {
    throw new Error("缺少 UPLOAD_DIR");
  }

  return dir;
}

// 列出测试上传目录中的所有物理文件
async function listUploadedFiles() {
  try {
    const entries = await readdir(uploadRoot(), {
      recursive: true,
      withFileTypes: true,
    });

    return entries.filter((entry) => entry.isFile());
  } catch {
    return [];
  }
}

// 上传测试 PDF
async function uploadPdf(input: {
  actor: AuditActor;
  resourceId: string;
  fileName?: string;
  content?: Buffer;
}) {
  return uploadAttachment({
    resourceType: "customer",
    resourceId: input.resourceId,
    fileName: input.fileName ?? "资料.pdf",
    body: Readable.from([input.content ?? PDF_CONTENT]),
    actor: input.actor,
  });
}

describe("附件管理 Service", () => {
  beforeEach(() => {
    vi.mocked(requireUser).mockReset();
  });

  it("上传 PDF 成功并写入附件记录和审计日志", async () => {
    const owner = await createOperator(["customer:read", "customer:update"]);

    const customer = await createCustomer(owner.id);

    loginAs(owner);

    await uploadPdf({
      actor: actorOf(owner),
      resourceId: customer.id.toString(),
    });

    const saved = await prisma.attachment.findFirstOrThrow({
      where: {
        resourceType: "customer",
        resourceId: customer.id.toString(),
        deletedAt: null,
      },
    });

    expect(saved.originalName).toBe("资料.pdf");
    expect(saved.mimeType).toBe("application/pdf");
    expect(saved.size).toBe(PDF_CONTENT.length);
    expect(saved.uploadedById).toBe(owner.id);

    // 物理文件已经写入磁盘
    const content = await readStream(await storage.open(saved.storageKey));

    expect(content.equals(PDF_CONTENT)).toBe(true);

    const audit = await prisma.auditLog.findFirst({
      where: {
        action: "attachment.upload",
        targetId: customer.id.toString(),
      },
    });

    expect(audit?.actorId).toBe(owner.id);

    expect(audit?.details).toMatchObject({
      attachmentId: saved.id,
      fileName: "资料.pdf",
      size: PDF_CONTENT.length,
    });
  });

  it("文件名中的路径分隔符会被清理", async () => {
    const owner = await createOperator(["customer:read", "customer:update"]);

    const customer = await createCustomer(owner.id);

    loginAs(owner);

    await uploadPdf({
      actor: actorOf(owner),
      resourceId: customer.id.toString(),
      fileName: "../../说明.pdf",
    });

    const saved = await prisma.attachment.findFirstOrThrow({
      where: {
        resourceId: customer.id.toString(),
        deletedAt: null,
      },
    });

    expect(saved.originalName).toBe(".._.._说明.pdf");
  });

  it("文件内容与扩展名不符时拒绝上传并清理物理文件", async () => {
    const owner = await createOperator(["customer:read", "customer:update"]);

    const customer = await createCustomer(owner.id);

    loginAs(owner);

    await expect(
      uploadPdf({
        actor: actorOf(owner),
        resourceId: customer.id.toString(),
        fileName: "伪装.pdf",
        content: Buffer.from("plain text"),
      }),
    ).rejects.toThrow("文件内容与扩展名不符");

    const attachmentCount = await prisma.attachment.count();

    expect(attachmentCount).toBe(0);
    expect(await listUploadedFiles()).toHaveLength(0);

    const auditCount = await prisma.auditLog.count();

    expect(auditCount).toBe(0);
  });

  it("不支持的文件类型被拒绝", async () => {
    const owner = await createOperator(["customer:read", "customer:update"]);

    const customer = await createCustomer(owner.id);

    loginAs(owner);

    await expect(
      uploadPdf({
        actor: actorOf(owner),
        resourceId: customer.id.toString(),
        fileName: "备注.txt",
      }),
    ).rejects.toThrow("文件名无效或文件类型不支持");

    expect(await prisma.attachment.count()).toBe(0);
    expect(await listUploadedFiles()).toHaveLength(0);
  });

  it("超过 10MB 的文件被拒绝并清理物理文件", async () => {
    const owner = await createOperator(["customer:read", "customer:update"]);

    const customer = await createCustomer(owner.id);

    loginAs(owner);

    await expect(
      uploadPdf({
        actor: actorOf(owner),
        resourceId: customer.id.toString(),
        fileName: "超大.pdf",
        content: Buffer.alloc(MAX_FILE_SIZE + 1, 0x25),
      }),
    ).rejects.toThrow("文件不能超过 10MB");

    expect(await prisma.attachment.count()).toBe(0);
    expect(await listUploadedFiles()).toHaveLength(0);
  });

  it("SELF 用户不能访问其他人的客户附件", async () => {
    const owner = await createOperator(["customer:read", "customer:update"]);

    const other = await createOperator(["customer:read", "customer:update"]);

    const customer = await createCustomer(owner.id);

    loginAs(owner);

    await uploadPdf({
      actor: actorOf(owner),
      resourceId: customer.id.toString(),
    });

    const attachment = await prisma.attachment.findFirstOrThrow({
      where: {
        resourceId: customer.id.toString(),
        deletedAt: null,
      },
    });

    loginAs(other);

    await expect(
      listAttachments("customer", customer.id.toString()),
    ).rejects.toThrow("客户不存在或无权访问");

    await expect(openAttachment(attachment.id)).rejects.toThrow(
      "客户不存在或无权访问",
    );

    await expect(
      uploadPdf({
        actor: actorOf(other),
        resourceId: customer.id.toString(),
      }),
    ).rejects.toThrow("客户不存在或无权访问");

    await expect(
      deleteAttachment(attachment.id, actorOf(other)),
    ).rejects.toThrow("客户不存在或无权访问");

    const saved = await prisma.attachment.findUniqueOrThrow({
      where: {
        id: attachment.id,
      },
    });

    expect(saved.deletedAt).toBeNull();
  });

  it("只有查看权限的用户可以查看和下载，但不能上传和删除", async () => {
    // 客户归属于只读用户，由拥有 ALL 范围的用户先上传附件
    const reader = await createOperator(["customer:read"]);

    const uploader = await createOperator(
      ["customer:read", "customer:update"],
      "ALL",
    );

    const customer = await createCustomer(reader.id);

    loginAs(uploader);

    await uploadPdf({
      actor: actorOf(uploader),
      resourceId: customer.id.toString(),
    });

    const attachment = await prisma.attachment.findFirstOrThrow({
      where: {
        resourceId: customer.id.toString(),
        deletedAt: null,
      },
    });

    loginAs(reader);

    const rows = await listAttachments("customer", customer.id.toString());

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: attachment.id,
      originalName: "资料.pdf",
      uploadedByName: uploader.name,
    });

    const opened = await openAttachment(attachment.id);
    const content = await readStream(opened.stream);

    expect(content.equals(PDF_CONTENT)).toBe(true);

    await expect(
      uploadPdf({
        actor: actorOf(reader),
        resourceId: customer.id.toString(),
        fileName: "新资料.pdf",
      }),
    ).rejects.toThrow(PermissionDeniedError);

    await expect(
      deleteAttachment(attachment.id, actorOf(reader)),
    ).rejects.toThrow(PermissionDeniedError);

    const saved = await prisma.attachment.findUniqueOrThrow({
      where: {
        id: attachment.id,
      },
    });

    expect(saved.deletedAt).toBeNull();
  });

  it("删除附件为软删除并写入审计日志", async () => {
    const owner = await createOperator(["customer:read", "customer:update"]);

    const customer = await createCustomer(owner.id);

    loginAs(owner);

    await uploadPdf({
      actor: actorOf(owner),
      resourceId: customer.id.toString(),
    });

    const attachment = await prisma.attachment.findFirstOrThrow({
      where: {
        resourceId: customer.id.toString(),
        deletedAt: null,
      },
    });

    await deleteAttachment(attachment.id, actorOf(owner));

    const saved = await prisma.attachment.findUniqueOrThrow({
      where: {
        id: attachment.id,
      },
    });

    expect(saved.deletedAt).not.toBeNull();

    // 物理文件保留
    expect(await listUploadedFiles()).toHaveLength(1);

    expect(
      await listAttachments("customer", customer.id.toString()),
    ).toHaveLength(0);

    await expect(openAttachment(attachment.id)).rejects.toThrow(
      "附件不存在",
    );

    const audit = await prisma.auditLog.findFirst({
      where: {
        action: "attachment.delete",
        targetId: customer.id.toString(),
      },
    });

    expect(audit?.actorId).toBe(owner.id);

    expect(audit?.details).toMatchObject({
      attachmentId: attachment.id,
      fileName: "资料.pdf",
    });
  });

  it("存在未删除附件的客户不能删除，软删除附件后可以删除客户", async () => {
    const owner = await createOperator([
      "customer:read",
      "customer:update",
      "customer:delete",
    ]);

    const customer = await createCustomer(owner.id);

    loginAs(owner);

    await uploadPdf({
      actor: actorOf(owner),
      resourceId: customer.id.toString(),
    });

    const attachment = await prisma.attachment.findFirstOrThrow({
      where: {
        resourceId: customer.id.toString(),
        deletedAt: null,
      },
    });

    await expect(
      deleteCustomer(customer.id.toString(), actorOf(owner)),
    ).rejects.toThrow(CustomerHasAttachmentsError);

    const stillExists = await prisma.customer.findUnique({
      where: {
        id: customer.id,
      },
    });

    expect(stillExists).not.toBeNull();

    await deleteAttachment(attachment.id, actorOf(owner));

    await deleteCustomer(customer.id.toString(), actorOf(owner));

    const deleted = await prisma.customer.findUnique({
      where: {
        id: customer.id,
      },
    });

    expect(deleted).toBeNull();
  });

  it("不支持的业务类型被拒绝", async () => {
    await expect(
      listAttachments("student", "1"),
    ).rejects.toThrow(AttachmentError);

    await expect(
      listAttachments("student", "1"),
    ).rejects.toThrow("不支持的附件类型");
  });
});

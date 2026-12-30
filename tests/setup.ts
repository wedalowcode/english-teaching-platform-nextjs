import {
  afterAll,
  beforeEach,
} from "vitest";

import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { prisma } from "@/lib/prisma";

// 测试上传文件写入独立临时目录，避免污染项目 uploads
const testUploadDir = join(
  tmpdir(),
  "english-teaching-platform-test-uploads",
);

process.env.UPLOAD_DIR = testUploadDir;

// 检查测试数据库连接
function assertTestDatabase() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("缺少 DATABASE_URL");
  }

  if (process.env.NODE_ENV !== "test") {
    throw new Error("测试必须在 NODE_ENV=test 环境中执行");
  }

  if (process.env.ALLOW_TEST_DATABASE_RESET !== "1") {
    throw new Error("没有明确允许清理测试数据库");
  }

  const url = new URL(connectionString);

  const databaseName = decodeURIComponent(
    url.pathname.replace(/^\/+/, ""),
  );

  if (!databaseName.endsWith("_test")) {
    throw new Error(
      `拒绝清理非测试数据库：${databaseName}`,
    );
  }
}

// 每个用例执行前清理数据
beforeEach(async () => {
  assertTestDatabase();

  await prisma.auditLog.deleteMany();

  await prisma.attachment.deleteMany();

  await prisma.customerStageLog.deleteMany();

  await prisma.customerFollowUp.deleteMany();

  await prisma.customer.deleteMany();

  await prisma.roleDataScope.deleteMany();

  await prisma.rolePermission.deleteMany();

  await prisma.userRole.deleteMany();

  await prisma.role.deleteMany();

  await prisma.user.deleteMany();

  // 清理测试上传目录
  await rm(testUploadDir, { recursive: true, force: true });
});

// 测试结束后释放数据库连接
afterAll(async () => {
  await rm(testUploadDir, { recursive: true, force: true });

  await prisma.$disconnect();
});
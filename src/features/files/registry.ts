import "server-only";

import { customerAttachmentAccess } from "@/features/customers/attachment-access";

import { AttachmentError } from "./errors";

export type AttachmentAccess = {
  // 检查查看权限
  assertRead: (
    resourceId: string,
  ) => Promise<{ label: string }>;

  // 检查修改权限
  assertWrite: (
    resourceId: string,
  ) => Promise<{ label: string }>;
};

// 支持附件的业务模块
const registry = {
  customer: customerAttachmentAccess,
} satisfies Record<string, AttachmentAccess>;

export type ResourceType = keyof typeof registry;

export function getAccessRule(resourceType: string) {
  if (!Object.hasOwn(registry, resourceType)) {
    throw new AttachmentError("不支持的附件类型");
  }

  const type = resourceType as ResourceType;

  return {
    type,
    rule: registry[type],
  };
}
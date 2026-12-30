import "server-only";

import { customerAttachmentAccess } from "@/features/customers/attachment-access";

import { AttachmentError } from "./errors";

export type AttachmentAccess = {
  // 无权访问时抛错；返回业务记录名称，用于审计
  assertRead: (resourceId: string) => Promise<{ label: string }>;
  assertWrite: (resourceId: string) => Promise<{ label: string }>;
};

// 新业务要支持附件，在这里登记一行
const registry = {
  customer: customerAttachmentAccess,
} satisfies Record<string, AttachmentAccess>;

export type ResourceType = keyof typeof registry;

export function getAccessRule(resourceType: string) {
  if (!Object.hasOwn(registry, resourceType)) {
    throw new AttachmentError("不支持的附件类型");
  }
  const type = resourceType as ResourceType;
  return { type, rule: registry[type] };
}

import "server-only";

import { AttachmentError } from "@/features/files/errors";
import { assertPermission } from "@/features/permissions/access";
import { prisma } from "@/lib/prisma";

import { getCustomerScopeWhere } from "./service";

// 查询客户，并检查当前用户的数据范围
async function findInScope(resourceId: string) {
  const customer = /^\d+$/.test(resourceId)
    ? await prisma.customer.findFirst({
        where: {
          id: BigInt(resourceId),
          ...(await getCustomerScopeWhere()),
        },
        select: {
          name: true,
        },
      })
    : null;

  if (!customer) {
    throw new AttachmentError("客户不存在或无权访问", 404);
  }

  return {
    label: customer.name,
  };
}

// 客户附件权限
export const customerAttachmentAccess = {
  // 查看附件需要客户查看权限
  async assertRead(resourceId: string) {
    await assertPermission("customer:read");

    return findInScope(resourceId);
  },

  // 上传和删除附件需要客户修改权限
  async assertWrite(resourceId: string) {
    await assertPermission("customer:update");

    return findInScope(resourceId);
  },
};
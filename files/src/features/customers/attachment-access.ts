import "server-only";

import { AttachmentError } from "@/features/files/errors";
import { assertPermission } from "@/features/permissions/access";
import { prisma } from "@/lib/prisma";

import { getCustomerScopeWhere } from "./service";

async function findInScope(resourceId: string) {
  const customer = /^\d+$/.test(resourceId)
    ? await prisma.customer.findFirst({
        where: { id: BigInt(resourceId), ...(await getCustomerScopeWhere()) },
        select: { name: true },
      })
    : null;

  if (!customer) throw new AttachmentError("客户不存在或无权访问", 404);
  return { label: customer.name };
}

// 查看附件需要查看权限，上传和删除需要修改权限
export const customerAttachmentAccess = {
  async assertRead(resourceId: string) {
    await assertPermission("customer:read");
    return findInScope(resourceId);
  },
  async assertWrite(resourceId: string) {
    await assertPermission("customer:update");
    return findInScope(resourceId);
  },
};

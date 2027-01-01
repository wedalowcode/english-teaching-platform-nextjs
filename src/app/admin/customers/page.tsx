import PageContainer from "@/components/common/PageContainer";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { requireUser } from "@/features/auth/session";

import { loadListPage } from "@/lib/list-page";

import { CustomerTable } from "@/features/customers/components/customer-table";

import { customerListParamsSchema } from "@/features/customers/schema";

import { listCustomers } from "@/features/customers/service";

import { can, requirePermission } from "@/features/permissions/access";

type CustomersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// 页面需要实时查询数据库
export const instant = false;

export default async function CustomersPage({
  searchParams,
}: CustomersPageProps) {
  // 检查客户查看权限
  await requirePermission("customer:read");

  // 获取当前登录用户
  const currentUser = await requireUser();

  // 判断是否有新增客户权限
  const canCreate = await can("customer:create");

  const canUpdate = await can("customer:update");
  const canDelete = await can("customer:delete");
  const canFollow = await can("customer:follow");

  // 校验查询参数并查询客户列表
  const { params, rows, total } = await loadListPage({
    searchParams,
    schema: customerListParamsSchema,
    path: "/admin/customers",
    fetchList: listCustomers,
  });

  return (
    <PageContainer>
      <Card>
        <CardHeader>
          <CardTitle>客户列表</CardTitle>

          <CardDescription>
            当前符合查询条件的客户共 {total} 位。
          </CardDescription>
        </CardHeader>

        <CardContent>
          <CustomerTable
            rows={rows}
            total={total}
            params={params}
            currentUser={{
              id: currentUser.id,
              name: currentUser.name,
              phone: null,
            }}
            canCreate={canCreate}
            canUpdate={canUpdate}
            canDelete={canDelete}
            canFollow={canFollow}
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}

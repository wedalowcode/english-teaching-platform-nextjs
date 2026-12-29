import { redirect } from "next/navigation";

import PageContainer from "@/components/common/PageContainer";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { requireUser } from "@/features/auth/session";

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
  
  // 读取 URL 参数
  const rawParams = await searchParams;

  // 校验查询参数
  const parsed = customerListParamsSchema.safeParse(rawParams);

  // 参数不合法时使用默认条件
  const params = parsed.success
    ? parsed.data
    : customerListParamsSchema.parse({});

  // 查询客户列表
  const { rows, total } = await listCustomers(params);

  // 计算总页数
  const totalPages = Math.max(1, Math.ceil(total / params.pageSize));

  // 当前页超过总页数时修正 URL
  if (params.page > totalPages) {
    const query = new URLSearchParams();

    // 保留原来的搜索和排序参数
    for (const [key, value] of Object.entries(rawParams)) {
      if (Array.isArray(value)) {
        value.forEach((item) => {
          query.append(key, item);
        });
      } else if (value !== undefined) {
        query.set(key, value);
      }
    }

    query.set("page", String(totalPages));

    redirect(`/admin/customers?${query.toString()}`);
  }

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

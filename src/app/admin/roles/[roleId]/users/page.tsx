import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import PageContainer from "@/components/common/PageContainer";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { Button } from "@/components/ui/button";

import { RoleUsersTable } from "@/features/roles/components/role-users-table";

import { roleMemberListParamsSchema } from "@/features/roles/schema";

import { listRoleMembers } from "@/features/roles/service";

import { requirePermission } from "@/features/permissions/access";

// 页面参数
type RoleUsersPageProps = {
  params: Promise<{
    roleId: string;
  }>;

  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// 页面依赖请求时数据，允许导航时阻塞
export const instant = false;

export default async function RoleUsersPage({
  params,
  searchParams,
}: RoleUsersPageProps) {
  // 必须拥有分配用户权限才能访问
  await requirePermission("role:assign_users");

  // 读取路由参数和查询参数
  const { roleId } = await params;
  const rawParams = await searchParams;

  // 校验查询参数
  const parsed = roleMemberListParamsSchema.safeParse(rawParams);

  const queryParams = parsed.success
    ? parsed.data
    : roleMemberListParamsSchema.parse({});

  // 查询角色成员
  const result = await listRoleMembers(roleId, queryParams);

  // 角色不存在
  if (!result) {
    notFound();
  }

  const { role, rows, total } = result;

  // 计算总页数
  const totalPages = Math.max(1, Math.ceil(total / queryParams.pageSize));

  // 当前页超过总页数时修正 URL
  if (queryParams.page > totalPages) {
    const query = new URLSearchParams();

    // 保留原来的搜索参数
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

    redirect(`/admin/roles/${roleId}/users?${query.toString()}`);
  }

  return (
    <PageContainer>
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>{role.name} - 成员管理</CardTitle>
              <p className="mt-2 text-sm text-muted-foreground">
                查看当前角色已经分配的用户
              </p>
            </div>

            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href="/admin/roles" />}
            >
              返回角色列表
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          <RoleUsersTable
            roleId={role.id}
            roleName={role.name}
            rows={rows}
            total={total}
            params={queryParams}
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}

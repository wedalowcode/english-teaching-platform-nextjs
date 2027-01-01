import PageContainer from "@/components/common/PageContainer";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { RoleTable } from "@/features/roles/components/role-table";

import {
  roleListParamsSchema,
} from "@/features/roles/schema";

import {
  listRoles,
} from "@/features/roles/service";

import { requirePermission } from "@/features/permissions/access";

import { loadListPage } from "@/lib/list-page";

type RolesPageProps = {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
};

// 页面依赖请求时数据，允许导航时阻塞，不做 instant 校验
export const instant = false;

export default async function RolesPage({
  searchParams,
}: RolesPageProps) {
  // 只有管理员可以访问角色管理
  await requirePermission("role:read");

  // 校验查询参数并查询角色列表
  const { params, rows, total } = await loadListPage({
    searchParams,
    schema: roleListParamsSchema,
    path: "/admin/roles",
    fetchList: listRoles,
  });

  return (
    <PageContainer>

      <Card>
        <CardHeader>
          <CardTitle>
            角色列表
          </CardTitle>

        </CardHeader>

        <CardContent>
          <RoleTable
            rows={rows}
            total={total}
            params={params}
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}
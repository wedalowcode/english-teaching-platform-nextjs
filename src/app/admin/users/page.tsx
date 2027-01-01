import PageContainer from "@/components/common/PageContainer";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { UserTable } from "@/features/users/components/user-table";

import {
  userListParamsSchema,
} from "@/features/users/schema";

import {
  listUsers,
} from "@/features/users/service";
import { requirePermission } from "@/features/permissions/access";

import { loadListPage } from "@/lib/list-page";
type UsersPageProps = {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
};

// 列表需要读取 URL 参数并实时查询数据库，无法提供静态外壳，
// 因此允许这条路由阻塞渲染（布局上的 instant 不会覆盖子路由）
export const instant = false;

export default async function UsersPage({
  searchParams,
}: UsersPageProps) {
  // 必须拥有查看用户权限才能进入用户管理
  await requirePermission("user:read");

  // 校验查询参数并查询用户列表
  const { params, rows, total } = await loadListPage({
    searchParams,
    schema: userListParamsSchema,
    path: "/admin/users",
    fetchList: listUsers,
  });

  return (
    <PageContainer>
      <Card>
        <CardHeader>
          <CardTitle>用户列表</CardTitle>
        </CardHeader>

        <CardContent>
          <UserTable
            rows={rows}
            total={total}
            params={params}
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}
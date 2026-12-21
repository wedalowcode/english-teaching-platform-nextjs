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
  // 读取 URL 参数
  const rawParams = await searchParams;

  // 校验查询参数
  const parsed = userListParamsSchema.safeParse(rawParams);

  // 参数不合法时，使用默认查询条件
  const params = parsed.success
    ? parsed.data
    : userListParamsSchema.parse({});

  // 调用 Service 查询用户
  const { rows, total } = await listUsers(params);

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
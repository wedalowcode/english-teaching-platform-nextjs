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
import { redirect } from "next/navigation";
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

  // 删除最后一条记录后，URL 可能还停在一个已经不存在的页码
  const totalPages = Math.max(
    1,
    Math.ceil(total / params.pageSize),
  );

  if (params.page > totalPages) {
    const query = new URLSearchParams();

    // 保留原有的搜索、筛选和排序参数，只修正页码
    for (const [key, value] of Object.entries(rawParams)) {
      if (Array.isArray(value)) {
        value.forEach((item) => query.append(key, item));
      } else if (value !== undefined) {
        query.set(key, value);
      }
    }

    query.set("page", String(totalPages));

    redirect(`/admin/users?${query.toString()}`);
  }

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
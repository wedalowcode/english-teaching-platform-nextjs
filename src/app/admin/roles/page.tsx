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

import { redirect } from "next/navigation";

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

  // 读取 URL 参数
  const rawParams = await searchParams;

  // 校验查询参数
  const parsed = roleListParamsSchema.safeParse(rawParams);

  // 参数不合法时使用默认条件
  const params = parsed.success
    ? parsed.data
    : roleListParamsSchema.parse({});

  // 查询角色列表
  const { rows, total } = await listRoles(params);

  // 计算总页数
  const totalPages = Math.max(
    1,
    Math.ceil(total / params.pageSize),
  );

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

    redirect(`/admin/roles?${query.toString()}`);
  }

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
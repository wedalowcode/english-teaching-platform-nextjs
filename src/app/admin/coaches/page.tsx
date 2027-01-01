import PageContainer from "@/components/common/PageContainer";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  can,
  requirePermission,
} from "@/features/permissions/access";

import { loadListPage } from "@/lib/list-page";

import { CoachTable } from "@/features/coaches/components/coach-table";

import { coachListParamsSchema } from "@/features/coaches/schema";

import { listCoaches } from "@/features/coaches/service";


type CoachesPageProps = {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
};

// 页面需要实时查询数据库
export const instant = false;

export default async function CoachesPage({
  searchParams,
}: CoachesPageProps) {
  // 检查教练查看权限
  await requirePermission("coach:read");
  // 检查教练新增权限
  const canCreate = await can("coach:create");

  // 检查教练修改权限
  const canUpdate = await can("coach:update");

  // 校验查询参数并查询教练列表
  const { params, rows, total } = await loadListPage({
    searchParams,
    schema: coachListParamsSchema,
    path: "/admin/coaches",
    fetchList: listCoaches,
  });

  return (
    <PageContainer>
      <Card>
        <CardHeader>
          <CardTitle>教练列表</CardTitle>

          <CardDescription>
            当前符合查询条件的教练共 {total} 位。
          </CardDescription>
        </CardHeader>

        <CardContent>
          <CoachTable
            rows={rows}
            total={total}
            params={params}
            canCreate={canCreate}
            canUpdate={canUpdate}
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}
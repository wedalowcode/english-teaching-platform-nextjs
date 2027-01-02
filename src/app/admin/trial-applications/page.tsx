import PageContainer from "@/components/common/PageContainer";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { requirePermission } from "@/features/permissions/access";

import { loadListPage } from "@/lib/list-page";

import { TrialApplicationTable } from "@/features/trial-applications/components/trial-application-table";

import {
  trialApplicationListParamsSchema,
} from "@/features/trial-applications/schema";

import {
  listTrialApplications,
} from "@/features/trial-applications/service";

type TrialApplicationsPageProps = {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
};

// 页面需要实时查询数据库
export const instant = false;

export default async function TrialApplicationsPage({
  searchParams,
}: TrialApplicationsPageProps) {
  // 检查试听申请查看权限
  await requirePermission("trial_application:read");

  // 校验 URL 参数并查询试听申请
  const { params, rows, total } = await loadListPage({
    searchParams,
    schema: trialApplicationListParamsSchema,
    path: "/admin/trial-applications",
    fetchList: listTrialApplications,
  });

  return (
    <PageContainer>
      <Card>
        <CardHeader>
          <CardTitle>试听申请</CardTitle>

          <CardDescription>
            当前符合查询条件的试听申请共 {total} 条。
          </CardDescription>
        </CardHeader>

        <CardContent>
          <TrialApplicationTable
            rows={rows}
            total={total}
            params={params}
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}
import { redirect } from "next/navigation";

import PageContainer from "@/components/common/PageContainer";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { requirePermission } from "@/features/permissions/access";

import {
  auditLogListParamsSchema,
} from "@/features/audit/schema";

import {
  listAuditLogs,
} from "@/features/audit/service";

import {
  AuditLogTable,
} from "@/features/audit/components/audit-log-table";

// 页面参数
type AuditLogsPageProps = {
  searchParams: Promise<
    Record<string, string | string[] | undefined>
  >;
};

// 页面依赖请求时数据，允许导航时阻塞
export const instant = false;

export default async function AuditLogsPage({
  searchParams,
}: AuditLogsPageProps) {
  // 必须拥有审计日志查看权限
  await requirePermission("audit:read");

  // 读取 URL 参数
  const rawParams = await searchParams;

  // 校验查询参数
  const parsed =
    auditLogListParamsSchema.safeParse(rawParams);

  // 参数不合法时使用默认条件
  const params = parsed.success
    ? parsed.data
    : auditLogListParamsSchema.parse({});

  // 查询审计日志
  const { rows, total } = await listAuditLogs(params);

  // 计算总页数
  const totalPages = Math.max(
    1,
    Math.ceil(total / params.pageSize),
  );

  // 当前页超过总页数时修正 URL
  if (params.page > totalPages) {
    const query = new URLSearchParams();

    // 保留原来的筛选条件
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

    redirect(`/admin/audit-logs?${query.toString()}`);
  }

  return (
    <PageContainer>
      <Card>
        <CardHeader>
          <CardTitle>
            审计日志
          </CardTitle>
        </CardHeader>

        <CardContent>
          <AuditLogTable
            rows={rows}
            total={total}
            params={params}
          />
        </CardContent>
      </Card>
    </PageContainer>
  );
}
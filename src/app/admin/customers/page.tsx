import PageHeader from "@/components/common/PageHeader";
import PageContainer from "@/components/common/PageContainer";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

import { prisma } from "@/lib/prisma";

// 页面需要实时查询数据库，无法提供静态外壳，
// 因此允许这条路由阻塞渲染（布局上的 instant 不会覆盖子路由）
export const instant = false;

export default async function CustomersPage() {
  const customers = await prisma.customer.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <PageContainer>
      <PageHeader
        title="客户管理"
        description="管理客户资料和业务跟进记录"
        action={
          <Button>
            新增客户
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>客户列表</CardTitle>

          <CardDescription>
            当前共有 {customers.length} 位客户。
          </CardDescription>
        </CardHeader>

        <CardContent>
          {customers.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              暂无客户数据
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="px-4 py-3 font-medium">客户 ID</th>
                    <th className="px-4 py-3 font-medium">姓名</th>
                    <th className="px-4 py-3 font-medium">手机号</th>
                    <th className="px-4 py-3 font-medium">客户来源</th>
                    <th className="px-4 py-3 font-medium">创建时间</th>
                  </tr>
                </thead>

                <tbody>
                  {customers.map((customer) => (
                    <tr
                      key={customer.id.toString()}
                      className="border-b last:border-0"
                    >
                      <td className="px-4 py-3">
                        {customer.id.toString()}
                      </td>

                      <td className="px-4 py-3">
                        {customer.name}
                      </td>

                      <td className="px-4 py-3">
                        {customer.phone}
                      </td>

                      <td className="px-4 py-3">
                        {customer.source || "-"}
                      </td>

                      <td className="px-4 py-3">
                        {customer.createdAt.toLocaleString("zh-CN", {
                          timeZone: "Asia/Shanghai",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </PageContainer>
  );
}
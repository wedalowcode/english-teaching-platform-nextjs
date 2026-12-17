import PageHeader from "@/components/common/PageHeader";
import PageContainer from "@/components/common/PageContainer";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function RolesPage() {
  return (
    <PageContainer>
      <PageHeader
        title="角色管理"
        description="管理系统角色和角色配置"
      />

      <Card>
        <CardHeader>
          <CardTitle>角色列表</CardTitle>

          <CardDescription>
            查看和管理系统中的角色。
          </CardDescription>
        </CardHeader>

        <CardContent>
          <p className="text-sm text-muted-foreground">
            角色数据将在后续教程中接入数据库。
          </p>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
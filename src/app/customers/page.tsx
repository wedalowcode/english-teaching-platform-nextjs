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

export default function CustomersPage() {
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
            查看和管理业务客户。
          </CardDescription>
        </CardHeader>

        <CardContent>
          <p className="text-sm text-muted-foreground">
            客户数据将在后续教程中接入数据库。
          </p>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
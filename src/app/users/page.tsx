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

export default function UsersPage() {
  return (
    <PageContainer>
      <PageHeader
        title="用户管理"
        description="管理系统中的用户信息"
        action={
          <Button>
            新增用户
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>用户列表</CardTitle>

          <CardDescription>
            查看和管理系统中的所有用户。
          </CardDescription>
        </CardHeader>

        <CardContent>
          <p className="text-sm text-muted-foreground">
            用户数据将在后续教程中接入数据库。
          </p>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
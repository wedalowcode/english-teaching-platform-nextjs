import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">无权访问</h1>

      <p className="text-sm text-muted-foreground">
        当前账号没有访问该页面的权限，请联系管理员。
      </p>

      <Button nativeButton={false} render={<Link href="/admin" />}>
        返回后台首页
      </Button>
    </div>
  );
}

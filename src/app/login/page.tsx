import { redirect } from "next/navigation";

import { getSession } from "@/features/auth/session";

import LoginForm from "@/features/auth/components/login-form";

// 登录页需要读取会话后决定是否跳转，必须先完成数据访问再渲染
export const instant = false;

export default async function LoginPage() {
  // 获取当前登录会话
  const session = await getSession();

  // 已登录且账号状态正常，直接进入后台
  if (session && session.user.status === "active") {
    redirect("/admin");
  }

  return <LoginForm />;
}
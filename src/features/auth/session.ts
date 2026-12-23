import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/features/auth/auth";

// 获取当前登录会话
export const getSession = cache(async () => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  return session;
});

// 要求用户必须登录
export async function requireUser() {
  const session = await getSession();

  // 未登录，跳转登录页面
  if (!session) {
    redirect("/login");
  }

  // 账号已禁用，不允许继续访问
  if (session.user.status !== "active") {
    redirect("/login");
  }

  return session.user;
}
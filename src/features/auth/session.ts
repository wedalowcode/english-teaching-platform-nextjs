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

// 判断用户是否是管理员
export function isAdmin(user: { email: string }) {
  const admins = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  return admins.includes(user.email.toLowerCase());
}

// 要求当前用户必须是管理员
export async function requireAdmin() {
  const user = await requireUser();

  if (!isAdmin(user)) {
    redirect("/admin");
  }

  return user;
}
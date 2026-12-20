import { redirect } from "next/navigation";

import { requireUser } from "@/features/auth/session";

// 根路径需要先校验登录状态，无法作为静态页面提前返回
export const instant = false;

export default async function Home() {
  // 未登录或账号被禁用，requireUser 会跳转到登录页
  await requireUser();

  // 已登录用户直接进入后台
  redirect("/admin");
}

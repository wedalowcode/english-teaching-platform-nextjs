import "server-only";

import { headers } from "next/headers";
import type { AuditActor } from "./types";

type UserInfo = {
  id: string;
  name: string;
  email: string;
};

export async function getAuditActor(
  user: UserInfo
): Promise<AuditActor> {
  const requestHeaders = await headers();

  const forwardedFor = requestHeaders.get("x-forwarded-for");

  // 只有在自己的反向代理可信且已正确配置时，
  // 才能信任代理传入的 IP。
  const ip =
    forwardedFor?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip") ||
    undefined;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    ip,
    userAgent: requestHeaders.get("user-agent") ?? undefined,
  };
}
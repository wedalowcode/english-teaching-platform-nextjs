import { NextResponse, type NextRequest } from "next/server";

// Better Auth 默认的会话 cookie 名称
// 生产环境的 https 站点会带 __Secure- 前缀，因此只匹配关键字
const SESSION_COOKIE = "session_token";

export function proxy(request: NextRequest) {
  // 这里只做最粗的一层预检查：连会话 cookie 都没有，就不必进入渲染流程
  // cookie 是否伪造、是否过期、用户是否已被禁用，仍然由 requireUser 判断
  const hasSessionCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.includes(SESSION_COOKIE));

  if (!hasSessionCookie) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  // 只拦后台路由，静态资源和图片不经过代理层
  matcher: ["/admin/:path*"],
};

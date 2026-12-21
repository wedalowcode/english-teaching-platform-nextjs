"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { SidebarTrigger } from "@/components/ui/sidebar";

import { adminMenus } from "@/config/menu";

import { UserMenu } from "@/features/profile/components/user-menu";

type AdminHeaderProps = {
  user: {
    name: string;
    email: string;
    phone: string | null;
  };
};

// 把分组菜单拍平，方便按路径查找当前菜单
const menuEntries = adminMenus.flatMap((group) =>
  group.items.map((item) => ({
    ...item,
    groupTitle: group.title,
  }))
);

// 在所有菜单里找出与当前路径匹配的最长 href
function getCurrentMenu(pathname: string) {
  return menuEntries
    .filter(
      (item) =>
        pathname === item.href ||
        pathname.startsWith(`${item.href}/`)
    )
    .sort((a, b) => b.href.length - a.href.length)[0];
}

function BreadcrumbSeparator() {
  return (
    <ChevronRight className="size-3.5 shrink-0" />
  );
}

export default function AdminHeader({ user }: AdminHeaderProps) {
  const pathname = usePathname();

  const current = getCurrentMenu(pathname);

  // /admin 本身就是首页，只显示一级
  const isHome = !current || current.href === "/admin";

  return (
    <header className="flex h-14 items-center gap-4 border-b px-6">
      <SidebarTrigger />

      <nav
        aria-label="面包屑"
        className="flex flex-1 items-center gap-1.5 text-sm text-muted-foreground"
      >
        {isHome ? (
          <span className="font-medium text-foreground">
            首页
          </span>
        ) : (
          <>
            <Link
              href="/admin"
              className="transition-colors hover:text-foreground"
            >
              首页
            </Link>

            <BreadcrumbSeparator />

            <span>{current.groupTitle}</span>

            <BreadcrumbSeparator />

            <span className="font-medium text-foreground">
              {current.title}
            </span>
          </>
        )}
      </nav>

      <UserMenu
        name={user.name}
        email={user.email}
        phone={user.phone}
      />
    </header>
  );
}

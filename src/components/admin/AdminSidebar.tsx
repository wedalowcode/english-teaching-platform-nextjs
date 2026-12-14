"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

import { adminMenus } from "@/config/menu";

// 判断某个 href 是否匹配当前路径
function isMatch(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

// 在所有菜单里找出最长匹配的 href
const allHrefs = adminMenus.flatMap((g) => g.items.map((i) => i.href));

function getActiveHref(pathname: string) {
  return allHrefs
    .filter((href) => isMatch(pathname, href))
    .sort((a, b) => b.length - a.length)[0];
}

export default function AdminSidebar() {
  const pathname = usePathname();
  const activeHref = getActiveHref(pathname);
  // 点击后立刻高亮，不等路由完成
  // 记录点击的菜单，以及点击时所在的 pathname
  const [pending, setPending] = useState<{
    href: string;
    from: string;
  } | null>(null);

  // 只有 pathname 还没变化时，临时高亮才有效
  const currentHref =
    pending && pending.from === pathname ? pending.href : activeHref;

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="px-2 py-3">
          <h2 className="text-lg font-bold">英语教学平台</h2>

          <p className="text-xs text-muted-foreground">管理后台</p>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {adminMenus.map((group) => (
          <SidebarGroup key={group.title}>
            <SidebarGroupLabel>{group.title}</SidebarGroupLabel>

            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={item.href === currentHref}
                        onClick={() => {
                          setPending({
                            href: item.href,
                            from: pathname,
                          });
                        }}
                        render={<Link href={item.href} />}
                        className="data-active:bg-primary data-active:text-primary-foreground data-active:font-medium"
                      >
                        <Icon />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}

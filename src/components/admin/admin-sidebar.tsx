"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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
import { useCan } from "@/features/permissions/provider";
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

  // 根据当前路由计算真正选中的菜单
  const activeHref = getActiveHref(pathname);
  const can = useCan();

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="px-2 py-3">
          <h2 className="text-lg font-bold">英语教学平台</h2>
          <p className="text-xs text-muted-foreground">管理后台</p>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {adminMenus.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.permission || can(item.permission),
          );

          if (visibleItems.length === 0) {
            return null;
          }

          return (
            <SidebarGroup key={group.title}>
              <SidebarGroupLabel>{group.title}</SidebarGroupLabel>

              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleItems.map((item) => {
                    const Icon = item.icon;

                    return (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          isActive={item.href === activeHref}
                          render={<Link href={item.href} />}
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
          );
        })}
      </SidebarContent>
    </Sidebar>
  );
}

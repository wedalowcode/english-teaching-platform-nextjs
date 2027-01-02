import type { LucideIcon } from "lucide-react";

import {
  LayoutDashboard,
  Users,
  Shield,
  UserRound,
  GraduationCap,
  BookOpen,
  ScrollText,
  CalendarPlus
} from "lucide-react";
import type { PermissionCode } from "@/features/permissions/constants";
export type MenuItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  permission?: PermissionCode;
};

export type MenuGroup = {
  title: string;
  items: MenuItem[];
};

export const adminMenus: MenuGroup[] = [
  {
    title: "工作台",
    items: [
      {
        title: "首页",
        href: "/admin",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "系统管理",
    items: [
      {
        title: "用户管理",
        href: "/admin/users",
        icon: Users,
        permission: "user:read",
      },
      {
        title: "角色管理",
        href: "/admin/roles",
        icon: Shield,
        permission: "role:read",
      },
      {
        title: "审计日志",
        href: "/admin/audit-logs",
        icon: ScrollText,
        permission: "audit:read",
      },
    ],
  },
  {
    title: "教学管理",
    items: [
      {
        title: "客户管理",
        href: "/admin/customers",
        icon: UserRound,
        permission: "customer:read",
      },
      {
        title: "试听申请",
        href: "/admin/trial-applications",
        icon: CalendarPlus,
        permission: "trial_application:read",
      },
      {
        title: "学员管理",
        href: "/admin/students",
        icon: GraduationCap,
      },
      {
        title: "教练管理",
        href: "/admin/coaches",
        icon: BookOpen,
        permission: "coach:read",
      },
    ],
  },
];

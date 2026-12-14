"use client";

import { SidebarTrigger } from "@/components/ui/sidebar";

export default function AdminHeader() {
  return (
    <header className="flex h-14 items-center gap-4 border-b px-6">
      <SidebarTrigger />

      <div className="flex-1">
        <span className="text-sm text-muted-foreground">
          英语教学平台管理后台
        </span>
      </div>

      <div className="text-sm">
        管理员
      </div>
    </header>
  );
}
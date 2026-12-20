"use client";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { UserMenu } from "@/features/profile/components/user-menu";
type AdminHeaderProps = {
  user: {
    name: string;
    email: string;
    phone: string | null;
  };
};
export default function AdminHeader({ user }: AdminHeaderProps) {
  
  return (
    <header className="flex h-14 items-center gap-4 border-b px-6">
      <SidebarTrigger />

      <div className="flex-1">
        <span className="text-sm text-muted-foreground">
          英语教学平台管理后台
        </span>
      </div>

      <div className="text-sm">
        <UserMenu name={user.name} email={user.email} phone={user.phone} />
      </div>
    </header>
  );
}

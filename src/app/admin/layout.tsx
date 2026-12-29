import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import AdminSidebar from "@/components/admin/admin-sidebar";
import AdminHeader from "@/components/admin/admin-header";

import { requireUser } from "@/features/auth/session";
import { getAccess } from "@/features/permissions/access";
import { PermissionProvider } from "@/features/permissions/provider";
// 后台布局需要先读取会话做登录校验，无法作为静态外壳提前返回
export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 要求用户必须登录
  const user = await requireUser();
  const access = await getAccess();
  return (
    <PermissionProvider
      value={{
        isSuperAdmin: access.isSuperAdmin,
        permissions: access.permissions,
      }}
    >
      <SidebarProvider>
        <AdminSidebar />

        <SidebarInset className="min-w-0">
          <AdminHeader
            user={{
              name: user.name,
              email: user.email,
              phone: user.phone ?? null,
            }}
          />

          <main className="flex-1 bg-gray-50 p-6">{children}</main>
        </SidebarInset>
      </SidebarProvider>
    </PermissionProvider>
  );
}

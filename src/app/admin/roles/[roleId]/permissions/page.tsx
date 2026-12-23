import { notFound } from "next/navigation";

import PageContainer from "@/components/common/PageContainer";

import { requirePermission } from "@/features/permissions/access";

import { getRolePermissionAssignment } from "@/features/roles/service";

import { RolePermissionForm } from "@/features/roles/components/role-permission-form";

// 页面参数
type RolePermissionsPageProps = {
  params: Promise<{
    roleId: string;
  }>;
};

// 页面依赖请求时数据，允许导航时阻塞
export const instant = false;

export default async function RolePermissionsPage({
  params,
}: RolePermissionsPageProps) {
  // 必须拥有分配权限权限才能访问
  await requirePermission("role:assign_permission");

  // 获取角色 ID
  const { roleId } = await params;

  // 查询角色和权限
  const role = await getRolePermissionAssignment(roleId);

  // 角色不存在
  if (!role) {
    notFound();
  }

  return (
    <PageContainer>
      <RolePermissionForm
        key={
          [...role.permissions].sort().join() +
          ":" +
          role.dataScopes
            .map((item) => `${item.resource}:${item.scope}`)
            .sort()
            .join()
        }
        roleId={role.id}
        roleName={role.name}
        roleCode={role.code}
        isSystem={role.isSystem}
        initialPermissions={role.permissions}
        initialDataScopes={role.dataScopes}
      />
    </PageContainer>
  );
}

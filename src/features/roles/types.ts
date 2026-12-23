import type { UserStatus } from "@/features/users/constants";
import type { PermissionCode } from "@/features/permissions/constants";
import type {
  DataResource,
  DataScope,
} from "@/features/permissions/data-scope-constants";
// 角色列表数据类型
export type RoleListRow = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  isSystem: boolean;
  createdAt: Date;
};

// 角色成员列表数据类型
export type RoleMemberListRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: UserStatus;
  assignedAt: Date;
};

// 可添加成员的用户列表数据类型
export type RoleSelectableUserRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: UserStatus;
  createdAt: Date;
};

// 候选用户分页查询结果
export type RoleSelectableUsersResult = {
  rows: RoleSelectableUserRow[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
};

// 角色权限分配数据
export type RolePermissionAssignment = {
  id: string;
  name: string;
  code: string;
  isSystem: boolean;
  permissions: PermissionCode[];

  // 角色的数据范围
  dataScopes: {
    resource: DataResource;
    scope: DataScope;
  }[];
};
import type { UserStatus } from "@/features/users/constants";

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
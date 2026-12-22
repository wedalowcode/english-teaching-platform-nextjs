// 角色列表数据类型
export type RoleListRow = {
  id: string;
  name: string;
  code: string;
  description: string | null;
  isSystem: boolean;
  createdAt: Date;
};
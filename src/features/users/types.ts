import type { UserStatus } from "./constants";

export type UserListRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: UserStatus;
  createdAt: Date;
};

// 人员选择器的候选项
export type UserOption = {
  id: string;
  name: string;
  phone: string | null;
};
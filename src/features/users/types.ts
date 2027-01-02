import type { UserStatus } from "./constants";

export type UserListRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: UserStatus;
  createdAt: Date;
};
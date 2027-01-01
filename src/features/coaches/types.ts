import type { CoachStatus } from "./constants";

// 教练列表数据类型
export type CoachListRow = {
  id: string;
  name: string;
  phone: string;
  school: string | null;
  status: CoachStatus;
  createdAt: Date;
  updatedAt: Date;
};
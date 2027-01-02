import type { TrialApplicationStatus } from "./constants";

// 试听申请列表数据类型
export type TrialApplicationListRow = {
  id: string;

  // 关联客户信息
  customerId: string;
  customerName: string;
  customerPhone: string;

  // 学生信息
  studentName: string;
  studentGrade: string;

  // 试听申请信息
  preferredTime: string;
  remark: string | null;
  status: TrialApplicationStatus;

  // 申请人信息
  createdById: string;
  createdByName: string;

  // 创建时间
  createdAt: Date;
};
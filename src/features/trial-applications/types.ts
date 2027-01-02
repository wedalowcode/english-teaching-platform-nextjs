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

// 学生候选项
export type TrialStudentOption = {
  id: string;
  name: string;
  grade: string;
};

// 教练候选项
export type TrialCoachOption = {
  id: string;
  name: string;
  phone: string;
  userId: string;
};

// 试听申请办理详情
export type TrialApplicationProcessData = {
  application: {
    id: string;
    studentName: string;
    studentGrade: string;
    preferredTime: string;
    remark: string | null;
    status: string;
    createdAt: Date;

    customer: {
      id: string;
      name: string;
      phone: string;
      stage: string;
    };

    createdByName: string;
    handledByName: string | null;

    student: {
      id: string;
      name: string;
      grade: string;
      remark: string | null;
    } | null;

    lesson: {
      id: string;
      startsAt: Date;
      endsAt: Date;
      meetingUrl: string | null;
      status: string;
      coach: {
        id: string;
        name: string;
        userId: string;
      };
    } | null;
  };

  students: TrialStudentOption[];
  coaches: TrialCoachOption[];
};
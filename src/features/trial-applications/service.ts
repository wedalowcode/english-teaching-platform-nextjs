import "server-only";

import { Prisma } from "@/generated/prisma/client";

import { paginate } from "@/lib/paginate";
import { prisma } from "@/lib/prisma";

import {
  assertPermission,
  can,
  getAccess,
  requirePermission,
} from "@/features/permissions/access";

import type {
  TrialApplicationListParams,
  CreateStudentForTrialValues,
  RejectTrialApplicationValues,
  ScheduleTrialLessonValues,
} from "./schema";

import type {
  TrialApplicationListRow,
  TrialApplicationProcessData,
} from "./types";
import { writeAuditLog } from "@/features/audit/service";
import type { AuditActor } from "@/features/audit/types";

import { TrialApplicationCannotProcessError, TrialApplicationNotFoundError, TrialApplicationStudentAlreadyAssignedError, TrialApplicationStudentRequiredError, TrialLessonScheduleConflictError, TrialCoachUnavailableError, TrialLessonStartTimeError, TrialStudentNotFoundError } from "./errors";
function toBeijingDate(value: string) {
  return new Date(`${value}:00+08:00`);
}
// 查询试听申请列表
export async function listTrialApplications(
  params: TrialApplicationListParams,
) {
  // 必须拥有查看试听申请权限
  await requirePermission("trial_application:read");

  const { q, status, sort, order } = params;

  // 判断当前用户是否可以查看全部申请
  const readAll = await can("trial_application:read_all");

  // 获取当前用户
  const access = await getAccess();

  // 构造查询条件
  const where: Prisma.TrialApplicationWhereInput = {};

  // 代理只能查看自己提交的申请
  if (!readAll) {
    where.createdById = access.user.id;
  }

  // 关键词搜索
  const like = { contains: q, mode: "insensitive" as const };

  if (q) {
    where.OR = [
      { studentName: like },
      { studentGrade: like },
      { customer: { name: like } },
      { customer: { phone: like } },
      { createdBy: { name: like } },
    ];
  }

  // 按申请状态筛选
  if (status) {
    where.status = status;
  }

  // 主排序字段 + id 作为第二排序字段
  const orderBy = {
    [sort]: order,
  } as Prisma.TrialApplicationOrderByWithRelationInput;

  // 查询当前页数据和总记录数
  const { items: applications, total } = await paginate(
    params,
    (range) =>
      prisma.trialApplication.findMany({
        where,
        orderBy: [orderBy, { id: "desc" }],
        ...range,

        // 只返回列表需要的字段
        select: {
          id: true,
          studentName: true,
          studentGrade: true,
          preferredTime: true,
          remark: true,
          status: true,
          createdById: true,
          createdAt: true,

          // 关联客户
          customer: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },

          // 申请人
          createdBy: {
            select: {
              name: true,
            },
          },
        },
      }),
    prisma.trialApplication.count({
      where,
    }),
  );

  // 转换为客户端列表数据
  const rows: TrialApplicationListRow[] = applications.map((application) => ({
    id: application.id.toString(),

    customerId: application.customer.id.toString(),
    customerName: application.customer.name,
    customerPhone: application.customer.phone,

    studentName: application.studentName,
    studentGrade: application.studentGrade,

    preferredTime: application.preferredTime,
    remark: application.remark,

    // 数据库状态直接映射，不将未知状态伪装成待处理
    status: application.status as TrialApplicationListRow["status"],

    createdById: application.createdById,
    createdByName: application.createdBy.name,

    createdAt: application.createdAt,
  }));

  return {
    rows,
    total,
  };
}


// 查询试听申请办理详情
export async function getTrialApplicationProcessData(
  applicationId: string,
): Promise<TrialApplicationProcessData> {
  await requirePermission("trial_application:review");

  const application = await prisma.trialApplication.findUnique({
    where: {
      id: BigInt(applicationId),
    },

    select: {
      id: true,
      studentName: true,
      studentGrade: true,
      preferredTime: true,
      remark: true,
      status: true,
      createdAt: true,

      customer: {
        select: {
          id: true,
          name: true,
          phone: true,
          stage: true,
        },
      },

      createdBy: {
        select: {
          name: true,
        },
      },

      handledBy: {
        select: {
          name: true,
        },
      },

      student: {
        select: {
          id: true,
          name: true,
          grade: true,
          remark: true,
        },
      },

      lessons: {
        where: {
          type: "trial",
          status: "scheduled",
        },
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        select: {
          id: true,
          startsAt: true,
          endsAt: true,
          meetingUrl: true,
          status: true,
          coach: {
            select: {
              id: true,
              name: true,
              userId: true,
            },
          },
        },
      },
    },
  });

  if (!application) {
    throw new TrialApplicationNotFoundError();
  }

  // 查询当前客户名下的学生
  const students = await prisma.student.findMany({
    where: {
      customerId: application.customer.id,
    },
    orderBy: {
      name: "asc",
    },
    select: {
      id: true,
      name: true,
      grade: true,
    },
  });

  // 查询启用的教练及其系统账号
  const coaches = await prisma.coach.findMany({
    where: {
      status: "active",
      user: {
        status: "active",
      },
    },
    orderBy: {
      name: "asc",
    },
    select: {
      id: true,
      name: true,
      phone: true,
      userId: true,
    },
  });

  const lesson = application.lessons[0] ?? null;

  return {
    application: {
      id: application.id.toString(),
      studentName: application.studentName,
      studentGrade: application.studentGrade,
      preferredTime: application.preferredTime,
      remark: application.remark,
      status: application.status,
      createdAt: application.createdAt,

      customer: {
        id: application.customer.id.toString(),
        name: application.customer.name,
        phone: application.customer.phone,
        stage: application.customer.stage,
      },

      createdByName: application.createdBy.name,
      handledByName: application.handledBy?.name ?? null,

      student: application.student
        ? {
            id: application.student.id.toString(),
            name: application.student.name,
            grade: application.student.grade,
            remark: application.student.remark,
          }
        : null,

      lesson: lesson
        ? {
            id: lesson.id.toString(),
            startsAt: lesson.startsAt,
            endsAt: lesson.endsAt,
            meetingUrl: lesson.meetingUrl,
            status: lesson.status,
            coach: {
              id: lesson.coach.id.toString(),
              name: lesson.coach.name,
              userId: lesson.coach.userId,
            },
          }
        : null,
    },

    students: students.map((student) => ({
      id: student.id.toString(),
      name: student.name,
      grade: student.grade,
    })),

    coaches: coaches.map((coach) => ({
      id: coach.id.toString(),
      name: coach.name,
      phone: coach.phone,
      userId: coach.userId,
    })),
  };
}

// 开始办理试听申请
export async function startTrialApplication(
  applicationId: string,
  actor: AuditActor,
) {
  await assertPermission("trial_application:review");

  return prisma.$transaction(
    async (tx) => {
      const application = await tx.trialApplication.findUnique({
        where: {
          id: BigInt(applicationId),
        },
        select: {
          id: true,
          studentName: true,
          status: true,
        },
      });

      if (!application) {
        throw new TrialApplicationNotFoundError();
      }

      // 已经开始办理，不重复修改处理人和时间
      if (application.status === "processing") {
        return;
      }

      if (application.status !== "pending") {
        throw new TrialApplicationCannotProcessError();
      }

      // 使用状态作为更新条件，避免并发开始办理
      const result = await tx.trialApplication.updateMany({
        where: {
          id: application.id,
          status: "pending",
        },
        data: {
          status: "processing",
          handledById: actor.id,
          handledAt: new Date(),
        },
      });

      if (result.count !== 1) {
        throw new TrialApplicationCannotProcessError();
      }

      await writeAuditLog(tx, actor, {
        action: "trial_application.process",
        targetType: "trial_application",
        targetId: application.id.toString(),
        targetLabel: application.studentName,
        details: {
          fromStatus: "pending",
          toStatus: "processing",
        },
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

// 为试听申请创建学生档案
export async function createStudentForTrialApplication(
  applicationId: string,
  values: CreateStudentForTrialValues,
  actor: AuditActor,
) {
  await assertPermission("trial_application:review");

  return prisma.$transaction(
    async (tx) => {
      const application = await tx.trialApplication.findUnique({
        where: {
          id: BigInt(applicationId),
        },
        select: {
          id: true,
          customerId: true,
          studentId: true,
          status: true,
          studentName: true,
        },
      });

      if (!application) {
        throw new TrialApplicationNotFoundError();
      }

      if (application.status !== "processing") {
        throw new TrialApplicationCannotProcessError();
      }

      if (application.studentId) {
        throw new TrialApplicationStudentAlreadyAssignedError();
      }

      const student = await tx.student.create({
        data: {
          customerId: application.customerId,
          name: values.name,
          grade: values.grade,
          remark: values.remark || null,
          createdById: actor.id,
        },
      });

      await tx.trialApplication.update({
        where: {
          id: application.id,
        },
        data: {
          studentId: student.id,
        },
      });

      await writeAuditLog(tx, actor, {
        action: "trial_application.student.assign",
        targetType: "trial_application",
        targetId: application.id.toString(),
        targetLabel: application.studentName,
        details: {
          operation: "create_student",
          studentId: student.id.toString(),
          studentName: student.name,
          studentGrade: student.grade,
        },
      });

      return student;
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

// 将已有学生关联到试听申请
export async function linkTrialApplicationStudent(
  applicationId: string,
  studentId: string,
  actor: AuditActor,
) {
  await assertPermission("trial_application:review");

  return prisma.$transaction(
    async (tx) => {
      const application = await tx.trialApplication.findUnique({
        where: {
          id: BigInt(applicationId),
        },
        select: {
          id: true,
          customerId: true,
          studentId: true,
          status: true,
          studentName: true,
        },
      });

      if (!application) {
        throw new TrialApplicationNotFoundError();
      }

      if (application.status !== "processing") {
        throw new TrialApplicationCannotProcessError();
      }

      if (application.studentId) {
        throw new TrialApplicationStudentAlreadyAssignedError();
      }

      // 服务端再次检查学生归属
      const student = await tx.student.findFirst({
        where: {
          id: BigInt(studentId),
          customerId: application.customerId,
        },
        select: {
          id: true,
          name: true,
        },
      });

      if (!student) {
        throw new TrialStudentNotFoundError();
      }

      await tx.trialApplication.update({
        where: {
          id: application.id,
        },
        data: {
          studentId: student.id,
        },
      });

      await writeAuditLog(tx, actor, {
        action: "trial_application.student.assign",
        targetType: "trial_application",
        targetId: application.id.toString(),
        targetLabel: application.studentName,
        details: {
          operation: "link_existing_student",
          studentId: student.id.toString(),
          studentName: student.name,
        },
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

// 为试听申请安排课程
export async function scheduleTrialLesson(
  applicationId: string,
  values: ScheduleTrialLessonValues,
  actor: AuditActor,
) {
  await assertPermission("trial_application:review");

  const startsAt = toBeijingDate(values.startsAt);
  const endsAt = toBeijingDate(values.endsAt);

  if (
    Number.isNaN(startsAt.getTime()) ||
    Number.isNaN(endsAt.getTime()) ||
    startsAt <= new Date()
  ) {
    throw new TrialLessonStartTimeError();
  }

  return prisma.$transaction(
    async (tx) => {
      const application = await tx.trialApplication.findUnique({
        where: {
          id: BigInt(applicationId),
        },
        select: {
          id: true,
          customerId: true,
          studentId: true,
          status: true,
          studentName: true,
        },
      });

      if (!application) {
        throw new TrialApplicationNotFoundError();
      }

      if (application.status !== "processing") {
        throw new TrialApplicationCannotProcessError();
      }

      if (!application.studentId) {
        throw new TrialApplicationStudentRequiredError();
      }

      const coach = await tx.coach.findFirst({
        where: {
          id: BigInt(values.coachId),
          status: "active",
          user: {
            status: "active",
          },
        },
        select: {
          id: true,
          name: true,
        },
      });

      if (!coach) {
        throw new TrialCoachUnavailableError();
      }

      // 检查教练时间冲突
      const coachConflict = await tx.lesson.findFirst({
        where: {
          coachId: coach.id,
          status: "scheduled",
          startsAt: {
            lt: endsAt,
          },
          endsAt: {
            gt: startsAt,
          },
        },
        select: {
          id: true,
        },
      });

      // 检查学生时间冲突
      const studentConflict = await tx.lesson.findFirst({
        where: {
          studentId: application.studentId,
          status: "scheduled",
          startsAt: {
            lt: endsAt,
          },
          endsAt: {
            gt: startsAt,
          },
        },
        select: {
          id: true,
        },
      });

      if (coachConflict || studentConflict) {
        throw new TrialLessonScheduleConflictError();
      }

      // 创建试听课程
      const lesson = await tx.lesson.create({
        data: {
          studentId: application.studentId,
          coachId: coach.id,
          trialApplicationId: application.id,
          type: "trial",
          startsAt,
          endsAt,
          meetingUrl: values.meetingUrl,
          status: "scheduled",
          remark: values.remark || null,
          createdById: actor.id,
        },
      });

      // 更新试听申请
      await tx.trialApplication.update({
        where: {
          id: application.id,
        },
        data: {
          status: "scheduled",
        },
      });

      // 自动推进客户阶段
      const customer = await tx.customer.findUnique({
        where: {
          id: application.customerId,
        },
        select: {
          id: true,
          name: true,
          stage: true,
        },
      });

      if (
        customer &&
        ["new", "following"].includes(customer.stage)
      ) {
        const result = await tx.customer.updateMany({
          where: {
            id: customer.id,
            stage: customer.stage,
          },
          data: {
            stage: "trial_scheduled",
            stageChangedAt: new Date(),
          },
        });

        if (result.count !== 1) {
          throw new Error("客户阶段已经发生变化，请刷新后重试");
        }

        // 写入客户阶段历史
        await tx.customerStageLog.create({
          data: {
            customerId: customer.id,
            fromStage: customer.stage,
            toStage: "trial_scheduled",
            reason: "试听课程安排成功，自动推进客户阶段",
            createdById: actor.id,
          },
        });

        // 写入客户阶段审计日志
        await writeAuditLog(tx, actor, {
          action: "customer.stage.change",
          targetType: "customer",
          targetId: customer.id.toString(),
          targetLabel: customer.name,
          details: {
            fromStage: customer.stage,
            toStage: "trial_scheduled",
            auto: true,
            lessonId: lesson.id.toString(),
          },
        });
      }

      // 写入排课审计日志
      await writeAuditLog(tx, actor, {
        action: "trial_application.lesson.schedule",
        targetType: "trial_application",
        targetId: application.id.toString(),
        targetLabel: application.studentName,
        details: {
          lessonId: lesson.id.toString(),
          studentId: application.studentId.toString(),
          coachId: coach.id.toString(),
          coachName: coach.name,
          startsAt: startsAt.toISOString(),
          endsAt: endsAt.toISOString(),
        },
      });

      return lesson;
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}

// 无法安排试听
export async function rejectTrialApplication(
  applicationId: string,
  values: RejectTrialApplicationValues,
  actor: AuditActor,
) {
  await assertPermission("trial_application:review");

  return prisma.$transaction(
    async (tx) => {
      const application = await tx.trialApplication.findUnique({
        where: {
          id: BigInt(applicationId),
        },
        select: {
          id: true,
          status: true,
          studentName: true,
        },
      });

      if (!application) {
        throw new TrialApplicationNotFoundError();
      }

      if (
        application.status !== "pending" &&
        application.status !== "processing"
      ) {
        throw new TrialApplicationCannotProcessError();
      }

      const result = await tx.trialApplication.updateMany({
        where: {
          id: application.id,
          status: application.status,
        },
        data: {
          status: "rejected",
          handledById: actor.id,
          handledAt: new Date(),
        },
      });

      if (result.count !== 1) {
        throw new TrialApplicationCannotProcessError();
      }

      await writeAuditLog(tx, actor, {
        action: "trial_application.reject",
        targetType: "trial_application",
        targetId: application.id.toString(),
        targetLabel: application.studentName,
        details: {
          reason: values.reason,
          fromStatus: application.status,
          toStatus: "rejected",
        },
      });
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    },
  );
}
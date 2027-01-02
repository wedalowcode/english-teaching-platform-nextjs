export class TrialApplicationNotFoundError extends Error {
  constructor() {
    super("试听申请不存在，请刷新列表");
    this.name = "TrialApplicationNotFoundError";
  }
}

export class TrialApplicationCannotProcessError extends Error {
  constructor() {
    super("当前试听申请状态不允许执行此操作");
    this.name = "TrialApplicationCannotProcessError";
  }
}

export class TrialApplicationStudentAlreadyAssignedError extends Error {
  constructor() {
    super("该申请已经关联学生档案");
    this.name = "TrialApplicationStudentAlreadyAssignedError";
  }
}

export class TrialStudentNotFoundError extends Error {
  constructor() {
    super("学生档案不存在或不属于当前客户");
    this.name = "TrialStudentNotFoundError";
  }
}

export class TrialApplicationStudentRequiredError extends Error {
  constructor() {
    super("请先建立或关联学生档案");
    this.name = "TrialApplicationStudentRequiredError";
  }
}

export class TrialCoachUnavailableError extends Error {
  constructor() {
    super("教练不存在或已停用，请重新选择");
    this.name = "TrialCoachUnavailableError";
  }
}

export class TrialLessonScheduleConflictError extends Error {
  constructor() {
    super("教练或学生在该时间段已有课程，请重新安排");
    this.name = "TrialLessonScheduleConflictError";
  }
}

export class TrialLessonStartTimeError extends Error {
  constructor() {
    super("试听开始时间必须晚于当前时间");
    this.name = "TrialLessonStartTimeError";
  }
}
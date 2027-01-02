// 客户负责人不存在或不可用
export class CustomerOwnerUnavailableError extends Error {
  constructor() {
    super("客户负责人不存在或已被禁用");
    this.name = "CustomerOwnerUnavailableError";
  }
}

// 当前数据范围不允许分配给其他负责人
export class CustomerOwnerScopeError extends Error {
  constructor() {
    super("当前数据权限范围内只能将客户分配给自己");
    this.name = "CustomerOwnerScopeError";
  }
}

// 客户不存在，或者不在当前用户的数据范围内
export class CustomerNotFoundError extends Error {
  constructor() {
    super("客户不存在或无权修改，请刷新列表");
    this.name = "CustomerNotFoundError";
  }
}

// 客户已流失，需要先重新激活
export class CustomerLostError extends Error {
  constructor() {
    super("该客户已流失，请先重新激活后再操作");
    this.name = "CustomerLostError";
  }
}

// 客户存在跟进记录，不能删除
export class CustomerHasFollowUpsError extends Error {
  constructor() {
    super("该客户存在跟进记录，无法删除");
    this.name = "CustomerHasFollowUpsError";
  }
}

// 客户阶段流转不合法，或并发更新时阶段已经变化
export class CustomerStageTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CustomerStageTransitionError";
  }
}

// 客户存在阶段变更记录，不能删除
export class CustomerHasStageLogsError extends Error {
  constructor() {
    super("该客户存在阶段变更记录，无法删除");
    this.name = "CustomerHasStageLogsError";
  }
}

// 客户存在试听申请，不能删除
export class CustomerHasTrialApplicationsError extends Error {
  constructor() {
    super("该客户存在试听申请，不能删除");
    this.name = "CustomerHasTrialApplicationsError";
  }
}

// 客户已经存在相同学生的待处理申请
export class TrialApplicationPendingError extends Error {
  constructor() {
    super("该学生已有待处理的试听申请，请勿重复提交");
    this.name = "TrialApplicationPendingError";
  }
}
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
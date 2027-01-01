// 教练邮箱或手机号已经被使用
export class CoachAlreadyExistsError extends Error {
  constructor() {
    super("登录邮箱或教练手机号已经被使用");
    this.name = "CoachAlreadyExistsError";
  }
}

// 教练不存在
export class CoachNotFoundError extends Error {
  constructor() {
    super("教练不存在或已被删除");
    this.name = "CoachNotFoundError";
  }
}

// 教练手机号已经被使用
export class CoachPhoneAlreadyExistsError extends Error {
  constructor() {
    super("教练手机号已经被使用");
    this.name = "CoachPhoneAlreadyExistsError";
  }
}
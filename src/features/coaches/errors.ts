// 教练邮箱或手机号已经被使用
export class CoachAlreadyExistsError extends Error {
  constructor() {
    super("登录邮箱或教练手机号已经被使用");
    this.name = "CoachAlreadyExistsError";
  }
}
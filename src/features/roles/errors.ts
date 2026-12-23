// 角色编码已经存在
export class RoleCodeAlreadyExistsError extends Error {
  constructor() {
    super("角色编码已经存在");
    this.name = "RoleCodeAlreadyExistsError";
  }
}

// 系统角色不允许修改
export class ProtectedSystemRoleError extends Error {
  constructor() {
    super("系统角色不允许修改");
    this.name = "ProtectedSystemRoleError";
  }
}

// 系统角色不允许删除
export class ProtectedSystemRoleDeleteError extends Error {
  constructor() {
    super("系统角色不允许删除");
    this.name = "ProtectedSystemRoleDeleteError";
  }
}

// 角色存在关联成员，不允许删除
export class RoleHasMembersError extends Error {
  constructor() {
    super("该角色存在关联数据，无法删除");
    this.name = "RoleHasMembersError";
  }
}

// 非超管管理员不能维护超管角色成员
export class ProtectedSuperAdminMembersError extends Error {
  constructor() {
    super("不能管理超级管理员角色的成员");
    this.name = "ProtectedSuperAdminMembersError";
  }
}

// 不能管理权限超出自身范围的角色
export class ProtectedRoleScopeError extends Error {
  constructor() {
    super("不能管理权限超出自身范围的角色");
    this.name = "ProtectedRoleScopeError";
  }
}

// 不能分配自己没有的权限
export class CannotGrantPermissionError extends Error {
  constructor() {
    super("不能分配自己没有的权限");
    this.name = "CannotGrantPermissionError";
  }
}

// 不能移除、禁用或删除最后一名启用的超级管理员
export class LastSuperAdminMemberError extends Error {
  constructor() {
    super("不能移除、禁用或删除最后一名启用的超级管理员");
    this.name = "LastSuperAdminMemberError";
  }
}

// 只能添加启用状态的用户
export class DisabledUserCannotBeMemberError extends Error {
  constructor() {
    super("已禁用的用户不能加入角色");
    this.name = "DisabledUserCannotBeMemberError";
  }
}

// 角色不存在
export class RoleNotFoundError extends Error {
  constructor() {
    super("角色不存在");
    this.name = "RoleNotFoundError";
  }
}

// 系统角色不允许修改权限
export class ProtectedSystemRolePermissionError extends Error {
  constructor() {
    super("系统角色不允许修改权限");
    this.name = "ProtectedSystemRolePermissionError";
  }
}

// 不能授予超出自身范围的数据权限
export class CannotGrantDataScopeError extends Error {
  constructor() {
    super("不能授予超出自身范围的数据权限");
    this.name = "CannotGrantDataScopeError";
  }
}
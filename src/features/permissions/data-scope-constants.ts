// 数据范围资源清单
// 业务模块开发时，在这里注册对应资源
export const DATA_SCOPE_RESOURCES = [
  {
    resource: "customer",
    label: "客户管理",
    permission: "customer:read",
  },
] as const;

// 数据资源编码
export type DataResource =
  (typeof DATA_SCOPE_RESOURCES)[number]["resource"];

// 数据范围
export type DataScope = "SELF" | "ALL";

// 根据资源编码获取配置
export function getDataScopeResource(
  resource: string,
) {
  return DATA_SCOPE_RESOURCES.find(
    (item) => item.resource === resource,
  );
}
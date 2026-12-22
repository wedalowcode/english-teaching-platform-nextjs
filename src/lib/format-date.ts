// 统一的时间格式化
// 列表、详情等所有展示时间的位置都走这个函数，
// 避免各处重复写时区，也避免依赖运行环境的默认时区
export function formatDateTime(value: Date | string) {
  const date = value instanceof Date ? value : new Date(value);

  return date.toLocaleString("zh-CN", {
    timeZone: "Asia/Shanghai",
  });
}

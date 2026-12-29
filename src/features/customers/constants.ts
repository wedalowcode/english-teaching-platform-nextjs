import type { CustomerFollowUpMethod } from "./schema";
// 客户来源编码与显示名称
export const CUSTOMER_SOURCE_LABELS = {
  douyin: "抖音",
  wechat_video: "视频号",
  referral: "转介绍",
  other: "其他",
} as const;

// 客户来源编码
export type CustomerSource = keyof typeof CUSTOMER_SOURCE_LABELS;

// 根据来源编码获取显示名称
export function getCustomerSourceLabel(
  source: string | null,
) {
  if (!source) {
    return "-";
  }

  return (
    CUSTOMER_SOURCE_LABELS[
      source as CustomerSource
    ] ?? source
  );
}

// 判断来源编码是否合法
export function isCustomerSource(
  value: string | null,
): value is CustomerSource {
  return value !== null && value in CUSTOMER_SOURCE_LABELS;
}

// 客户列表每页显示数量
export const CUSTOMER_PAGE_SIZES = [
  10,
  20,
  50,
] as const;

// 客户列表允许排序的字段
export const CUSTOMER_SORT_FIELDS = [
  "name",
  "createdAt",
  "lastFollowAt",
  "nextFollowAt",
] as const;

// 跟进方式编码与显示名称
export const CUSTOMER_FOLLOW_UP_METHOD_LABELS: Record<
  CustomerFollowUpMethod,
  string
> = {
  phone: "电话",
  wechat: "微信",
  visit: "上门",
  other: "其他",
};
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

export const CUSTOMER_STAGE_LABELS = {
  new: "新线索",
  following: "跟进中",
  trial_scheduled: "已约试听",
  trialed: "已试听",
  enrolled: "已报名",
  lost: "已流失",
} as const;

export type CustomerStage = keyof typeof CUSTOMER_STAGE_LABELS;

// 阶段值从标签对象统一生成，避免重复维护
export const CUSTOMER_STAGE_VALUES = Object.keys(
  CUSTOMER_STAGE_LABELS,
) as [CustomerStage, ...CustomerStage[]];

export const CUSTOMER_STAGE_TRANSITIONS: Record<
  CustomerStage,
  CustomerStage[]
> = {
  new: ["following", "trial_scheduled", "lost"],
  following: ["trial_scheduled", "enrolled", "lost"],
  trial_scheduled: ["trialed", "following", "lost"],
  trialed: ["enrolled", "following", "lost"],
  enrolled: [],
  lost: ["following"],
};

export function getCustomerStageLabel(stage: string) {
  return (
    CUSTOMER_STAGE_LABELS[stage as CustomerStage] ?? stage
  );
}
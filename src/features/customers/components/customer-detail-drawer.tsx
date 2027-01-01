"use client";

import { useState } from "react";

import { DetailDrawer } from "@/components/common/detail-drawer";

import { useCan } from "@/features/permissions/provider";

import { formatDateTime } from "@/lib/format-date";

import { getCustomerSourceLabel } from "../constants";

import type { CustomerListRow } from "../types";

import { AttachmentManager } from "@/features/files/components/attachment-manager";

import { CustomerFollowUpPanel } from "./customer-follow-up-panel";

import { CustomerStagePanel } from "./customer-stage-panel";

type CustomerDetailDrawerProps = {
  customer: CustomerListRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CustomerDetailDrawer({
  customer,
  open,
  onOpenChange,
}: CustomerDetailDrawerProps) {
  const can = useCan();
  const canFollow = can("customer:follow");
  const canUpdate = can("customer:update");

  // 新增跟进记录后递增，用于刷新阶段面板
  const [followVersion, setFollowVersion] = useState(0);

  if (!customer) return null;

  return (
    <DetailDrawer
      title="客户详情"
      columns={2}
      open={open}
      onOpenChange={onOpenChange}
      items={[
        ["客户编号", customer.id],
        ["客户姓名", customer.name],
        ["联系电话", customer.phone],
        ["客户来源", getCustomerSourceLabel(customer.source)],
        ["客户负责人", customer.ownerName || "未分配"],
        ["客户创建人", customer.createdByName || "未知"],
        ["创建时间", formatDateTime(customer.createdAt)],
        ["最近更新时间", formatDateTime(customer.updatedAt)],
      ]}
    >
      <CustomerStagePanel
        key={`stage-${customer.id}`}
        customerId={customer.id}
        initialStage={customer.stage}
        open={open}
        refreshKey={followVersion}
      />
      <CustomerFollowUpPanel
        key={customer.id}
        customerId={customer.id}
        open={open}
        canFollow={canFollow}
        onSaved={() => {
          setFollowVersion((v) => v + 1);
        }}
      />
      <AttachmentManager
        key={`attachments-${customer.id}`}
        resourceType="customer"
        resourceId={customer.id}
        open={open}
        canUpload={canUpdate}
        canDelete={canUpdate}
      />
    </DetailDrawer>
  );
}

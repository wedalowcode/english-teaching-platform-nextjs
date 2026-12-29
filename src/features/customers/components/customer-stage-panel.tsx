"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCan } from "@/features/permissions/provider";
import { formatDateTime } from "@/lib/format-date";

import {
  changeCustomerStageAction,
  listCustomerStageLogsAction,
} from "../actions";
import {
  CUSTOMER_STAGE_TRANSITIONS,
  getCustomerStageLabel,
  type CustomerStage,
} from "../constants";
import type { CustomerStageLogRow } from "../types";

type CustomerStagePanelProps = {
  customerId: string;
  initialStage: CustomerStage;
  open: boolean;
  refreshKey: number;
};

export function CustomerStagePanel({
  customerId,
  initialStage,
  open,
  refreshKey,
}: CustomerStagePanelProps) {
  const can = useCan();
  const canChangeStage = can("customer:follow");

  // 阶段和历史来自同一个查询，统一放在一份状态中
  const [data, setData] = useState<{
    stage: CustomerStage;
    rows: CustomerStageLogRow[];
  } | null>(null);
  const [version, setVersion] = useState(0);
  const [reason, setReason] = useState("");
  const [submittingStage, setSubmittingStage] =
    useState<CustomerStage | null>(null);

  const stage = data?.stage ?? initialStage;
  const rows = data?.rows ?? [];
  const nextStages = CUSTOMER_STAGE_TRANSITIONS[stage];

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    listCustomerStageLogsAction(customerId)
      .then((result) => {
        if (cancelled) return;

        if (result.success) {
          setData(result.data ?? null);
        } else {
          toast.error(result.message);
        }
      })
      .catch(() => {
        if (!cancelled) {
          toast.error("获取阶段历史失败，请稍后重试");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [customerId, open, version, refreshKey]);

  async function handleChange(toStage: CustomerStage) {
    if (submittingStage) return;

    if (toStage === "lost" && !reason.trim()) {
      toast.error("流失时必须填写原因");
      return;
    }

    setSubmittingStage(toStage);

    try {
      const result = await changeCustomerStageAction({
        customerId,
        toStage,
        reason: toStage === "lost" ? reason.trim() : undefined,
      });

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);
      setReason("");
      setVersion((v) => v + 1);
    } catch {
      toast.error("变更客户阶段失败，请稍后重试");
    } finally {
      setSubmittingStage(null);
    }
  }

  const normalStages = nextStages.filter(
    (item) => item !== "lost",
  );
  const canLose = nextStages.includes("lost");

  return (
    <section className="space-y-4 border-t px-4 py-5">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">客户阶段</h3>

        <span className="text-sm text-muted-foreground">
          {getCustomerStageLabel(stage)}
        </span>
      </div>

      {canChangeStage && nextStages.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {normalStages.map((nextStage) => (
              <Button
                key={nextStage}
                type="button"
                variant="outline"
                size="sm"
                disabled={submittingStage !== null}
                onClick={() => handleChange(nextStage)}
              >
                变更为{getCustomerStageLabel(nextStage)}
              </Button>
            ))}
          </div>

          {canLose && (
            <div className="space-y-2">
              <Label htmlFor="lost-reason">流失原因</Label>

              <Textarea
                id="lost-reason"
                value={reason}
                maxLength={500}
                placeholder="请填写流失原因"
                onChange={(event) =>
                  setReason(event.target.value)
                }
              />

              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={submittingStage !== null}
                onClick={() => handleChange("lost")}
              >
                标记为已流失
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="space-y-3">
        <h4 className="text-sm font-medium">阶段历史</h4>

        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            暂无阶段变更记录
          </p>
        ) : (
          <ol className="space-y-3 border-l pl-4 text-sm">
            {rows.map((row) => (
              <li key={row.id} className="space-y-1">
                <p className="text-muted-foreground">
                  {formatDateTime(row.createdAt)}
                </p>

                <p>
                  {getCustomerStageLabel(row.fromStage)}
                  {" → "}
                  {getCustomerStageLabel(row.toStage)}
                </p>

                {row.reason && (
                  <p className="text-muted-foreground">
                    原因：{row.reason}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
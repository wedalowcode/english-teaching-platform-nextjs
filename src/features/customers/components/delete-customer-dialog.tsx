"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { unstable_rethrow } from "next/dist/client/components/unstable-rethrow";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { deleteCustomerAction } from "../actions";

import type { CustomerListRow } from "../types";

type DeleteCustomerDialogProps = {
  customer: CustomerListRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function DeleteCustomerDialog({
  customer,
  open,
  onOpenChange,
}: DeleteCustomerDialogProps) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!customer || loading) return;

    setLoading(true);

    try {
      const result = await deleteCustomerAction(customer.id);

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);

      onOpenChange(false);

      router.refresh();
    } catch (error) {
      unstable_rethrow(error);

      toast.error("删除客户失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>确认删除客户？</AlertDialogTitle>

          <AlertDialogDescription>
            确定要删除客户「{customer?.name}」吗？
            删除后无法恢复。如果该客户存在跟进记录，将无法删除。
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>
            取消
          </AlertDialogCancel>

          <AlertDialogAction
            variant="destructive"
            disabled={loading}
            onClick={handleDelete}
          >
            {loading ? "删除中..." : "确认删除"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
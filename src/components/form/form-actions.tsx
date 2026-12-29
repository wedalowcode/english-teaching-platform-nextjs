"use client";

import { Button } from "@/components/ui/button";

type FormActionsProps = {
  submitText: string;
  onCancel?: () => void;
  submitting: boolean;
};

export function FormActions({
  submitText,
  onCancel,
  submitting,
}: FormActionsProps) {
  return (
    <div className="flex justify-end gap-2 border-t pt-4">
      {onCancel && (
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={submitting}
        >
          取消
        </Button>
      )}

      <Button type="submit" disabled={submitting}>
        {submitting ? "提交中..." : submitText}
      </Button>
    </div>
  );
}

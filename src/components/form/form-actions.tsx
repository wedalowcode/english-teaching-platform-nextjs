"use client";

import { Button } from "@/components/ui/button";

type FormActionsProps = {
  submitText: string;
  cancelText: string;
  onCancel?: () => void;
  submitting: boolean;
};

export function FormActions({
  submitText,
  cancelText,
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
          {cancelText}
        </Button>
      )}

      <Button type="submit" disabled={submitting}>
        {submitting ? "提交中..." : submitText}
      </Button>
    </div>
  );
}
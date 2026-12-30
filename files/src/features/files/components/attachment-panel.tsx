"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format-date";

import { deleteAttachmentAction, listAttachmentsAction } from "../actions";
import { ACCEPT, MAX_FILE_SIZE } from "../constants";
import type { AttachmentRow } from "../types";

type Props = {
  resourceType: "customer";
  resourceId: string;
  open: boolean;
  canWrite: boolean;
};

const formatSize = (size: number) =>
  size < 1024 * 1024
    ? `${Math.ceil(size / 1024)} KB`
    : `${(size / 1024 / 1024).toFixed(1)} MB`;

export function AttachmentPanel({ resourceType, resourceId, open, canWrite }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<AttachmentRow[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    listAttachmentsAction(resourceType, resourceId)
      .then((result) => {
        if (cancelled) return;
        if (result.success) {
          setRows(result.data ?? []);
          setError("");
        } else {
          setError(result.message);
        }
      })
      .catch(() => {
        if (!cancelled) setError("附件加载失败，请稍后重试");
      });

    return () => {
      cancelled = true;
    };
  }, [resourceType, resourceId, open, version]);

  async function upload(file: File) {
    if (file.size > MAX_FILE_SIZE) {
      toast.error("文件不能超过 10MB");
      return;
    }

    setBusy(true);
    try {
      const query = new URLSearchParams({
        resourceType,
        resourceId,
        fileName: file.name,
      });
      const response = await fetch(`/api/attachments?${query}`, {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: file,
      });
      const { message } = await response.json();

      if (!response.ok) {
        toast.error(message);
        return;
      }
      toast.success(message);
      setVersion((v) => v + 1);
    } catch {
      toast.error("上传失败，请稍后重试");
    } finally {
      setBusy(false);
    }
  }

  async function remove(row: AttachmentRow) {
    setBusy(true);
    try {
      const result = await deleteAttachmentAction(row.id);
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      setVersion((v) => v + 1);
    } catch {
      toast.error("删除失败，请稍后重试");
    } finally {
      setBusy(false);
    }
  }

  // 删除需要点两次确认
  const [confirmId, setConfirmId] = useState("");

  return (
    <section className="space-y-3 border-b px-4 py-5">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">附件</h3>
        {canWrite && (
          <>
            <input
              ref={input}
              type="file"
              accept={ACCEPT}
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void upload(file);
              }}
            />
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              {busy ? "处理中..." : "上传附件"}
            </Button>
          </>
        )}
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">{error}</p>
      ) : rows === null ? (
        <p className="text-sm text-muted-foreground">正在加载...</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">暂无附件</p>
      ) : (
        <ul className="divide-y text-sm">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <a
                  href={`/api/attachments/${row.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate underline-offset-4 hover:underline"
                >
                  {row.originalName}
                </a>
                <p className="text-xs text-muted-foreground">
                  {formatSize(row.size)}，{row.uploadedByName}，
                  {formatDateTime(row.createdAt)}
                </p>
              </div>
              {canWrite && (
                <Button
                  size="sm"
                  variant={confirmId === row.id ? "destructive" : "ghost"}
                  disabled={busy}
                  onBlur={() => setConfirmId("")}
                  onClick={() => {
                    if (confirmId !== row.id) {
                      setConfirmId(row.id);
                      return;
                    }
                    void remove(row);
                  }}
                >
                  {confirmId === row.id ? "确认删除" : "删除"}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

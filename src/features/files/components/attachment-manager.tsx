"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { LoaderCircle } from "lucide-react";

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

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";

import {
  deleteAttachmentAction,
  listAttachmentsAction,
} from "../actions";

import { MAX_FILE_SIZE } from "../constants";
import type { AttachmentRow } from "../types";

import { AttachmentUpload } from "./attachment-upload";
import { AttachmentList } from "./attachment-list";

type AttachmentManagerProps = {
  resourceType: string;
  resourceId: string;
  open: boolean;
  canUpload: boolean;
  canDelete: boolean;
};

export function AttachmentManager({
  resourceType,
  resourceId,
  open,
  canUpload,
  canDelete,
}: AttachmentManagerProps) {
  // rows 为 null 表示尚未完成首次加载
  const [rows, setRows] = useState<AttachmentRow[] | null>(null);
  const [version, setVersion] = useState(0);
  const [uploading, setUploading] = useState(false);

  // 当前准备预览的附件
  const [previewRow, setPreviewRow] =
    useState<AttachmentRow | null>(null);

  const [previewOpen, setPreviewOpen] = useState(false);

  // 当前准备删除的附件
  const [deleteRow, setDeleteRow] =
    useState<AttachmentRow | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // 只有详情界面打开时才查询附件
  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    listAttachmentsAction(resourceType, resourceId)
      .then((result) => {
        if (cancelled) return;

        if (!result.success) {
          toast.error(result.message);
          setRows([]);
          return;
        }

        setRows(result.data ?? []);
      })
      .catch(() => {
        if (cancelled) return;

        toast.error("获取附件列表失败，请稍后重试");
        setRows([]);
      });

    return () => {
      cancelled = true;
    };
  }, [resourceType, resourceId, open, version]);

  // 上传多个文件，逐个提交
  async function handleUpload(files: File[]) {
    if (uploading || !canUpload) return;

    setUploading(true);

    let uploaded = false;

    try {
      for (const file of files) {
        if (file.size > MAX_FILE_SIZE) {
          toast.error(`${file.name} 超过 10MB，无法上传`);
          continue;
        }

        const params = new URLSearchParams({
          resourceType,
          resourceId,
          fileName: file.name,
        });

        const response = await fetch(
          `/api/attachments?${params.toString()}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/octet-stream",
            },
            body: file,
          },
        );

        // 登录过期时，Route Handler 可能重定向到登录页面
        // fetch 默认会跟随重定向，因此不能只判断 response.ok
        const result = await response.json().catch(() => null);

        if (response.redirected) {
          toast.error("登录已过期，请重新登录");
          break;
        }

        if (!response.ok || !result?.message) {
          toast.error(
            result?.message ?? "上传失败，请稍后重试",
          );
          continue;
        }

        toast.success(result.message);
        uploaded = true;
      }

      if (uploaded) {
        setVersion((value) => value + 1);
      }
    } catch {
      toast.error("上传失败，请检查网络后重试");
    } finally {
      setUploading(false);
    }
  }

  // 删除附件
  async function handleDelete() {
    if (!deleteRow || deleting) return;

    setDeleting(true);

    try {
      const result = await deleteAttachmentAction(
        deleteRow.id,
      );

      if (!result.success) {
        toast.error(result.message);
        return;
      }

      toast.success(result.message);

      // 项目使用的 Base UI AlertDialogAction 是普通 Button，
      // 成功后需要手动关闭弹窗。
      setDeleteOpen(false);

      setVersion((value) => value + 1);
    } catch {
      toast.error("删除附件失败，请稍后重试");
    } finally {
      setDeleting(false);
    }
  }

  function openPreview(row: AttachmentRow) {
    setPreviewRow(row);
    setPreviewOpen(true);
  }

  function openDelete(row: AttachmentRow) {
    setDeleteRow(row);
    setDeleteOpen(true);
  }

  const previewExtension =
    previewRow?.originalName.split(".").pop()?.toLowerCase();

  const isImage = ["png", "jpg", "jpeg"].includes(
    previewExtension ?? "",
  );

  const isPdf = previewExtension === "pdf";

  const previewUrl = previewRow
    ? `/api/attachments/${encodeURIComponent(previewRow.id)}`
    : "";

  return (
    <section className="space-y-4 border-t px-4 py-5">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">附件</h3>

        <span className="text-sm text-muted-foreground">
          共 {rows?.length ?? 0} 个
        </span>
      </div>

      <AttachmentUpload
        canUpload={canUpload}
        uploading={uploading}
        onUpload={handleUpload}
      />

      <AttachmentList
        rows={rows ?? []}
        loading={rows === null}
        canDelete={canDelete}
        onPreview={openPreview}
        onDelete={openDelete}
      />

      {/* 文件预览 */}
      <Dialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
      >
        <DialogContent className="w-[min(96vw,900px)] max-w-none">
          <DialogHeader>
            <DialogTitle>
              {previewRow?.originalName ?? "附件预览"}
            </DialogTitle>
          </DialogHeader>

          {isImage && (
            <div className="flex max-h-[75vh] items-center justify-center overflow-auto">
              <img
                src={previewUrl}
                alt={previewRow?.originalName ?? "附件图片"}
                className="max-h-[70vh] max-w-full object-contain"
              />
            </div>
          )}

          {isPdf && (
            <iframe
              src={previewUrl}
              title={previewRow?.originalName ?? "PDF预览"}
              className="h-[75vh] w-full rounded-md border"
            />
          )}

          {!isImage && !isPdf && (
            <div className="py-8 text-center text-sm text-muted-foreground">
              当前文件类型暂不支持在线预览，请下载后查看。
            </div>
          )}

          <div className="flex justify-end">
            <Button
              variant="outline"
              onClick={() => setPreviewOpen(false)}
            >
              关闭
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 删除确认 */}
      <AlertDialog
        open={deleteOpen}
        onOpenChange={(nextOpen) => {
          if (!deleting) setDeleteOpen(nextOpen);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              确认删除附件？
            </AlertDialogTitle>

            <AlertDialogDescription>
              删除后，该附件将不再显示。
              <br />
              当前操作不会立即删除磁盘上的物理文件。
              <br />
              <span className="font-medium text-foreground">
                {deleteRow?.originalName}
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>
              取消
            </AlertDialogCancel>

            <AlertDialogAction
              variant="destructive"
              disabled={deleting}
              onClick={handleDelete}
            >
              {deleting && (
                <LoaderCircle className="animate-spin" />
              )}
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
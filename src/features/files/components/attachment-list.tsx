"use client";

import {
  Download,
  File,
  FileImage,
  FileText,
  MoreHorizontal,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

import { formatDateTime } from "@/lib/format-date";

import type { AttachmentRow } from "../types";

type AttachmentListProps = {
  rows: AttachmentRow[];
  loading: boolean;
  canDelete: boolean;
  onPreview: (row: AttachmentRow) => void;
  onDelete: (row: AttachmentRow) => void;
};

function getExtension(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

function getFileIcon(name: string) {
  const ext = getExtension(name);

  if (["png", "jpg", "jpeg"].includes(ext)) {
    return FileImage;
  }

  if (["pdf", "docx", "xlsx"].includes(ext)) {
    return FileText;
  }

  return File;
}

function getFileType(name: string) {
  const ext = getExtension(name);

  const labels: Record<string, string> = {
    pdf: "PDF",
    png: "图片",
    jpg: "图片",
    jpeg: "图片",
    docx: "Word",
    xlsx: "Excel",
  };

  return labels[ext] ?? "文件";
}

function formatFileSize(size: number) {
  if (size < 1024) {
    return `${size} B`;
  }

  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }

  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function isPreviewable(name: string) {
  const ext = getExtension(name);

  return ["pdf", "png", "jpg", "jpeg"].includes(ext);
}

export function AttachmentList({
  rows,
  loading,
  canDelete,
  onPreview,
  onDelete,
}: AttachmentListProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 2 }).map((_, index) => (
          <Skeleton key={index} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        暂无附件
      </div>
    );
  }

  return (
    <div className="divide-y">
      {rows.map((row) => {
        const Icon = getFileIcon(row.originalName);

        return (
          <div
            key={row.id}
            className="flex items-center gap-3 py-3"
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
              <Icon className="size-5 text-muted-foreground" />
            </div>

            <div className="min-w-0 flex-1">
              <p
                className="truncate text-sm font-medium"
                title={row.originalName}
              >
                {row.originalName}
              </p>

              <p className="mt-1 text-xs text-muted-foreground">
                {formatFileSize(row.size)}
                {" · "}
                {row.uploadedByName}
                {" · "}
                {formatDateTime(row.createdAt)}
              </p>
            </div>

            <Badge variant="outline">
              {getFileType(row.originalName)}
            </Badge>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`附件${row.originalName}的操作`}
                  />
                }
              >
                <MoreHorizontal />
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end">
                {isPreviewable(row.originalName) && (
                  <DropdownMenuItem
                    onClick={() => onPreview(row)}
                  >
                    <FileText />
                    预览
                  </DropdownMenuItem>
                )}

                <DropdownMenuItem
                  render={
                    <a
                      href={`/api/attachments/${encodeURIComponent(row.id)}`}
                      target="_blank"
                      rel="noreferrer"
                    />
                  }
                >
                  <Download />
                  下载
                </DropdownMenuItem>

                {canDelete && (
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onDelete(row)}
                  >
                    <Trash2 />
                    删除
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      })}
    </div>
  );
}
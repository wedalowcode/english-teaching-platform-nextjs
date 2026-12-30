"use client";

import { useRef, useState } from "react";

import { CloudUpload, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ACCEPT } from "../constants";

type AttachmentUploadProps = {
  canUpload: boolean;
  uploading: boolean;
  onUpload: (files: File[]) => void;
};

export function AttachmentUpload({
  canUpload,
  uploading,
  onUpload,
}: AttachmentUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  if (!canUpload) return null;

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;

    onUpload(Array.from(files));

    // 清空 input，允许再次选择同一个文件
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  return (
    <Card
      className={[
        "border-dashed transition-colors",
        dragging ? "border-primary bg-muted/50" : "",
      ].join(" ")}
      onDragOver={(event) => {
        event.preventDefault();
        if (!uploading) setDragging(true);
      }}
      onDragLeave={(event) => {
        event.preventDefault();
        setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);

        if (uploading) return;

        handleFiles(event.dataTransfer.files);
      }}
    >
      <CardContent className="flex flex-col items-center gap-3 py-6">
        <CloudUpload className="size-8 text-muted-foreground" />

        <div className="text-center">
          <p className="text-sm font-medium">
            拖拽文件到这里，或者点击选择文件
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            支持 PDF、PNG、JPG、DOCX、XLSX，单个文件最大 10MB
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          disabled={uploading}
          onChange={(event) => {
            handleFiles(event.target.files);
          }}
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? (
            <>
              <LoaderCircle className="animate-spin" />
              正在上传
            </>
          ) : (
            "选择文件"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
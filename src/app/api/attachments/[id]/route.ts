import { Readable } from "node:stream";

import { requireUser } from "@/features/auth/session";
import { toFailure } from "@/features/files/http";
import { openAttachment } from "@/features/files/service";

// 允许浏览器直接预览的文件类型
const INLINE = [
  "application/pdf",
  "image/png",
  "image/jpeg",
];

export async function GET(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{ id: string }>;
  },
) {
  await requireUser();

  try {
    const { file, stream } = await openAttachment(
      (await params).id,
    );

    const disposition = INLINE.includes(file.mimeType)
      ? "inline"
      : "attachment";

    return new Response(
      Readable.toWeb(stream) as ReadableStream,
      {
        headers: {
          "Content-Type": file.mimeType,
          "Content-Length": String(file.size),
          "Content-Disposition":
            `${disposition}; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (error) {
    const { message, status } = toFailure(
      "downloadAttachment",
      error,
    );

    return Response.json(
      { message },
      { status },
    );
  }
}
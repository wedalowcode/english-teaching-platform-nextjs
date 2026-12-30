import { Readable } from "node:stream";
import type { ReadableStream } from "node:stream/web";

import { getAuditActor } from "@/features/audit/context";
import { requireUser } from "@/features/auth/session";
import { toFailure } from "@/features/files/http";
import { uploadAttachment } from "@/features/files/service";

export async function POST(request: Request) {
  const user = await requireUser();

  // 手动检查请求来源，防止跨站请求
  const allowed = new URL(
    process.env.BETTER_AUTH_URL!,
  ).origin;

  if (request.headers.get("origin") !== allowed) {
    return Response.json(
      { message: "请求来源不合法" },
      { status: 403 },
    );
  }

  const query = new URL(request.url).searchParams;

  if (!request.body) {
    return Response.json(
      { message: "没有文件内容" },
      { status: 400 },
    );
  }

  try {
    await uploadAttachment({
      resourceType: query.get("resourceType") ?? "",
      resourceId: query.get("resourceId") ?? "",
      fileName: query.get("fileName") ?? "",
      body: Readable.fromWeb(
        request.body as ReadableStream,
      ),
      actor: await getAuditActor(user),
    });

    return Response.json({
      message: "上传成功",
    });
  } catch (error) {
    const { message, status } = toFailure(
      "uploadAttachment",
      error,
    );

    return Response.json(
      { message },
      { status },
    );
  }
}
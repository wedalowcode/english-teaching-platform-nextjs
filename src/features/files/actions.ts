"use server";

import type { ActionResult } from "@/components/form/types";
import { getAuditActor } from "@/features/audit/context";
import { requireUser } from "@/features/auth/session";

import { toFailure } from "./http";
import {
  deleteAttachment,
  listAttachments,
} from "./service";

import type { AttachmentRow } from "./types";

export async function listAttachmentsAction(
  resourceType: string,
  resourceId: string,
): Promise<ActionResult<AttachmentRow[]>> {
  await requireUser();

  try {
    return {
      success: true,
      data: await listAttachments(
        resourceType,
        resourceId,
      ),
    };
  } catch (error) {
    return {
      success: false,
      message: toFailure(
        "listAttachments",
        error,
      ).message,
    };
  }
}

export async function deleteAttachmentAction(
  id: string,
): Promise<ActionResult> {
  const user = await requireUser();

  try {
    await deleteAttachment(
      id,
      await getAuditActor(user),
    );

    return {
      success: true,
      message: "附件已删除",
    };
  } catch (error) {
    return {
      success: false,
      message: toFailure(
        "deleteAttachment",
        error,
      ).message,
    };
  }
}
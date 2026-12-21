import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type {
  AuditAction,
  AuditActor,
  AuditOutcome,
} from "./types";

type AuditEntry = {
  action: AuditAction;
  outcome?: AuditOutcome;
  targetType: string;
  targetId: string;
  targetLabel?: string;
  details?: Prisma.InputJsonValue;
};

export function writeAuditLog(
  tx: Prisma.TransactionClient,
  actor: AuditActor,
  entry: AuditEntry
) {
  return tx.auditLog.create({
    data: {
      actorId: actor.id,
      actorName: actor.name,
      actorEmail: actor.email,
      ip: actor.ip,
      userAgent: actor.userAgent,

      action: entry.action,
      outcome: entry.outcome ?? "success",
      targetType: entry.targetType,
      targetId: entry.targetId,
      targetLabel: entry.targetLabel,
      details: entry.details,
    },
  });
}
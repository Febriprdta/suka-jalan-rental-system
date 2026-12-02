import { prisma } from "./db";
import type { Prisma } from "@prisma/client";

export function redactSensitiveText(input?: string | null): string | null {
  if (!input) return null;
  return input
    // Redact 16-digit NIK or long numeric IDs
    .replace(/\b\d{12,18}\b/g, "[ID-REDACTED]")
    // Redact private file paths
    .replace(/(?:\/?storage\/[^\s,;]+|[A-Za-z]:\\[^\s,;]+)/gi, "[PATH-REDACTED]")
    .slice(0, 500);
}

export interface AuditInput {
  userId?: string | null;
  entityType: string;
  entityId: string;
  action: string;
  oldStatus?: string | null;
  newStatus?: string | null;
  note?: string | null;
}

export async function recordAuditLog(
  input: AuditInput,
  tx?: Prisma.TransactionClient
) {
  const client = tx ?? prisma;
  return client.auditLog.create({
    data: {
      userId: input.userId ?? null,
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      oldStatus: input.oldStatus ?? null,
      newStatus: input.newStatus ?? null,
      noteRedacted: redactSensitiveText(input.note),
    },
  });
}

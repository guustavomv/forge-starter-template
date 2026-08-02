import { prisma } from "../../lib/prisma.js";
import { logger } from "../../lib/logger.js";

/** Auth routes worth a global audit trail, mapped to stable action names. */
export const AUDITED_PATHS: Record<string, string> = {
  "/sign-in/email-otp": "auth.sign-in",
  "/organization/create": "org.create",
  "/organization/delete": "org.delete",
  "/organization/invite-member": "org.invite-member",
  "/organization/accept-invitation": "org.accept-invitation",
  "/organization/cancel-invitation": "org.cancel-invitation",
  "/organization/update-member-role": "org.update-member-role",
  "/organization/remove-member": "org.remove-member",
  "/organization/create-role": "role.create",
  "/organization/update-role": "role.update",
  "/organization/delete-role": "role.delete",
};

export type AuditEvent = {
  action: string;
  organizationId?: string | null;
  actorId?: string | null;
  actorEmail?: string | null;
  target?: string | null;
  metadata?: unknown;
};

/**
 * Keys allowed to be persisted from request metadata. Everything else — otp,
 * password, token, code, secret, headers, ... — is dropped before reaching
 * the database.
 */
const AUDIT_METADATA_ALLOWLIST = [
  "email",
  "role",
  "roleName",
  "name",
  "memberId",
  "invitationId",
  "organizationId",
  "permission",
  "slug",
] as const;

function sanitizeMetadata(metadata: unknown): unknown {
  if (metadata === undefined || metadata === null || typeof metadata !== "object") {
    return metadata;
  }
  const source = metadata as Record<string, unknown>;
  const sanitized: Record<string, unknown> = {};
  for (const key of AUDIT_METADATA_ALLOWLIST) {
    if (key in source) {
      sanitized[key] = source[key];
    }
  }
  return sanitized;
}

/**
 * Persist an audit event. Never throws — an audit failure must not break
 * the request that triggered it.
 */
export async function recordAuditEvent(event: AuditEvent): Promise<void> {
  try {
    const metadata =
      event.metadata === undefined
        ? undefined
        : JSON.parse(JSON.stringify(sanitizeMetadata(event.metadata)));
    await prisma.auditLog.create({
      data: {
        action: event.action,
        organizationId: event.organizationId ?? null,
        actorId: event.actorId ?? null,
        actorEmail: event.actorEmail ?? null,
        target: event.target ?? null,
        metadata,
      },
    });
  } catch (error) {
    logger.error(
      { err: error, action: event.action },
      "Failed to record audit event",
    );
  }
}

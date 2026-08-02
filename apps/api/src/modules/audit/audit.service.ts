import type { AuditLog } from "../../generated/prisma/client.js";
import { findAuditLogs } from "./audit.repository.js";

export async function listAuditLogs(params: {
  organizationId: string;
  page: number;
  perPage: number;
  action?: string;
  actor?: string;
}): Promise<{ logs: AuditLog[]; total: number; page: number; perPage: number }> {
  const { logs, total } = await findAuditLogs(params);
  return { logs, total, page: params.page, perPage: params.perPage };
}

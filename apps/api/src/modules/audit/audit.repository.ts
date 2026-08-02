import { prisma } from "../../lib/prisma.js";
import type { AuditLog, Prisma } from "../../generated/prisma/client.js";

export async function findAuditLogs(params: {
  organizationId: string;
  page: number;
  perPage: number;
  action?: string;
  actor?: string;
}): Promise<{ logs: AuditLog[]; total: number }> {
  const where: Prisma.AuditLogWhereInput = {
    organizationId: params.organizationId,
    ...(params.action ? { action: { startsWith: params.action } } : {}),
    ...(params.actor
      ? { actorEmail: { contains: params.actor, mode: "insensitive" } }
      : {}),
  };

  const [total, logs] = await prisma.$transaction([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (params.page - 1) * params.perPage,
      take: params.perPage,
    }),
  ]);

  return { logs, total };
}

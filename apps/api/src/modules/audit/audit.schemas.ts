import { z } from "zod";

export const listAuditLogsQuerySchema = z.object({
  // Optional on purpose: a missing organizationId must reach requireOrgMember,
  // which is what produces 400 { error: "organizationId é obrigatório." }.
  // An empty string is still rejected here with the same message.
  organizationId: z.string().min(1, "organizationId é obrigatório.").optional(),
  page: z.coerce.number().int().positive().default(1).catch(1),
  perPage: z.coerce
    .number()
    .int()
    .positive()
    .default(20)
    .catch(20)
    .transform((value) => Math.min(value, 100)),
  action: z.string().min(1).optional(),
  actor: z.string().min(1).optional(),
});

export const auditLogSchema = z.object({
  id: z.string(),
  action: z.string(),
  organizationId: z.string().nullable(),
  actorId: z.string().nullable(),
  actorEmail: z.string().nullable(),
  target: z.string().nullable(),
  metadata: z.unknown().nullable().optional(),
  createdAt: z.date(),
});

export const listAuditLogsResponseSchema = z.object({
  logs: z.array(auditLogSchema),
  total: z.number(),
  page: z.number(),
  perPage: z.number(),
});

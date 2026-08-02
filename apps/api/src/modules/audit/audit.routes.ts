import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { BadRequestError } from "../../http/errors.js";
import { requireAuth } from "../../http/middlewares/require-auth.js";
import {
  requireOrgMember,
  requireOrgRole,
} from "../../http/middlewares/require-org-access.js";
import {
  listAuditLogsQuerySchema,
  listAuditLogsResponseSchema,
} from "./audit.schemas.js";
import { listAuditLogs } from "./audit.service.js";

export const auditRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/audit-logs",
    {
      schema: {
        querystring: listAuditLogsQuerySchema,
        response: {
          200: listAuditLogsResponseSchema,
        },
      },
      preHandler: [
        requireAuth,
        requireOrgMember(),
        requireOrgRole(
          ["owner"],
          "Somente o owner da organização pode ver a auditoria.",
        ),
      ],
    },
    async (request) => {
      // requireOrgMember() already 400s when this is missing; the guard only
      // satisfies the type (schema keeps organizationId optional on purpose).
      const organizationId = request.query.organizationId;
      if (!organizationId) {
        throw new BadRequestError("organizationId é obrigatório.");
      }
      return listAuditLogs({
        organizationId,
        page: request.query.page,
        perPage: request.query.perPage,
        action: request.query.action,
        actor: request.query.actor,
      });
    },
  );
};

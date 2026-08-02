import Fastify from "fastify";
import cors from "@fastify/cors";
import { fromNodeHeaders } from "better-auth/node";
import { env } from "./env.js";
import { auth } from "./lib/auth.js";
import { prisma } from "./lib/prisma.js";
import type { Prisma } from "./generated/prisma/client.js";

/** Parse an optional positive integer query param, falling back otherwise. */
function parsePositiveInt(raw: unknown, fallback: number): number {
  const value = typeof raw === "string" ? Number(raw) : Number.NaN;
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

export function buildApp() {
  const app = Fastify({ logger: true });

  app.get("/health", async () => {
    return { status: "ok" };
  });

  app.register(cors, {
    origin: env.clientOrigin,
    credentials: true,
  });

  // Global audit trail for an organization. Owner-only.
  app.get("/audit-logs", async (request, reply) => {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(request.headers),
    });
    if (!session) {
      return reply.status(401).send({ error: "Não autenticado." });
    }

    const query = request.query as {
      organizationId?: string;
      page?: string;
      perPage?: string;
      action?: string;
      actor?: string;
    };
    if (!query.organizationId) {
      return reply.status(400).send({ error: "organizationId é obrigatório." });
    }

    const member = await prisma.member.findFirst({
      where: { organizationId: query.organizationId, userId: session.user.id },
    });
    if (!member || !member.role.split(",").includes("owner")) {
      return reply.status(403).send({
        error: "Somente o owner da organização pode ver a auditoria.",
      });
    }

    const page = parsePositiveInt(query.page, 1);
    const perPage = Math.min(parsePositiveInt(query.perPage, 20), 100);

    const where: Prisma.AuditLogWhereInput = {
      organizationId: query.organizationId,
      ...(query.action ? { action: { startsWith: query.action } } : {}),
      ...(query.actor
        ? { actorEmail: { contains: query.actor, mode: "insensitive" } }
        : {}),
    };

    const [total, logs] = await prisma.$transaction([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
    ]);
    return { logs, total, page, perPage };
  });

  app.route({
    method: ["GET", "POST"],
    url: "/api/auth/*",
    handler: async (request, reply) => {
      try {
        const url = new URL(request.url, env.betterAuthUrl);
        const headers = fromNodeHeaders(request.headers);
        const body = request.body ? JSON.stringify(request.body) : undefined;
        const authRequest = new Request(url, {
          method: request.method,
          headers,
          body,
        });
        const response = await auth.handler(authRequest);

        reply.status(response.status);
        response.headers.forEach((value, key) => {
          reply.header(key, value);
        });
        return reply.send(response.body ? await response.text() : null);
      } catch (error) {
        request.log.error(error, "BetterAuth handler error");
        return reply.status(500).send({
          error: "Internal authentication error",
          code: "AUTH_FAILURE",
        });
      }
    },
  });

  return app;
}

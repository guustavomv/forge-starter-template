import type { FastifyPluginAsync } from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import { env } from "../../env.js";
import { auth } from "../../lib/auth.js";

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.route({
    method: ["GET", "POST"],
    url: "/api/auth/*",
    config: {
      rateLimit: {
        max: 30,
        timeWindow: "1 minute",
      },
    },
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
};

import Fastify from "fastify";
import type { FastifyBaseLogger } from "fastify";
import helmet from "@fastify/helmet";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import {
  validatorCompiler,
  serializerCompiler,
} from "fastify-type-provider-zod";
import { env } from "./env.js";
import { logger } from "./lib/logger.js";
import { registerErrorHandler } from "./http/error-handler.js";
import { healthRoutes } from "./modules/health/health.routes.js";
import { auditRoutes } from "./modules/audit/audit.routes.js";
import { authRoutes } from "./modules/auth/auth.routes.js";

export function buildApp() {
  // Typed as FastifyBaseLogger so Fastify keeps its default Logger generic;
  // a raw pino.Logger would make the instance's Logger generic pino.Logger,
  // which is incompatible with code expecting FastifyBaseLogger.
  const appLogger: FastifyBaseLogger = logger;
  const app = Fastify({
    loggerInstance: appLogger,
    bodyLimit: 1_048_576,
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.register(helmet, { contentSecurityPolicy: false });
  app.register(cors, { origin: env.clientOrigin, credentials: true });
  app.register(rateLimit, { max: 300, timeWindow: "1 minute" });

  registerErrorHandler(app);

  app.register(healthRoutes);
  app.register(auditRoutes);
  app.register(authRoutes);

  return app;
}

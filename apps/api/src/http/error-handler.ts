import type { FastifyError, FastifyInstance } from "fastify";
import {
  hasZodFastifySchemaValidationErrors,
  isResponseSerializationError,
} from "fastify-type-provider-zod";
import { AppError } from "./errors.js";

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (hasZodFastifySchemaValidationErrors(error)) {
      const message = error.validation[0]?.message ?? "Erro de validação.";
      return reply.status(400).send({ error: message, issues: error.validation });
    }

    if (isResponseSerializationError(error)) {
      request.log.error(error, "Response serialization error");
      return reply.status(500).send({ error: "Erro interno do servidor." });
    }

    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: error.message,
        ...(error.code ? { code: error.code } : {}),
      });
    }

    if (
      typeof error.statusCode === "number" &&
      error.statusCode >= 400 &&
      error.statusCode < 500
    ) {
      // Only framework-generated 4xx messages are safe to echo back. Anything
      // else (a driver or plugin error that happens to carry a 4xx status) can
      // embed table/column names, so it gets a generic message.
      const isFrameworkError =
        typeof error.code === "string" && error.code.startsWith("FST_");
      const safeMessage =
        isFrameworkError || error.statusCode === 429
          ? error.message
          : "Requisição inválida.";
      request.log.warn(error, "Client error");
      return reply.status(error.statusCode).send({ error: safeMessage });
    }

    request.log.error(error);
    return reply.status(500).send({ error: "Erro interno do servidor." });
  });

  app.setNotFoundHandler((request, reply) => {
    reply.status(404).send({ error: "Rota não encontrada." });
  });
}

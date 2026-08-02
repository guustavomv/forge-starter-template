import type { FastifyReply, FastifyRequest } from "fastify";
import { createLogger } from "@repo/logger";
import { env } from "../env.js";

// pino's stock req/res serializers expect raw node objects: given a Fastify
// reply they log `statusCode: null` plus every response header. These mirror
// what Fastify's own serializers emit, so request logs stay readable and no
// header ever reaches the output.
const serializers = {
  req: (request: FastifyRequest) => ({
    method: request.method,
    url: request.url,
    host: request.host,
    remoteAddress: request.ip,
    remotePort: request.socket.remotePort,
  }),
  res: (reply: FastifyReply) => ({ statusCode: reply.statusCode }),
};

export const logger = createLogger({
  name: "api",
  level: env.logLevel,
  serializers,
});

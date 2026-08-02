import { buildApp } from "./app.js";
import { env } from "./env.js";
import { logger } from "./lib/logger.js";

const app = buildApp();

const port = env.port;
const host = "0.0.0.0";

async function shutdown(signal: NodeJS.Signals): Promise<void> {
  logger.info({ signal }, "Shutting down");
  await app.close();
  process.exit(0);
}

process.once("SIGINT", () => {
  void shutdown("SIGINT");
});
process.once("SIGTERM", () => {
  void shutdown("SIGTERM");
});

app.listen({ port, host }, (err) => {
  if (err) {
    logger.error(err);
    process.exit(1);
  }
  logger.info({ port, host }, "API listening");
});

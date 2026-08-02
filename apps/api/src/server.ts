import { buildApp } from "./app.js";
import { env } from "./env.js";

const app = buildApp();

const port = env.port;
const host = "0.0.0.0";

app.listen({ port, host }, (err) => {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
});
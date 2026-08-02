import os from "node:os";
import pino from "pino";

import { DEFAULT_REDACT_PATHS, REDACTION_CENSOR } from "./redaction.js";

export type Logger = pino.Logger;
export type LogLevel = pino.Level;

export type CreateLoggerOptions = {
  /** Service name, emitted as `name` on every line. Required. */
  name: string;
  /** Overrides LOG_LEVEL / the NODE_ENV default. */
  level?: LogLevel;
  /** Overrides the NODE_ENV / LOG_PRETTY default. */
  pretty?: boolean;
  /** Extra redaction paths, appended to DEFAULT_REDACT_PATHS. */
  redact?: string[];
  /** Extra bindings merged into every log line. */
  base?: Record<string, unknown>;
  /** Extra pino serializers, merged over the defaults. */
  serializers?: Record<string, pino.SerializerFn>;
};

export function createLogger(options: CreateLoggerOptions): Logger {
  const level: LogLevel =
    options.level ??
    (process.env.LOG_LEVEL && process.env.LOG_LEVEL.length > 0
      ? (process.env.LOG_LEVEL as LogLevel)
      : undefined) ??
    (process.env.NODE_ENV === "production" ? "info" : "debug");

  const pretty =
    options.pretty ??
    (process.env.NODE_ENV !== "production" && process.env.LOG_PRETTY !== "false");

  const pinoOptions: pino.LoggerOptions = {
    name: options.name,
    level,
    redact: {
      paths: [...DEFAULT_REDACT_PATHS, ...(options.redact ?? [])],
      censor: REDACTION_CENSOR,
    },
    serializers: {
      err: pino.stdSerializers.err,
      req: pino.stdSerializers.req,
      res: pino.stdSerializers.res,
      ...(options.serializers ?? {}),
    },
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: {
      level: (label) => ({ level: label }),
    },
  };

  if (options.base) {
    pinoOptions.base = { pid: process.pid, hostname: os.hostname(), ...options.base };
  }

  if (pretty) {
    pinoOptions.transport = {
      target: "pino-pretty",
      options: { colorize: true, translateTime: "SYS:HH:MM:ss.l", ignore: "pid,hostname" },
    };
  }

  return pino(pinoOptions);
}

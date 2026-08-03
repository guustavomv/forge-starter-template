import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  nodeEnv: z.enum(["development", "test", "production"]).default("development"),
  // Product name used in transactional emails. Keep it in sync with APP_NAME
  // in apps/web/components/logo.tsx.
  appName: z.string().default("Forge"),
  port: z.coerce.number().int().positive().default(3333),
  databaseUrl: z.url(),
  betterAuthSecret: z.string().min(16),
  betterAuthUrl: z.url().default("http://localhost:3333"),
  clientOrigin: z.url().default("http://localhost:3000"),
  resendApiKey: z.string().optional(),
  resendFrom: z.string().default("Forge <onboarding@resend.dev>"),
  // Resend template IDs. Recreate the templates from apps/api/emails/ and paste
  // their IDs here — there is no sensible default to fall back to.
  resendTemplateOtp: z.string().min(1),
  resendTemplateInvitation: z.string().min(1),
  logLevel: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .optional(),
})
  // The localhost defaults above are a development convenience. Left unset in
  // production they would point better-auth's baseURL and the CORS origin at
  // localhost, breaking cookies and session origin instead of failing loudly.
  .superRefine((value, ctx) => {
    if (value.nodeEnv !== "production") return;
    for (const [field, variable] of [
      ["betterAuthUrl", "BETTER_AUTH_URL"],
      ["clientOrigin", "CLIENT_ORIGIN"],
    ] as const) {
      if (!process.env[variable]) {
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: `${variable} is required in production.`,
        });
      }
    }
  });

const parsed = envSchema.safeParse({
  nodeEnv: process.env.NODE_ENV,
  appName: process.env.APP_NAME,
  port: process.env.PORT,
  databaseUrl: process.env.DATABASE_URL,
  betterAuthSecret: process.env.BETTER_AUTH_SECRET,
  betterAuthUrl: process.env.BETTER_AUTH_URL,
  clientOrigin: process.env.CLIENT_ORIGIN,
  resendApiKey: process.env.RESEND_API_KEY,
  resendFrom: process.env.RESEND_FROM,
  resendTemplateOtp: process.env.RESEND_TEMPLATE_OTP,
  resendTemplateInvitation: process.env.RESEND_TEMPLATE_INVITATION,
  logLevel: process.env.LOG_LEVEL,
});

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(`Invalid environment variables:\n${details}`);
}

export const env = parsed.data;
export type Env = typeof env;

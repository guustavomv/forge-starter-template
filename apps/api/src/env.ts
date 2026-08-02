import "dotenv/config";

export const env = {
  port: Number(process.env.PORT ?? 3333),
  databaseUrl: process.env.DATABASE_URL,
  betterAuthSecret: process.env.BETTER_AUTH_SECRET ?? "",
  betterAuthUrl: process.env.BETTER_AUTH_URL ?? "http://localhost:3333",
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:3000",
  resendApiKey: process.env.RESEND_API_KEY,
  resendFrom: process.env.RESEND_FROM ?? "Chatbot <onboarding@resend.dev>",
  // Published Resend templates (see apps/api/src/lib/email.ts). Defaults are
  // the template ids in the project's Resend account; override per env.
  resendTemplateOtp:
    process.env.RESEND_TEMPLATE_OTP ?? "3168c52f-4b5f-42d3-acde-aef56ff71f75",
  resendTemplateInvitation:
    process.env.RESEND_TEMPLATE_INVITATION ??
    "dec43fda-2aaa-4e24-bc61-99ce4cb8d0b9",
};

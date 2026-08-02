import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { emailOTP, organization } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import {
  defaultRoles,
  defaultStatements,
} from "better-auth/plugins/organization/access";
import { env } from "../env.js";
import { AUDITED_PATHS, recordAuditEvent } from "../modules/audit/audit-recorder.js";
import { sendEmail } from "./email.js";
import { prisma } from "./prisma.js";

const statements = {
  ...defaultStatements,
  chatbot: ["create", "read", "update", "delete"],
  billing: ["read", "manage"],
} as const;

const ac = createAccessControl(statements);

// Two built-in roles: "owner" belongs to whoever created the organization,
// "billing" grants payment management. Everything else is created at runtime
// by the org owner via dynamic access control. "member" survives only as the
// minimal fallback better-auth assigns when an invitation carries no role —
// it is never offered in the UI.
const roles = {
  owner: ac.newRole({
    ...defaultRoles.owner.statements,
    chatbot: ["create", "read", "update", "delete"],
    billing: ["read", "manage"],
  }),
  billing: ac.newRole({
    billing: ["read", "manage"],
    chatbot: ["read"],
  }),
  member: ac.newRole({
    chatbot: ["read"],
  }),
};

export const auth = betterAuth({
  secret: env.betterAuthSecret,
  baseURL: env.betterAuthUrl,
  trustedOrigins: [env.clientOrigin],
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: false },
  hooks: {
    // Global audit trail: record every relevant auth/org mutation.
    after: createAuthMiddleware(async (ctx) => {
      const action = AUDITED_PATHS[ctx.path];
      if (!action) return;

      let user = ctx.context.newSession?.user ?? ctx.context.session?.user;
      if (!user) {
        // Org routes don't populate ctx.context.session in after-hooks;
        // resolve the session from the request cookies instead.
        const session = await getSessionFromCtx(ctx).catch(() => null);
        user = session?.user;
      }
      const body = (ctx.body ?? {}) as Record<string, unknown>;
      const returned = ctx.context.returned as
        | Record<string, unknown>
        | undefined;

      const organizationId =
        (typeof body.organizationId === "string" && body.organizationId) ||
        (typeof returned?.organizationId === "string" &&
          returned.organizationId) ||
        (action === "org.create" &&
          typeof returned?.id === "string" &&
          returned.id) ||
        (typeof (returned?.invitation as Record<string, unknown> | undefined)
          ?.organizationId === "string" &&
          ((returned?.invitation as Record<string, unknown>)
            .organizationId as string)) ||
        (typeof (returned?.member as Record<string, unknown> | undefined)
          ?.organizationId === "string" &&
          ((returned?.member as Record<string, unknown>)
            .organizationId as string)) ||
        null;

      const target =
        [body.email, body.roleName, body.role, body.name, body.memberId]
          .find((value): value is string => typeof value === "string") ?? null;

      await recordAuditEvent({
        action,
        organizationId,
        actorId: user?.id ?? null,
        actorEmail: user?.email ?? (typeof body.email === "string" ? body.email : null),
        target,
        metadata: Object.keys(body).length
          ? { ...body, otp: undefined }
          : undefined,
      });
    }),
  },
  plugins: [
    emailOTP({
      async sendVerificationOTP({ email, otp }) {
        await sendEmail({
          to: email,
          subject: "Seu código de verificação do Chatbot",
          text: `Seu código de verificação do Chatbot é ${otp}. Ele expira em 5 minutos.`,
          template: {
            id: env.resendTemplateOtp,
            variables: { OTP_CODE: otp, EXPIRES_MINUTES: 5 },
          },
        });
      },
    }),
    organization({
      ac,
      roles,
      dynamicAccessControl: { enabled: true },
      async sendInvitationEmail(data) {
        const inviteUrl = `${env.clientOrigin}/accept-invitation/${data.id}`;
        await sendEmail({
          to: data.email,
          subject: `Você foi convidado para ${data.organization.name} no Chatbot`,
          text: `Você foi convidado para a organização ${data.organization.name} (papel: ${data.role}). Aceite em: ${inviteUrl}`,
          template: {
            id: env.resendTemplateInvitation,
            variables: {
              ORG_NAME: data.organization.name,
              INVITE_URL: inviteUrl,
              ROLE_NAME: data.role,
            },
          },
        });
      },
    }),
  ],
});

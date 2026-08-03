import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { emailOTP, organization } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import {
  defaultRoles,
  defaultStatements,
} from "better-auth/plugins/organization/access";
import { z } from "zod";
import { env } from "../env.js";
import { AUDITED_PATHS, recordAuditEvent } from "../modules/audit/audit-recorder.js";
import { sendEmail } from "./email.js";
import { prisma } from "./prisma.js";

const statements = {
  ...defaultStatements,
  // Example domain resource — rename it to whatever this app manages.
  project: ["create", "read", "update", "delete"],
  billing: ["read", "manage"],
} as const;

const ac = createAccessControl(statements);

// Audit payloads are untyped by better-auth: each route sends a different body
// and returns a different shape. These schemas pick out the few fields the
// audit trail needs and tolerate anything else (`.catch` keeps a wrong-typed
// field from discarding the rest of the payload).
const optionalString = z.string().optional().catch(undefined);

const auditBodySchema = z
  .looseObject({
    organizationId: optionalString,
    email: optionalString,
    roleName: optionalString,
    role: optionalString,
    name: optionalString,
    memberId: optionalString,
  })
  .catch({});

const auditReturnedSchema = z
  .looseObject({
    organizationId: optionalString,
    id: optionalString,
    invitation: z
      .looseObject({ organizationId: optionalString })
      .optional()
      .catch(undefined),
    member: z
      .looseObject({ organizationId: optionalString })
      .optional()
      .catch(undefined),
  })
  .catch({});

// Two built-in roles: "owner" belongs to whoever created the organization,
// "billing" grants payment management. Everything else is created at runtime
// by the org owner via dynamic access control. "member" survives only as the
// minimal fallback better-auth assigns when an invitation carries no role —
// it is never offered in the UI.
const roles = {
  owner: ac.newRole({
    ...defaultRoles.owner.statements,
    project: ["create", "read", "update", "delete"],
    billing: ["read", "manage"],
  }),
  billing: ac.newRole({
    billing: ["read", "manage"],
    project: ["read"],
  }),
  member: ac.newRole({
    project: ["read"],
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
      const body = auditBodySchema.parse(ctx.body ?? {});
      const returned = auditReturnedSchema.parse(ctx.context.returned);

      const organizationId =
        body.organizationId ??
        returned.organizationId ??
        (action === "org.create" ? returned.id : undefined) ??
        returned.invitation?.organizationId ??
        returned.member?.organizationId ??
        null;

      const target =
        body.email ??
        body.roleName ??
        body.role ??
        body.name ??
        body.memberId ??
        null;

      await recordAuditEvent({
        action,
        organizationId,
        actorId: user?.id ?? null,
        actorEmail: user?.email ?? body.email ?? null,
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
          subject: `Your ${env.appName} verification code`,
          text: `Your ${env.appName} verification code is ${otp}. It expires in 5 minutes.`,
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
          subject: `You were invited to ${data.organization.name} on ${env.appName}`,
          text: `You were invited to the organization ${data.organization.name} (role: ${data.role}). Accept at: ${inviteUrl}`,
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

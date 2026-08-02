import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP, organization } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import {
  defaultRoles,
  defaultStatements,
} from "better-auth/plugins/organization/access";
import { env } from "../env.js";
import { sendEmail } from "./email.js";
import { prisma } from "./prisma.js";

const statements = {
  ...defaultStatements,
  chatbot: ["create", "read", "update", "delete"],
} as const;

const ac = createAccessControl(statements);

// Admin and owner keep the "ac" resource permissions from the defaults so
// they can manage runtime-configurable roles (dynamic access control).
const roles = {
  owner: ac.newRole({
    ...defaultRoles.owner.statements,
    chatbot: ["create", "read", "update", "delete"],
  }),
  admin: ac.newRole({
    ...defaultRoles.admin.statements,
    chatbot: ["create", "read", "update", "delete"],
  }),
  member: ac.newRole({
    ...defaultRoles.member.statements,
    chatbot: ["read"],
  }),
};

export const auth = betterAuth({
  secret: env.betterAuthSecret,
  baseURL: env.betterAuthUrl,
  trustedOrigins: [env.clientOrigin],
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: false },
  plugins: [
    emailOTP({
      async sendVerificationOTP({ email, otp }) {
        await sendEmail({
          to: email,
          subject: "Your Chatbot verification code",
          text: `Your Chatbot verification code is ${otp}. It expires in 5 minutes.`,
        });
      },
    }),
    organization({
      ac,
      roles,
      dynamicAccessControl: { enabled: true },
      async sendInvitationEmail(data) {
        await sendEmail({
          to: data.email,
          subject: `You've been invited to join ${data.organization.name} on Chatbot`,
          text: `Click the link to accept the invitation to ${data.organization.name}: ${env.clientOrigin}/accept-invitation/${data.id}`,
        });
      },
    }),
  ],
});

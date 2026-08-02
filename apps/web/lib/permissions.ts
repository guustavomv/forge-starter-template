import { createAccessControl } from "better-auth/plugins/access";
import {
  defaultRoles,
  defaultStatements,
} from "better-auth/plugins/organization/access";

// Mirror of apps/api/src/lib/auth.ts — keep both in sync.
export const statements = {
  ...defaultStatements,
  chatbot: ["create", "read", "update", "delete"],
} as const;

export const ac = createAccessControl(statements);

export const roles = {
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

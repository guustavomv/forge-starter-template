import { createAccessControl } from "better-auth/plugins/access";
import {
  defaultRoles,
  defaultStatements,
} from "better-auth/plugins/organization/access";

// Mirror of apps/api/src/lib/auth.ts — keep both in sync.
export const statements = {
  ...defaultStatements,
  // Example domain resource — rename it to whatever this app manages.
  project: ["create", "read", "update", "delete"],
  billing: ["read", "manage"],
} as const;

export const ac = createAccessControl(statements);

export const roles = {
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

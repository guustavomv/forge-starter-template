import { authClient } from "./auth-client";

export type OrgRole = {
  id: string;
  role: string;
  permission: Record<string, string[]>;
};

export const BUILT_IN_ROLES = ["owner", "admin", "member"] as const;

/** Roles created at runtime by org admins (dynamic access control). */
export async function fetchOrgRoles(organizationId: string): Promise<OrgRole[]> {
  const { data } = await authClient.$fetch<OrgRole[]>(
    "/organization/list-roles",
    { query: { organizationId } }
  );
  return data ?? [];
}

export function canManage(role: string | undefined): boolean {
  if (!role) return false;
  const parts = role.split(",");
  return parts.includes("owner") || parts.includes("admin");
}

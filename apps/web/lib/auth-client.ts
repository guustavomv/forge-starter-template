import { createAuthClient } from "better-auth/react";
import { emailOTPClient, organizationClient } from "better-auth/client/plugins";
import { ac, roles } from "./permissions";

const baseURL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3333";

export const authClient = createAuthClient({
  baseURL,
  fetchOptions: { credentials: "include" },
  plugins: [
    emailOTPClient(),
    organizationClient({
      ac,
      roles,
      dynamicAccessControl: { enabled: true },
    }),
  ],
});

export const { useSession, useListOrganizations, useActiveOrganization } =
  authClient;

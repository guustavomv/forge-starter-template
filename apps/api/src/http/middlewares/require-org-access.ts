import type { FastifyRequest, preHandlerHookHandler } from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../../lib/auth.js";
import { prisma } from "../../lib/prisma.js";
import { BadRequestError, ForbiddenError, UnauthorizedError } from "../errors.js";

/** Read `organizationId` out of an untyped request part (query/body/params). */
function readOrganizationId(source: unknown): string | undefined {
  if (typeof source !== "object" || source === null) return undefined;
  const value = (source as Record<string, unknown>).organizationId;
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function requireOrgMember(options?: {
  getOrganizationId?: (request: FastifyRequest) => string | undefined;
}): preHandlerHookHandler {
  return async (request) => {
    if (!request.auth) {
      throw new UnauthorizedError("Not authenticated.");
    }

    const organizationId =
      options?.getOrganizationId?.(request) ??
      readOrganizationId(request.query) ??
      readOrganizationId(request.body) ??
      readOrganizationId(request.params);

    if (!organizationId) {
      throw new BadRequestError("organizationId is required.");
    }

    const member = await prisma.member.findFirst({
      where: { organizationId, userId: request.auth.user.id },
    });

    if (!member) {
      throw new ForbiddenError("You are not a member of this organization.");
    }

    request.orgMember = {
      organizationId,
      memberId: member.id,
      roles: member.role
        .split(",")
        .map((role) => role.trim())
        .filter(Boolean),
    };
  };
}

export function requireOrgRole(
  roles: string[],
  message?: string
): preHandlerHookHandler {
  return async (request) => {
    if (!request.orgMember) {
      throw new ForbiddenError(message ?? "Access denied.");
    }
    if (!request.orgMember.roles.some((role) => roles.includes(role))) {
      throw new ForbiddenError(message ?? "Access denied.");
    }
  };
}

export function requireOrgPermission(
  permissions: Record<string, string[]>,
  message?: string
): preHandlerHookHandler {
  return async (request) => {
    if (!request.auth || !request.orgMember) {
      throw new ForbiddenError(message ?? "Access denied.");
    }

    let granted = false;
    try {
      const result = await auth.api.hasPermission({
        headers: fromNodeHeaders(request.headers),
        body: {
          organizationId: request.orgMember.organizationId,
          permissions,
        },
      });
      granted = result.success === true;
    } catch {
      granted = false;
    }

    if (!granted) {
      throw new ForbiddenError(message ?? "Access denied.");
    }
  };
}

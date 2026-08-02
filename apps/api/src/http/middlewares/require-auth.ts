import type { preHandlerHookHandler } from "fastify";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../../lib/auth.js";
import { UnauthorizedError } from "../errors.js";

export const requireAuth: preHandlerHookHandler = async (request) => {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(request.headers),
  });
  if (!session) {
    throw new UnauthorizedError("Not authenticated.");
  }
  request.auth = { session: session.session, user: session.user };
};

import "fastify";

declare module "fastify" {
  interface FastifyRequest {
    auth?: {
      session: { id: string; userId: string };
      user: { id: string; email: string; name?: string | null };
    };
    orgMember?: {
      organizationId: string;
      memberId: string;
      roles: string[];
    };
  }
}

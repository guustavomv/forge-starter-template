# forge-starter-template

A Turborepo starter for multi-tenant web apps: a Fastify API and a Next.js front end that already share auth, organizations, role-based access control and an audit trail.

"Forge" is placeholder branding. See [Rebranding](#rebranding) for the handful of places to change.

## What's inside

### Apps

- `apps/api` — [Fastify](https://fastify.dev/) v5 REST API on port 3333, ESM, [Prisma](https://www.prisma.io/) 7 + PostgreSQL, [BetterAuth](https://www.better-auth.com/) for authentication, [Resend](https://resend.com/) for transactional email, Zod-validated env and routes.
- `apps/web` — [Next.js](https://nextjs.org/) 16 on port 3000, Tailwind v4, [shadcn/ui](https://ui.shadcn.com/) on the `base-nova` (Base UI) style, dark mode via `next-themes`.

### Packages

- `@repo/ui` — React components shared by the apps.
- `@repo/logger` — shared [pino](https://getpino.io/) logger.
- `@repo/eslint-config` — flat ESLint configs: `base`, `next-js`, `react-internal`.
- `@repo/typescript-config` — tsconfig bases: `base`, `nextjs`, `react-library`, `node`.

Everything is TypeScript 5.9, strict, ESM.

### Features already wired up

- **Passwordless auth** — email one-time codes, no passwords stored.
- **Organizations** — multi-tenant by design; routes live under `/[company]`.
- **Roles and permissions** — two built-in roles (`owner`, `billing`) plus custom roles created at runtime through BetterAuth dynamic access control, with a UI to manage them.
- **Invitations** — invite by email, accept via a signed link.
- **Audit log** — every relevant auth and organization mutation is recorded and browsable in the UI.
- **API hardening** — CORS, Helmet, rate limiting, a central error handler and typed route schemas.

## Getting started

Requires Node >= 18, pnpm and Docker.

```sh
pnpm install
cp apps/api/.env.example apps/api/.env   # then fill in the values
cd apps/api && docker compose up -d && pnpm db:migrate && cd ../..
pnpm dev
```

Web on http://localhost:3000, API on http://localhost:3333.

`BETTER_AUTH_SECRET` must be a random 32-byte string:

```sh
openssl rand -hex 32
```

Without `RESEND_API_KEY` no email is sent — read the login code from the API logs instead.

`RESEND_TEMPLATE_OTP` and `RESEND_TEMPLATE_INVITATION` are required and the API refuses to boot
without them. Create and publish both templates in Resend, then paste their IDs into `.env`.
`apps/api/emails/` holds a backup of the current template HTML plus the variables each one
expects — a starting point if you need to recreate them.

## Commands

Run from the repo root:

| Command | What it does |
| --- | --- |
| `pnpm dev` | Run every app in dev mode |
| `pnpm build` | Build every app and package |
| `pnpm lint` | Lint every workspace |
| `pnpm check-types` | Type-check every workspace |
| `pnpm format` | Prettier over `ts,tsx,md` |

Scope to one workspace with `pnpm --filter api <script>` or `pnpm turbo build --filter=web`.

From `apps/api`:

| Command | What it does |
| --- | --- |
| `docker compose up -d` | Start PostgreSQL |
| `pnpm db:generate` | Regenerate the Prisma client after a schema change |
| `pnpm db:migrate` | Create and apply a dev migration |

## Rebranding

The product name lives in three places:

1. `apps/web/components/logo.tsx` — `APP_NAME` and the letter inside `LogoMark`'s `<text>`. Every front-end mention reads from it.
2. `apps/api/.env` — `APP_NAME` (used in email subjects and bodies) and `RESEND_FROM`. The fallback default is in `apps/api/src/env.ts`.
3. `apps/web/app/layout.tsx` — `metadata.description`. The page title already reads `APP_NAME`.

Then, per project:

- `name` in the root `package.json`.
- `apps/web/app/icon.svg` — the favicon, currently the same monogram.
- The Resend templates themselves — their HTML and subject lines carry their own branding and
  cannot read `APP_NAME`. Edit them in the Resend dashboard; `apps/api/emails/` is only a backup
  of what is live there.
- The database name in `apps/api/docker-compose.yml` (`POSTGRES_DB` and the healthcheck) and in `DATABASE_URL`.
- The example permission resource `project`, declared in both `apps/api/src/lib/auth.ts` and `apps/web/lib/permissions.ts`. **Those two files must stay mirrored** — the API enforces the permissions, the web app renders them. `apps/web/app/[company]/roles/page.tsx` decides which resources an org admin can grant.

## Conventions

- ESM everywhere: `"type": "module"`, `.js` import specifiers in TypeScript source.
- Shared tsconfig and ESLint bases come from `@repo/typescript-config` and `@repo/eslint-config`; apps keep only their own overrides.
- Prettier runs from the root only, no per-package config.
- UI is shadcn (`base-nova` style, `neutral` base color, lucide icons). Add primitives with `pnpm dlx shadcn@latest add <item>` from `apps/web` rather than hand-rolling or pulling in another component library.
- Prisma 7 reads its configuration from `apps/api/prisma.config.ts`, not from a `url` in `schema.prisma`. The client is generated to `apps/api/src/generated/prisma` and is gitignored.

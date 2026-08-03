# CLAUDE.md

## Repo overview

`forge-starter-template`: a Turborepo workspace (pnpm workspaces) with two apps sharing UI components and config packages. TypeScript 5.9, ESM everywhere. This is a starter template — "Forge" is placeholder branding meant to be renamed per project (see "Rebranding" below).

## Layout

Apps:

- `apps/api` — Fastify v5 REST API, ESM, port 3333. Prisma 7 + PostgreSQL (via docker-compose). BetterAuth for auth (email OTP + organizations + dynamic access control). Config lives in `apps/api/src/env.ts`.
- `apps/web` — Next.js 16 + Tailwind v4 + shadcn (Base UI), port 3000. The app UI.

Packages:

- `packages/ui` — shared React components (`Button`, `Card`, `Code`) consumed by web.
- `packages/eslint-config` — shared flat ESLint configs: `base` (plain TS), `next-js`, `react-internal`.
- `packages/typescript-config` — shared tsconfig bases: `base`, `nextjs`, `react-library`, `node`.

## Commands

Run from the repo root:

- `pnpm install` — install everything (first command after clone).
- `pnpm dev` — run all apps in dev mode.
- `pnpm build` — build all apps and packages (turbo).
- `pnpm lint` — lint all workspaces (turbo).
- `pnpm check-types` — type-check all workspaces (turbo).
- `pnpm format` — prettier write over ts/tsx/md.
- `pnpm --filter api <script>` / `pnpm --filter web <script>` — run a script in one workspace. Turbo filtering also works: `pnpm turbo build --filter=web`.

API database (from `apps/api`):

- `pnpm db:generate` — regenerate Prisma client after schema changes.
- `pnpm db:migrate` — create/apply a dev migration.
- `docker compose up -d` — start postgres (see `apps/api/docker-compose.yml`).

## Conventions

- ESM everywhere: `"type": "module"` in app/package package.json, `.js` import specifiers in TS, tsx for the api dev server.
- TypeScript strict everywhere. Shared tsconfig bases come from `@repo/typescript-config`; apps/packages extend a base and keep only app-specific overrides (e.g. `outDir`/`rootDir`, `paths`).
- Shared ESLint flat configs come from `@repo/eslint-config`; app configs are one-line imports (`@repo/eslint-config/base`, `@repo/eslint-config/next-js`, `@repo/eslint-config/react-internal`).
- Node-side code (the api) extends `@repo/typescript-config/node.json`; Next.js apps extend `nextjs.json`; UI packages extend `react-library.json`.
- Prettier runs from the root only (no per-package config).

## UI components (apps/web)

- **Always use shadcn components for anything visual.** Never install a third-party UI library for a widget shadcn already ships, and never hand-roll one. If a primitive is missing, add it from the registry first: `pnpm dlx shadcn@latest add <item>` from `apps/web`.
- The style is `base-nova` (Base UI, not Radix) with `baseColor: neutral` and lucide icons — see `apps/web/components.json`. Registry items resolve to that style, so copy-pasting new-york/Radix snippets will not match.
- Use the `shadcn` skill and the shadcn MCP (`search_items_in_registries`, `view_items_in_registries`, `get_item_examples_from_registries`) to find the right component and its official composition before writing UI code.
- Toasts use the shadcn `toast` component (`@/components/ui/toast`, backed by `@base-ui/react/toast`), not `sonner` or any other toast library. `<Toaster />` is mounted once in `apps/web/app/layout.tsx`; fire notifications with `toast.add({ title, type: "success" | "error" | "info" | "warning" | "loading" })`.

## Prisma 7 specifics

- `apps/api/prisma.config.ts` is the source of Prisma config: schema path, migrations path, and the datasource URL (read from `DATABASE_URL` via dotenv). There is no `url` in `schema.prisma`.
- The client is generated to `apps/api/src/generated/prisma` and is gitignored (`apps/api/.gitignore`). Run `pnpm db:generate` after any schema change.
- Postgres runs via `apps/api/docker-compose.yml` (postgres:17-alpine, db `forge`, password `postgres`, port 5432).

## Environment

- `apps/api/.env` holds `APP_NAME`, `DATABASE_URL`, `PORT`, the BetterAuth and Resend settings (see `.env.example`). Never commit `.env`.
- The api binds `0.0.0.0:3333` by default; web runs on 3000.

## Rebranding (template checklist)

The product name lives in exactly three places — change them and the whole app follows:

1. `apps/web/components/logo.tsx` — `APP_NAME` and the letter inside the `<text>` of `LogoMark`. Every web-side mention (page title lives separately, see below) reads from `APP_NAME`.
2. `apps/api/.env` — `APP_NAME` (used in transactional email subjects/bodies) and `RESEND_FROM`. The default is in `apps/api/src/env.ts`.
   The Resend templates carry their own branding in their HTML and subject lines and cannot read `APP_NAME` — edit those in the Resend dashboard. `apps/api/emails/` is a backup of that HTML, not the source of truth.
3. `apps/web/app/layout.tsx` — `metadata.title` / `metadata.description`.

Also rename, per project:

- `name` in the root `package.json`.
- The database name in `apps/api/docker-compose.yml` (`POSTGRES_DB` + healthcheck) and in `DATABASE_URL`.
- The example permission resource `project` in `apps/api/src/lib/auth.ts` and `apps/web/lib/permissions.ts` — these two must stay mirrored, and `apps/web/app/[company]/roles/page.tsx` lists the grantable resources.

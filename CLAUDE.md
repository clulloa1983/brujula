# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**Brújula** — single-user personal productivity web app (Todoist-inspired). Local-first; designed to migrate to Vercel + remote Postgres later. No user auth — OAuth flows exist only to fetch read-only calendar tokens (Google + Microsoft Graph).

Working language for UI strings, comments, and commits: **Spanish**.

## Commands

```bash
npm run dev        # next dev (http://localhost:3000)
npm run build      # next build
npm run start      # next start
npm run lint       # next lint

# Database (Docker)
docker-compose up -d           # Postgres on :5432, pgAdmin on :5050
npx prisma migrate dev         # apply migrations + regenerate client
npx prisma generate            # regenerate client only (after schema edits)
npx prisma studio              # browse DB
```

After editing `prisma/schema.prisma`, always run `prisma generate` (or `migrate dev`) before relying on the updated types — `src/types/index.ts` re-exports directly from `@prisma/client`.

Env: copy `.env.example` → `.env`. Required: `DATABASE_URL`. Calendar integrations need `GOOGLE_*` and `AZURE_AD_*` OAuth credentials.

## Architecture

### Routing (Next.js 14 App Router)

- `src/app/page.tsx` redirects `/` → `/inbox`.
- `src/app/(dashboard)/` — route group wrapping every authenticated-feeling page (`inbox`, `today`, `upcoming`, `project/[id]`, `calendar`, `notes`, `filters`, `reports`, `settings`) in `DashboardShell` (sidebar + content).
- `src/app/api/` — REST handlers grouped by resource (`tasks`, `projects`, `sections`, `tags`, `notes`, `filters`, `calendar`, `reports`, `search`, `export`). Dynamic segments live in `[id]/route.ts`.

### Data layer

- **Prisma** is the single source of truth (`prisma/schema.prisma`). Domain models: `Project` (self-referential, max 2 levels), `Section`, `Task`, `Tag` (M2M with tasks + notes), `Note`, `CalendarEvent`, `CalendarToken`, `Filter`. Enums: `ProjectType`, `ProjectView`, `TaskStatus` (TODO/IN_PROGRESS/DONE), `Priority` (P1–P4), `CalendarSource`.
- `src/lib/prisma.ts` exports a singleton client (HMR-safe).
- "Inbox" = `Task` with `projectId = null`. The tasks API treats `projectId=inbox` as that sentinel.
- Default `GET /api/tasks` filter excludes `DONE` unless `status` is passed explicitly.

### State

- **Zustand** stores in `src/store/` mirror server data for optimistic UI: `taskStore`, `projectStore`, `noteStore`, `calendarStore`, `uiStore` (command palette, mobile sidebar, task form open state, etc.).
- Stores are dumb caches — fetch + mutate logic lives in the corresponding `src/hooks/use*.ts` (`useTasks`, `useProjects`, …). Components consume hooks, not stores directly.
- `useUndoAction` wraps destructive mutations to provide toast-based undo (via `sonner`).

### Calendar integration

- `src/lib/calendar-google.ts` and `src/lib/calendar-outlook.ts` handle OAuth + event sync. Tokens persist in `CalendarToken` (keyed by `provider`).
- Auth callbacks live under `src/app/api/calendar/auth/{google,outlook}/`.
- `POST /api/calendar/sync` pulls from any connected provider and upserts into `CalendarEvent` (dedup via `externalId`).

### Date parsing

- `src/lib/date-parser-es.ts` wraps `chrono-node` with a Spanish-locale layer (day-name map + custom regex patterns like `pasado mañana`). Used by `useDateParser` and `TaskForm`/`DateHighlighter` for natural-language scheduling.

### UI conventions

- **shadcn/ui** (`style: base-nova`, base color `neutral`) — components in `src/components/ui/`. Path alias `@/*` → `src/*`.
- **Tailwind v4** (PostCSS-only config; theme tokens declared inline in `src/app/globals.css` via `@theme inline`). Dark mode via `next-themes` (`attribute="class"`).
- Toasts: `sonner` (`<Toaster richColors position="bottom-right" />` mounted in root layout).
- Icons: `lucide-react`.
- Task creation uses an **inline form** (not modal). Command palette is `Ctrl/Cmd+K` (see `useKeyboardShortcuts`).

## Reference docs in repo

- `brujula-prompt-v2.md` — full product spec / UX reference (sidebar layout, inbox behavior, task form, etc.). Consult this for product decisions before inferring from code.

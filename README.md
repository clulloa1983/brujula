# Brújula

Gestor de productividad personal estilo Todoist — versión web, monousuario y local-first.

## Descripción

**Brújula** es una aplicación web pensada para capturar tareas rápido, organizarlas en proyectos jerárquicos y planificarlas con apoyo de un parser de fechas en español y de un calendario unificado que lee eventos de Google y Outlook.

Está diseñada para un solo usuario: no hay registro ni login de aplicación. Los flujos OAuth existen únicamente para obtener tokens de lectura de calendario.

El stack se eligió pensando en correr todo en local (Postgres en Docker, Next.js en `npm run dev`) y permitir un futuro despliegue a Vercel + Postgres remoto sin cambios estructurales.

## Características

**Captura y organización**
- Inbox para captura sin proyecto (formulario inline, no modal).
- Vistas predefinidas: Hoy, Próximas (7 días), Inbox.
- Proyectos con hasta 2 niveles de jerarquía, color, tipo (Trabajo, Personal, Compras, Hobby, Otro) y favoritos.
- Secciones colapsables dentro de proyectos.
- Etiquetas con color (M2M con tareas y notas).
- Prioridades P1 (urgente) – P4 (sin prioridad).

**Vistas de proyecto**
- Lista con secciones.
- Kanban por estado (`TODO` / `IN_PROGRESS` / `DONE`).
- Calendario mensual del proyecto.

**Productividad**
- Filtros guardados con consulta JSON flexible.
- Notas en Markdown asociables a proyectos y etiquetas.
- Reportes: tareas completadas por período, racha, desglose por proyecto y prioridad.
- Exportación de datos vía `/api/export`.

**Calendario unificado** (solo lectura)
- Sincronización con Google Calendar y Outlook / Microsoft Graph.
- Dedup por `externalId`, sync manual desde Ajustes (`POST /api/calendar/sync`).

**UX**
- Parser de fechas en español (`hoy`, `mañana`, `pasado mañana`, `próximo viernes`, `a las 10am`...).
- Paleta de comandos con `Ctrl/Cmd + K`.
- Atajos de teclado para añadir tarea, navegar y cerrar diálogos.
- Modo oscuro/claro persistente (`next-themes`).

## Stack

| Capa | Tecnología |
| --- | --- |
| Framework | Next.js 14 (App Router) + React 18 + TypeScript |
| Base de datos | PostgreSQL 15 + Prisma 5 |
| Estado cliente | Zustand 5 |
| UI | shadcn/ui (`base-nova`) + Tailwind CSS v4 + Lucide React |
| Fechas | chrono-node 2 + date-fns 4 |
| Toasts | sonner |
| Tema | next-themes |
| Calendario | googleapis (Google) + Microsoft Graph (Outlook) |
| Reportes | recharts |
| Notas | react-markdown + remark-gfm |

## Requisitos

- Node.js 18 o superior.
- Docker Desktop (para Postgres + pgAdmin locales).
- Opcional: proyecto en Google Cloud y/o registro de app en Azure AD si quieres conectar calendarios.

## Setup local

```bash
# 1. Clonar
git clone https://github.com/clulloa1983/brujula.git
cd brujula

# 2. Instalar dependencias
npm install

# 3. Variables de entorno
cp .env.example .env
# Edita .env si necesitas credenciales de Google/Outlook.
# DATABASE_URL ya viene apuntando al Postgres del docker-compose.

# 4. Levantar Postgres + pgAdmin
docker-compose up -d

# 5. Aplicar migraciones (y regenerar cliente Prisma)
npx prisma migrate dev

# 6. Iniciar dev server
npm run dev
```

La app queda en http://localhost:3000 (redirige a `/inbox`). pgAdmin queda en http://localhost:5050 (`admin@brujula.local` / `admin`).

## Variables de entorno

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `DATABASE_URL` | Sí | Cadena de conexión Postgres. Por defecto apunta a `localhost:5433` (puerto expuesto por `docker-compose.yml`). |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Solo Google Calendar | Credenciales OAuth de Google Cloud. |
| `GOOGLE_REDIRECT_URI` | Solo Google Calendar | `http://localhost:3000/api/calendar/auth/google/callback` en local. |
| `AZURE_AD_CLIENT_ID` / `AZURE_AD_CLIENT_SECRET` / `AZURE_AD_TENANT_ID` | Solo Outlook | App registrada en Azure AD. |
| `AZURE_AD_REDIRECT_URI` | Solo Outlook | `http://localhost:3000/api/calendar/auth/outlook/callback` en local. |
| `NEXT_PUBLIC_APP_URL` | No | URL pública de la app (por defecto `http://localhost:3000`). |

## Scripts

```bash
npm run dev          # Next dev server
npm run build        # Build de producción
npm run start        # Start del build
npm run lint         # Next lint

npx prisma migrate dev   # Aplicar migraciones + regenerar cliente
npx prisma generate      # Solo regenerar cliente (tras editar schema)
npx prisma studio        # Explorador visual de la DB
```

> Tras editar `prisma/schema.prisma`, corre siempre `prisma generate` o `prisma migrate dev` antes de depender de los tipos actualizados — `src/types/index.ts` re-exporta desde `@prisma/client`.

## Estructura del proyecto

```
src/
├── app/
│   ├── (dashboard)/        # Rutas con sidebar: inbox, today, upcoming, project/[id],
│   │                       # calendar, notes, filters, reports, settings
│   ├── api/                # Endpoints REST agrupados por recurso
│   ├── layout.tsx          # Layout raíz (ThemeProvider, Toaster)
│   └── page.tsx            # Redirige / → /inbox
├── components/
│   ├── ui/                 # shadcn/ui primitives
│   ├── layout/             # Sidebar, DashboardShell, CommandPalette, ThemeToggle
│   ├── tasks/              # TaskItem, TaskForm, TaskList, DateHighlighter, ...
│   ├── projects/           # KanbanBoard, ProjectCalendar, ProjectModal, ...
│   ├── calendar/           # Month/Week views, EventCard, EventFormDialog, ...
│   ├── notes/              # NoteEditor, NoteList
│   ├── filters/            # FilterFormDialog, FilterResultsView
│   ├── reports/            # ProductivityChart, StreakCounter, ...
│   ├── common/             # EmptyState, PriorityBadge, TagBadge
│   └── providers/          # ThemeProvider
├── hooks/                  # useTasks, useProjects, useCalendar, useDateParser, ...
├── store/                  # Zustand stores: task, project, note, calendar, ui
├── lib/                    # prisma.ts, date-parser-es.ts, calendar-google/outlook.ts
└── types/                  # Re-exports desde @prisma/client
prisma/
├── schema.prisma           # Modelos y enums
└── migrations/             # Migraciones aplicadas
```

Path alias: `@/*` → `src/*`.

## Modelos de dominio

- `Project` (autorreferencial, máximo 2 niveles)
- `Section` (agrupación dentro de proyecto)
- `Task` (Inbox = `projectId IS NULL`)
- `Tag` (M2M con tareas y notas)
- `Note`
- `CalendarEvent` (dedup por `externalId`)
- `CalendarToken` (uno por `provider`)
- `Filter` (consultas JSON)

Enums: `ProjectType`, `ProjectView`, `TaskStatus` (`TODO` / `IN_PROGRESS` / `DONE`), `Priority` (`P1` – `P4`), `CalendarSource`.

## Endpoints API

```
/api/tasks                  GET (list), POST
/api/tasks/[id]             GET, PATCH, DELETE
/api/tasks/reorder          POST
/api/tasks/filter           POST
/api/projects               GET, POST
/api/projects/[id]          GET, PATCH, DELETE
/api/sections               GET, POST
/api/sections/[id]          GET, PATCH, DELETE
/api/tags                   GET, POST
/api/tags/[id]              GET, PATCH, DELETE
/api/notes                  GET, POST
/api/notes/[id]             GET, PATCH, DELETE
/api/filters                GET, POST
/api/filters/[id]           GET, PATCH, DELETE
/api/calendar/events        GET
/api/calendar/events/[id]   GET, PATCH, DELETE
/api/calendar/sync          POST
/api/calendar/auth/google   GET (inicia OAuth) + callback + status
/api/calendar/auth/outlook  GET (inicia OAuth) + callback + status
/api/reports                GET
/api/search                 GET
/api/export                 GET
```

> `GET /api/tasks` excluye `DONE` por defecto salvo que pases `?status=...` explícito. `projectId=inbox` se interpreta como `projectId IS NULL`.

## Integración de calendario

El flujo OAuth de Google/Outlook **no** representa un login de usuario: solo sirve para guardar un token de lectura en la tabla `CalendarToken`. Los callbacks viven en `src/app/api/calendar/auth/{google,outlook}/callback/route.ts`. El refresh se maneja en `src/lib/calendar-google.ts` y `src/lib/calendar-outlook.ts`.

## Convenciones

- Idioma de UI, comentarios y commits: **español**.
- Dark mode: clase en `<html>` (`next-themes` con `attribute="class"`).
- Toasts: `sonner` (`<Toaster richColors position="bottom-right" />` en el layout raíz).
- Iconos: `lucide-react`.
- Formularios de tarea: **inline**, no modales.

## Referencias

- [`CLAUDE.md`](./CLAUDE.md) — guía para asistentes (Claude Code u otros agentes) trabajando en el repo.
- [`brujula-prompt-v2.md`](./brujula-prompt-v2.md) — spec completo de producto / UX. Consultar antes de tomar decisiones de diseño que no estén ya en el código.

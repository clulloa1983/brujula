# Brújula — Prompt de Desarrollo (v2 mejorada)

> Aplicación web de productividad personal inspirada en la UX de Todoist.

---

## Contexto del proyecto

- **Usuario único:** esta app es de uso personal exclusivo, sin sistema de
  cuentas ni registro. No requiere autenticación de usuario.
- **Entorno:** desarrollo local con Docker (PostgreSQL + app), con
  arquitectura preparada para migrar a cloud (Vercel + PostgreSQL remoto)
  cuando sea necesario.
- **Perfil del desarrollador:** experiencia en React/Next.js.
- **Filosofía:** paso a paso, bien hecho. Cada fase debe quedar funcional
  y pulida antes de avanzar a la siguiente.

---

## Stack técnico

| Capa            | Tecnología                                        |
| --------------- | ------------------------------------------------- |
| Framework       | Next.js 14 (App Router), TypeScript               |
| Estilos         | Tailwind CSS                                      |
| UI Components   | shadcn/ui                                         |
| Base de datos   | PostgreSQL (Docker local) + Prisma ORM            |
| Estado global   | Zustand                                           |
| Tema oscuro     | next-themes                                       |
| Parser fechas   | chrono-node (locale `es`) + capa custom español   |
| Calendarios     | Google Calendar API + Microsoft Graph API (solo lectura) |
| Auth OAuth      | Tokens OAuth solo para APIs de calendario (no auth de usuario) |
| Dev environment | Docker Compose (PostgreSQL + pgAdmin opcional)    |

### Nota sobre autenticación

No existe login de usuario. La app corre localmente y se accede
directamente. Los flujos OAuth (Google y Microsoft) existen únicamente
para obtener tokens de acceso a las APIs de calendario. Se implementan
como rutas API internas (`/api/auth/google`, `/api/auth/outlook`) con
almacenamiento seguro de tokens en la base de datos.

---

## Referencia de UX (inspirado en Todoist)

### Layout general

- **Sidebar fija izquierda (~240px)** con dos zonas:
  1. **Navegación global:**
     - Botón "Añadir tarea" (CTA primario, siempre visible)
     - Buscador (abre command palette con `Ctrl+K`)
     - Bandeja de entrada (con badge de tareas pendientes)
     - Hoy (con badge de tareas para hoy)
     - Próximo
     - Filtros y Etiquetas
     - Calendario
     - Notas
     - Reportes
  2. **"Mis Proyectos":**
     - Lista de proyectos con ícono `#` coloreado y badge de conteo
     - Botón `+` para añadir proyecto
     - Proyectos favoritos aparecen arriba con ícono ★
     - Subproyectos indentados (máximo 2 niveles)
  3. **Footer de sidebar:**
     - Toggle modo oscuro/claro
     - Enlace a Configuración
- **Área de contenido principal:** ocupa el resto del ancho.
- **Header mínimo por página:** breadcrumb + acciones contextuales
  (vista, ordenar, filtrar).

### Bandeja de entrada

- Página de captura rápida para tareas sin proyecto asignado.
- Formulario inline siempre visible en la parte superior.
- Estado vacío: ilustración + texto "Captura ahora, planifica después".
- Las tareas permanecen aquí hasta que el usuario las asigne a un proyecto.

### Creación de tarea (formulario inline, NO modal)

Al hacer clic en "Añadir tarea" se expande un formulario inline:

- **Título:** campo de texto con soporte de lenguaje natural para fechas
  en español. Al escribir "mañana a las 10" se resalta la expresión
  detectada con un `span` de color y se autocompleta el campo Fecha.
- **Descripción:** campo secundario, colapsado por defecto. Se expande
  al hacer clic en un enlace "Añadir descripción".
- **Barra de acciones (botones pill):**
  - 📅 Fecha (date picker + sugerencias: Hoy, Mañana, Próxima semana)
  - 🔔 Recordatorio
  - 🚩 Prioridad (P1-P4 con colores)
  - 🏷️ Etiquetas
  - `···` Más opciones: Fecha límite (deadline), Ubicación
- **Footer del formulario:**
  - Izquierda: selector de proyecto (`#Inbox` por defecto)
  - Derecha: botones Cancelar / Añadir tarea

### Prioridades (4 niveles con bandera de color)

| Nivel | Color    | Significado     |
| ----- | -------- | --------------- |
| P1    | Rojo     | Urgente         |
| P2    | Naranja  | Alta            |
| P3    | Azul     | Media           |
| P4    | Gris     | Sin prioridad   |

El checkbox circular de la tarea refleja el color de su prioridad.

### Interacción con tareas

- **Checkbox circular** a la izquierda de cada tarea. Al hacer clic:
  animación de check → la tarea se tacha → se desvanece con delay de
  1.5s (permitiendo deshacer con un botón "Deshacer" tipo toast).
- **Hover sobre tarea:** aparece barra de acciones con íconos:
  editar (lápiz), comentario (burbuja), arrastrar (grip), `···`
- **Menú contextual (`···`):** Añadir tarea encima/debajo, Editar,
  Fecha (atajos: hoy, mañana, próxima semana, personalizar, sin fecha),
  Prioridad (4 banderas), Fecha límite, Recordatorio, Mover a proyecto,
  Duplicar, Copiar enlace, Separador, Eliminar (rojo).
- **Arrastrar y soltar:** reordenar tareas dentro de una lista o moverlas
  entre secciones.

### Modal "Añadir / Editar proyecto"

- Nombre (máx 120 caracteres)
- Color (selector visual con ~16 colores nombrados: Carbón, Rojo,
  Naranja, Amarillo, Verde lima, Verde, Menta, Turquesa, Celeste, Azul,
  Uva, Violeta, Lavanda, Magenta, Salmón, Gris)
- Tipo: Trabajo, Personal, Compras, Hobby, Otro
- Proyecto padre (dropdown, para crear subproyectos — máx 2 niveles)
- Toggle "Añadir a Favoritos"
- Vista preferida: Lista | Panel (Kanban) | Calendario

### Secciones dentro de proyectos

Dentro de la vista Lista de un proyecto, el usuario puede crear
secciones (agrupaciones colapsables). Ejemplo: dentro del proyecto
"Rediseño Web" tener secciones "Diseño", "Desarrollo", "QA".

---

## Modelos de base de datos (Prisma)

```prisma
enum ProjectType {
  WORK
  PERSONAL
  SHOPPING
  HOBBY
  CUSTOM
}

enum ProjectView {
  LIST
  BOARD
  CALENDAR
}

enum TaskStatus {
  TODO
  IN_PROGRESS
  DONE
}

enum Priority {
  P1
  P2
  P3
  P4
}

enum CalendarSource {
  GOOGLE
  OUTLOOK
  LOCAL
}

model Project {
  id          String      @id @default(cuid())
  name        String      @db.VarChar(120)
  type        ProjectType @default(CUSTOM)
  color       String      @default("#808080")
  icon        String?
  parentId    String?
  parent      Project?    @relation("SubProjects", fields: [parentId], references: [id])
  children    Project[]   @relation("SubProjects")
  isFavorite  Boolean     @default(false)
  defaultView ProjectView @default(LIST)
  sortOrder   Int         @default(0)
  sections    Section[]
  tasks       Task[]
  notes       Note[]
  events      CalendarEvent[]
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
}

model Section {
  id        String   @id @default(cuid())
  name      String   @db.VarChar(120)
  projectId String
  project   Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  sortOrder Int      @default(0)
  collapsed Boolean  @default(false)
  tasks     Task[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Task {
  id          String    @id @default(cuid())
  title       String
  description String?
  status      TaskStatus @default(TODO)
  priority    Priority   @default(P4)
  scheduledAt DateTime?
  dueDate     DateTime?
  reminderAt  DateTime?
  completedAt DateTime?
  sortOrder   Int        @default(0)
  projectId   String?
  project     Project?   @relation(fields: [projectId], references: [id], onDelete: SetNull)
  sectionId   String?
  section     Section?   @relation(fields: [sectionId], references: [id], onDelete: SetNull)
  tags        Tag[]      @relation("TaskTags")
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
}

model Tag {
  id    String @id @default(cuid())
  name  String @unique
  color String @default("#808080")
  tasks Task[] @relation("TaskTags")
  notes Note[] @relation("NoteTags")
}

model Note {
  id        String   @id @default(cuid())
  title     String
  content   String   @default("")
  projectId String?
  project   Project? @relation(fields: [projectId], references: [id], onDelete: SetNull)
  tags      Tag[]    @relation("NoteTags")
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model CalendarEvent {
  id         String         @id @default(cuid())
  title      String
  start      DateTime
  end        DateTime
  allDay     Boolean        @default(false)
  source     CalendarSource @default(LOCAL)
  externalId String?        @unique
  projectId  String?
  project    Project?       @relation(fields: [projectId], references: [id], onDelete: SetNull)
  color      String?
  createdAt  DateTime       @default(now())
  updatedAt  DateTime       @updatedAt
}

model CalendarToken {
  id           String   @id @default(cuid())
  provider     String   @unique   // "google" | "outlook"
  accessToken  String
  refreshToken String
  expiresAt    DateTime
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
}

model Filter {
  id        String   @id @default(cuid())
  name      String
  icon      String?
  color     String?
  query     Json     // { priority: ["P1"], tags: ["urgente"], project: "..." }
  sortOrder Int      @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

### Notas sobre los modelos

- `Task.projectId` nullable: si es `null`, la tarea está en la Bandeja
  de entrada.
- `Task.sectionId` permite agrupar tareas dentro de secciones de un
  proyecto.
- `Task.completedAt` se registra al marcar como completada (necesario
  para reportes y racha de productividad).
- `CalendarToken` almacena tokens OAuth de Google y Outlook para
  sincronización de calendario. Los tokens se refrescan automáticamente.
- `Filter` almacena filtros guardados como JSON flexible.
- `Section` permite agrupar tareas dentro de un proyecto.

---

## Páginas y vistas

| Ruta                | Nombre             | Descripción                                                               |
| ------------------- | ------------------ | ------------------------------------------------------------------------- |
| `/inbox`            | Bandeja de entrada | Captura rápida. Tareas sin proyecto (`projectId = null`).                 |
| `/today`            | Hoy                | Tareas con `scheduledAt = hoy` + eventos de calendario del día.           |
| `/upcoming`         | Próximo            | Próximos 7 días agrupados por día. Tareas + eventos.                      |
| `/project/[id]`     | Proyecto           | Tareas del proyecto. Vistas: Lista (con secciones), Panel (Kanban), Calendario. |
| `/calendar`         | Calendario         | Vista mensual/semanal. Eventos de Google (verde), Outlook (azul), locales.|
| `/notes`            | Notas              | Lista de notas con editor Markdown. Filtrar por proyecto o etiqueta.      |
| `/filters`          | Filtros y Etiquetas| Gestión de etiquetas y filtros guardados.                                 |
| `/reports`          | Reportes           | Gráficos: tareas completadas por semana/mes, racha, productividad por proyecto. |
| `/settings`         | Configuración      | Conectar Google/Outlook, gestión de etiquetas, preferencias de tema.      |

### Detalle de vistas de proyecto

- **Lista:** tareas agrupadas en secciones colapsables. Drag & drop
  para reordenar. Formulario inline para añadir tarea al final de cada
  sección o al final de la lista.
- **Panel (Kanban):** columnas por estado (Por hacer, En progreso, Hecho).
  Drag & drop entre columnas cambia el status.
- **Calendario:** vista mensual con las tareas del proyecto posicionadas
  según `scheduledAt`.

---

## Parser de lenguaje natural para fechas (español)

### Hook: `useDateParser`

Usar `chrono-node` con locale español como base, extendido con una capa
custom para expresiones que chrono no cubre bien:

**Expresiones a soportar:**

| Expresión              | Resultado                    |
| ---------------------- | ---------------------------- |
| "hoy"                  | Fecha actual                 |
| "mañana"               | Fecha actual + 1 día         |
| "pasado mañana"        | Fecha actual + 2 días        |
| "el lunes"             | Próximo lunes                |
| "próximo viernes"      | Próximo viernes              |
| "a las 10am"           | Hoy a las 10:00              |
| "a las 14:30"          | Hoy a las 14:30              |
| "mañana a las 10"      | Mañana a las 10:00           |
| "en 3 días"            | Fecha actual + 3 días        |
| "próxima semana"       | Lunes de la próxima semana   |
| "fin de semana"        | Próximo sábado               |

### Comportamiento en el input

1. El usuario escribe en el campo de título: "Revisar informe mañana a las 10"
2. El hook detecta "mañana a las 10" en tiempo real (debounce 300ms).
3. La expresión se resalta con un `span` con fondo de color suave y
   subrayado dentro del input (usar contentEditable o input con overlay).
4. El campo de fecha se autocompleta con el valor parseado.
5. El usuario puede eliminar la fecha manualmente si lo desea.

---

## Integración de calendarios (solo lectura)

### Arquitectura

- Los tokens OAuth se almacenan en `CalendarToken`.
- Una ruta API `/api/calendar/sync` ejecuta la sincronización bajo
  demanda (al abrir /today, /upcoming o /calendar) o con polling cada
  15 minutos si la app está abierta.
- Los eventos se almacenan localmente en `CalendarEvent` con
  `externalId` para evitar duplicados.
- Diferenciación visual:
  - Google Calendar: ícono de Google + borde/badge verde
  - Outlook: ícono de Microsoft + borde/badge azul
  - Eventos locales: color del proyecto

### Flujo de conexión (en /settings)

1. Usuario hace clic en "Conectar Google Calendar"
2. Se inicia flujo OAuth con scopes de solo lectura
   (`calendar.readonly`)
3. Se almacenan tokens y se ejecuta primera sincronización
4. Mismo flujo para Outlook con Microsoft Graph API

---

## UX y diseño

- **Tema:** modo oscuro y claro con `next-themes`. Toggle en footer
  del sidebar.
- **Tipografía:** limpia y legible. Sans-serif para UI, monospace para
  fechas/códigos.
- **Espaciado:** generoso. Sin bordes pesados. Separadores sutiles.
- **Animaciones sutiles:**
  - Checkbox: animación de check al completar
  - Tareas: fade-out al completar con delay para deshacer
  - Sidebar: transiciones suaves al expandir/colapsar secciones
  - Hover: elevación sutil en tarjetas
- **Toast de deshacer:** al completar o eliminar una tarea, aparece un
  toast con botón "Deshacer" durante 5 segundos.
- **Responsive:** funcional desde 1024px (sidebar colapsable en pantallas
  menores).
- **Paleta:**
  - Fondo neutro (blanco/gris muy claro en light, gris oscuro en dark)
  - Acentos por prioridad (rojo, naranja, azul, gris)
  - Colores de proyecto personalizables

### Atajos de teclado

| Atajo      | Acción                              |
| ---------- | ----------------------------------- |
| `Q`        | Abrir Añadir tarea rápida           |
| `Ctrl+K`   | Abrir buscador (command palette)    |
| `1`        | Ir a Bandeja de entrada             |
| `2`        | Ir a Hoy                            |
| `3`        | Ir a Próximo                        |
| `Escape`   | Cerrar modal/formulario activo      |

Los atajos se muestran en tooltips de los menús contextuales.

---

## Estructura de carpetas

```
src/
  app/
    layout.tsx                  → Layout raíz con providers
    (dashboard)/
      layout.tsx                → Layout con sidebar
      inbox/page.tsx
      today/page.tsx
      upcoming/page.tsx
      project/[id]/page.tsx
      calendar/page.tsx
      notes/page.tsx
      filters/page.tsx
      reports/page.tsx
      settings/page.tsx
    api/
      tasks/route.ts            → CRUD tareas
      projects/route.ts         → CRUD proyectos
      notes/route.ts            → CRUD notas
      tags/route.ts             → CRUD etiquetas
      filters/route.ts          → CRUD filtros guardados
      calendar/
        sync/route.ts           → Sincronización de eventos
        auth/
          google/route.ts       → OAuth Google
          outlook/route.ts      → OAuth Outlook
  components/
    ui/                         → shadcn/ui
    layout/
      Sidebar.tsx
      SidebarNav.tsx
      SidebarProjects.tsx
      CommandPalette.tsx
      ThemeToggle.tsx
    tasks/
      TaskItem.tsx
      TaskForm.tsx
      TaskContextMenu.tsx
      TaskList.tsx
      DateHighlighter.tsx       → Overlay para resaltar fechas en input
    projects/
      ProjectModal.tsx
      ProjectList.tsx
      SectionHeader.tsx
      KanbanBoard.tsx
    calendar/
      CalendarView.tsx
      EventCard.tsx
      CalendarConnect.tsx
    notes/
      NoteEditor.tsx
      NoteList.tsx
    reports/
      ProductivityChart.tsx
      StreakCounter.tsx
    common/
      UndoToast.tsx
      EmptyState.tsx
      PriorityBadge.tsx
      TagBadge.tsx
  hooks/
    useDateParser.ts
    useTasks.ts
    useProjects.ts
    useNotes.ts
    useCalendar.ts
    useKeyboardShortcuts.ts
    useUndoAction.ts
  lib/
    prisma.ts
    calendar-google.ts
    calendar-outlook.ts
    date-parser-es.ts           → Extensiones español para chrono-node
    constants.ts                → Colores, prioridades, tipos
  store/
    taskStore.ts
    projectStore.ts
    uiStore.ts                  → Sidebar state, modals, theme
  types/
    index.ts                    → Tipos compartidos
prisma/
  schema.prisma
docker-compose.yml              → PostgreSQL + pgAdmin
.env.example                    → Variables de entorno documentadas
```

---

## Variables de entorno

```env
# Base de datos
DATABASE_URL="postgresql://brujula:brujula@localhost:5432/brujula"

# Google Calendar (solo lectura)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:3000/api/calendar/auth/google/callback

# Microsoft Outlook (solo lectura)
AZURE_AD_CLIENT_ID=
AZURE_AD_CLIENT_SECRET=
AZURE_AD_TENANT_ID=
AZURE_AD_REDIRECT_URI=http://localhost:3000/api/calendar/auth/outlook/callback

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Nota: no se necesita `NEXTAUTH_SECRET` porque no hay autenticación
de usuario.

---

## Fases de implementación

Cada fase debe quedar funcional y pulida antes de avanzar.

### Fase 1 — Cimientos
Setup Next.js 14 + TypeScript + Tailwind + shadcn/ui. Docker Compose
con PostgreSQL. Prisma con todos los modelos. Zustand stores vacíos.
Estructura de carpetas. **Entregable:** `npm run dev` funciona,
`npx prisma db push` crea las tablas, la app muestra una página en
blanco con el layout base.

### Fase 2 — Layout y navegación
Sidebar con las dos zonas (nav + proyectos). Routing entre páginas
con estados vacíos (EmptyState). Toggle modo oscuro/claro. Command
palette básica (`Ctrl+K`). **Entregable:** se puede navegar entre
todas las páginas, el tema se persiste, la sidebar se ve como Todoist.

### Fase 3 — Bandeja de entrada + Formulario de tarea
Formulario inline de creación de tarea. Hook `useDateParser` con
soporte español. CRUD completo de tareas vía API routes. Renderizar
lista de tareas en Inbox. Checkbox con animación de completar.
Toast de deshacer. **Entregable:** se pueden crear, completar,
editar y eliminar tareas en la Bandeja de entrada.

### Fase 4 — Prioridades, etiquetas y menú contextual
Selector de prioridad (4 niveles con bandera). CRUD de etiquetas.
Menú contextual completo en hover de tarea. Acciones: editar,
fecha, prioridad, mover, duplicar, eliminar. **Entregable:**
interacción completa con tareas, menú contextual funcional.

### Fase 5 — Proyectos
Modal crear/editar proyecto. Lista de proyectos en sidebar con
badge de conteo. Página de proyecto con vista Lista (con secciones
colapsables). Subproyectos (máx 2 niveles). Favoritos.
**Entregable:** CRUD completo de proyectos con tareas asociadas.

### Fase 6 — Vistas Panel y Calendario de proyecto
Vista Kanban (columnas por estado, drag & drop). Vista Calendario
mensual del proyecto. Selector de vista en header de proyecto.
**Entregable:** las 3 vistas funcionan y se puede cambiar entre ellas.

### Fase 7 — Hoy y Próximo
Vista `/today` con tareas de hoy agrupadas por proyecto + sección
de eventos. Vista `/upcoming` con próximos 7 días agrupados.
**Entregable:** ambas vistas funcionales con datos reales.

### Fase 8 — Notas
Editor Markdown básico. CRUD de notas. Asociar notas a proyectos
y etiquetas. Lista de notas con búsqueda. **Entregable:** se pueden
crear, editar, eliminar y organizar notas.

### Fase 9 — Integración Google Calendar
Flujo OAuth para Google Calendar (solo lectura). Sincronización de
eventos. Visualización en /today, /upcoming y /calendar. Badge verde.
**Entregable:** eventos de Google Calendar visibles en la app.

### Fase 10 — Integración Outlook Calendar
Flujo OAuth para Microsoft Graph (solo lectura). Sincronización de
eventos de Outlook. Badge azul. **Entregable:** eventos de Outlook
visibles junto a los de Google.

### Fase 11 — Calendario unificado
Vista `/calendar` mensual/semanal con todos los eventos (Google,
Outlook, locales) diferenciados por color e ícono.
**Entregable:** calendario unificado funcional.

### Fase 12 — Filtros guardados
Página `/filters` con gestión de etiquetas y creación de filtros
personalizados. Los filtros aparecen en sidebar.
**Entregable:** se pueden crear y usar filtros guardados.

### Fase 13 — Reportes
Gráfico de tareas completadas por semana/mes. Racha de productividad
(días consecutivos completando tareas). Desglose por proyecto.
**Entregable:** dashboard de reportes funcional.

### Fase 14 — Pulido final
Atajos de teclado completos. Animaciones refinadas. Drag & drop.
Responsive (sidebar colapsable). Búsqueda global en command palette.
Exportar datos (JSON backup). **Entregable:** app pulida y lista
para uso diario.

---

## Instrucciones para el asistente de IA

- Comienza por la Fase 1.
- Antes de escribir código, explica brevemente qué harás en cada
  sub-paso de la fase y espera confirmación.
- Avanza a la siguiente fase solo cuando el usuario lo indique.
- Usa TypeScript estricto (no `any`).
- Sigue las convenciones de Next.js 14 App Router (Server Components
  por defecto, `"use client"` solo cuando sea necesario).
- Cada componente debe ser funcional y estilizado antes de avanzar.
- Incluye comentarios breves en español en el código.

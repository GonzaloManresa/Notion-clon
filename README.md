# Espacio

Espacio de trabajo del equipo, estilo Notion pero **simple y rápido**: páginas anidadas, editor por bloques, tareas compartidas y búsqueda con ⌘K.

**Stack:** Next.js 15 · Supabase (Postgres, auth, realtime) · BlockNote (editor) · Tailwind · Vercel

## Qué hace (v1)

- **Páginas anidadas** con emoji, árbol en el sidebar, mover y borrar (borra subpáginas también)
- **Editor por bloques**: `/` para insertar títulos, listas, to-dos, tablas, código, imágenes; arrastrar bloques para reordenar
- **Guardado automático** (cada ~0,7 s después de dejar de escribir)
- **Favoritos** (por persona) y **recientes**
- **Tareas** compartidas: estado, responsable, fecha, vínculo a una página. Vista **lista** y **tablero** (arrastrar entre columnas). Filtro por persona.
- **Tareas dentro de cada página** (al pie)
- **Búsqueda ⌘K / Ctrl+K** en títulos, contenido y tareas, y crear página o tarea desde ahí
- **Tiempo real**: lo que cambia uno aparece en la pantalla de los otros (sidebar y tareas)
- **Login con link mágico** y acceso solo para los emails del equipo

## Probarlo ya (modo demo)

Sin configurar nada, la app arranca en modo demo y guarda todo en el navegador:

```bash
npm install
npm run dev
```

Abrí http://localhost:3000.

## Ponerlo en serio para el equipo

### 1. Supabase

1. Creá un proyecto en [supabase.com](https://supabase.com) (el plan gratis alcanza).
2. Abrí **SQL Editor → New query**, pegá todo [`supabase/schema.sql`](supabase/schema.sql), **cambiá los 3 emails** del principio por los del equipo y dale **Run**.
3. En **Authentication → URL Configuration**:
   - **Site URL**: la URL de producción (ej. `https://espacio-mendodata.vercel.app`)
   - **Redirect URLs**: agregá `http://localhost:3000/**` y `https://TU-URL.vercel.app/**`
4. En **Project Settings → API** copiá la `Project URL` y la `anon public key`.

### 2. Variables de entorno

Copiá `.env.example` a `.env.local` y completá:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

### 3. Deploy en Vercel

1. En [vercel.com/new](https://vercel.com/new) importá este repo.
2. Cargá las mismas dos variables en **Environment Variables**.
3. Deploy. Pasale la URL a tu equipo: entran con su email y listo.

### Sumar o sacar personas

Desde Supabase → **Table Editor → allowed_emails**: agregá o borrá filas. Quien no esté en esa tabla puede pedir el link, pero entra a una pantalla de "sin acceso" y no ve nada (lo bloquea la base con RLS, no solo la pantalla).

Para cambiar el nombre que se ve de alguien: **Table Editor → profiles → name**.

## Cómo está armado

```
src/
  app/(app)/          pantallas con sidebar: inicio, página (/p/[id]), tareas
  app/login/          login con link mágico
  components/         Sidebar, Editor (BlockNote), CommandMenu (⌘K), tareas
  lib/data/           capa de datos: misma interfaz para demo (localStorage) y Supabase
  lib/store.tsx       estado global con actualizaciones optimistas + realtime
supabase/schema.sql   tablas, seguridad (RLS), triggers y realtime
```

Toda la UI habla con `DataSource` (`src/lib/data/index.ts`). Si mañana querés cambiar de backend, se toca solo esa carpeta.

## Límites conocidos de esta versión

- Si dos personas editan **el mismo texto de la misma página a la vez**, gana el último que guarda. Para 3 personas alcanza; edición colaborativa en vivo (tipo Google Docs) sería la siguiente gran mejora (Yjs + Supabase realtime).
- No anda offline.
- Las imágenes que se pegan en el editor no se suben a ningún storage todavía.
- Sin historial de versiones ni papelera: borrar es definitivo (la app pide confirmación).

## Próximas ideas

- Subida de imágenes a Supabase Storage
- Papelera e historial de versiones
- Edición colaborativa en vivo
- Bases de datos propias (no solo tareas) con propiedades personalizadas
- IA puntual: "resumir página" y "sacar tareas de esta nota"

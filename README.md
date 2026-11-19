<p align="center"><img src="docs/brand/logos/nuvemeter-por-nuvora.svg" width="360" alt="Nuvemeter por Nuvora"></p>

# Nuvemeter

**Cada voz del aula, medida en vivo.** Plataforma de interacción educativa en tiempo real de la familia **Nuvora**: el docente crea y presenta actividades; los estudiantes participan desde el celular con un código de 6 dígitos o un QR, sin registrarse.

- 8 tipos de actividad: encuesta, nube de palabras, cuestionario con puntos, pregunta abierta, verdadero/falso, escala de opinión, ranking (Borda) y preguntas anónimas con votos.
- Gamificación: puntos por acierto y rapidez (calculados en el servidor), temporizador, clasificación y podio.
- Tres vistas independientes: **panel docente**, **celular del estudiante** y **pantalla de proyección**.
- Resultados animados en tiempo real, estadísticas e informe exportable a **CSV** y **PDF**.
- **IA educativa** y **modo clase inteligente**: genera actividades por tema, nivel y objetivo, o a partir de un **PDF** de la clase. Funciona sin clave de IA con un generador sin conexión.
- Presentaciones reutilizables (cada ejecución es una sesión con su propio código e historial), roles docente/admin, protección contra votos duplicados, modo oscuro, PWA y accesibilidad AA.

Manual de marca: [`docs/brand/manual-de-marca.md`](docs/brand/manual-de-marca.md) · versión navegable: https://claude.ai/artifact/Gu1UN46FLUk2pY3Dt63Qf8

---

## Arquitectura

```
Navegador (Next.js 15, React 19)                         Supabase
┌──────────────────────────────┐                  ┌───────────────────────────┐
│ /dashboard  editor, informes │── supabase-js ──▶│ Postgres + RLS            │
│ /host/:id   control en vivo  │   (RLS, RPC)     │  presentations, slides    │
│ /present/:id proyección      │                  │  sessions, participants   │
│ /join → /play/:id estudiante │◀─ Realtime ──────│  responses, qa_*          │
└──────────────┬───────────────┘ (postgres_changes)│ RPC SECURITY DEFINER      │
               │                                   │ Auth (correo + anónimo)   │
               ▼                                   └───────────────────────────┘
  /api/ai/generate (Node) ──▶ Claude (opcional; PDF nativo + salida estructurada)
                         └──▶ generador sin conexión (plantillas + texto del PDF)
```

**Decisiones clave**

| Tema | Decisión |
| --- | --- |
| Estudiantes sin registro | `auth.signInAnonymously()` de Supabase: cada celular obtiene un `uid` y RLS funciona igual que con cuentas. |
| Seguridad de respuestas | Los alumnos no escriben en tablas: sólo llaman RPC (`join_session`, `submit_response`, `submit_question`, `upvote_question`) que validan sesión, actividad abierta, tiempo (+2 s de gracia) y forma de la respuesta. |
| Votos duplicados | `UNIQUE (session_id, slide_id, participant_id)` en `responses`, `PRIMARY KEY` en `qa_votes`, un participante por `uid` y sesión, y opción de **cerrar la sala**. |
| Respuestas correctas | `slides` sólo la lee su dueño; el alumno recibe la actividad saneada por `participant_state()` y la correcta sólo tras revelar. |
| Puntuación | `compute_points()` en SQL: 50–100 % de los puntos base según rapidez. El cliente nunca envía puntos. |
| Tiempo real | Realtime `postgres_changes` (respeta RLS) + resincronización periódica y al volver a la pestaña, para redes escolares inestables. El reloj del alumno se corrige con la hora del servidor. |
| Reutilización | `presentations` (contenido) ≠ `sessions` (ejecuciones). Cada sesión tiene su código y sus resultados. |
| Roles | `profiles.role`: `teacher` (por defecto) o `admin` (lectura global, vista `/dashboard/admin`). Sólo se cambia por SQL. |

### Base de datos

Migración única: [`supabase/migrations/20261119000000_init.sql`](supabase/migrations/20261119000000_init.sql).

| Tabla | Contenido |
| --- | --- |
| `profiles` | Docentes (se crea por trigger al registrarse; los anónimos no tienen perfil). |
| `presentations` | Presentaciones reutilizables del docente. |
| `slides` | Actividades: `type`, `title`, `options` (jsonb), `correct` (jsonb, oculto), `settings` (tiempo, puntos, anonimato, escala…). |
| `sessions` | Ejecuciones en vivo: `pin` (único entre sesiones activas), estado, actividad actual, banderas de votación/resultados/podio, sala cerrada. |
| `participants` | Apodo y puntaje por `uid` y sesión. |
| `responses` | Una respuesta por participante y actividad, con corrección, puntos y tiempo. |
| `qa_questions`, `qa_votes` | Preguntas anónimas y sus votos. |

RPC: `start_session`, `go_to_slide`, `reset_slide`, `duplicate_presentation`, `join_session`, `submit_response`, `submit_question`, `upvote_question`, `leaderboard`, `participant_state`.

### Rutas

| Ruta | Vista |
| --- | --- |
| `/` | Portada y acceso rápido con código. |
| `/join?pin=` | Unirse (destino del QR). |
| `/play/[sessionId]` | Celular del estudiante. |
| `/login` | Acceso y registro docente. |
| `/dashboard` | Presentaciones, crear, duplicar, eliminar, generar con IA. |
| `/dashboard/p/[id]` | Editor con autoguardado, validación y vista del estudiante. |
| `/dashboard/s/[sessionId]` | Informe: estadísticas, podio, gráficas, CSV y PDF. |
| `/dashboard/admin` | Vista de administración (rol `admin`). |
| `/host/[sessionId]` | Control en vivo (atajos ← → R L). |
| `/present/[sessionId]` | Pantalla de proyección. |
| `/api/ai/generate` | Generación de actividades (tema o PDF). |

### Código

```
src/
  app/                 rutas (App Router)
  components/
    ui/                primitivas estilo shadcn/ui (botón, campos, diálogo, interruptor…)
    live/              resultados animados, nube, podio, clasificación, temporizador
    play/              entradas de respuesta del estudiante
    editor/            editor de presentaciones
    ai/                diálogo de generación con IA / PDF
    brand/             isotipo y logotipo
  hooks/               use-host-session (docente/proyección), use-participant (estudiante)
  lib/
    aggregate.ts       agregación de resultados por tipo
    scoring.ts         puntos, temporizador, ranking, podio
    csv.ts / pdf.ts    exportaciones
    slides.ts          plantillas y validación de actividades
    words.ts           normalización de la nube de palabras
    ai/                esquema, generación con Claude y generador sin conexión
    supabase/          clientes navegador/servidor
supabase/              config local, migración y stub de auth para pruebas
tests/unit | db | e2e  pruebas
docs/brand/            manual de marca, logotipos y tokens
```

---

## Ejecutar en local

Requisitos: Node 20+, Docker (para Supabase local).

```bash
npm install
```

```bash
npm run db:start
```

Copia `.env.example` a `.env.local` y pega `API_URL` y `ANON_KEY` que imprime el comando anterior:

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Abre http://localhost:3000, crea una cuenta docente en «Soy docente» y presenta. Para probar como estudiante, abre `/join` en otra ventana privada o en tu celular (misma red: usa la IP de tu equipo).

**IA (opcional):** agrega `ANTHROPIC_API_KEY` en `.env.local` para generar con Claude (modelo por defecto `claude-opus-5-5`, configurable con `NUVEMETER_AI_MODEL`). Sin clave, Nuvemeter usa el generador sin conexión y lo indica en pantalla.

## Pruebas

| Comando | Qué valida |
| --- | --- |
| `npm run typecheck` | Tipos de TypeScript. |
| `npm test` | 20 pruebas unitarias: agregación, puntuación, ranking, CSV, plantillas, generador sin conexión. |
| `npm run test:db` | 21 pruebas de integración SQL contra Postgres: RLS, permisos, PIN, votos duplicados, tiempo, puntuación, Q&A, reinicio, roles. Usa `TEST_DATABASE_URL` (por defecto `postgres://postgres@127.0.0.1:54329/postgres`); con Supabase local: `TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres npm run test:db`. |
| `npm run test:e2e` | Playwright contra Supabase real: docente crea y presenta, dos estudiantes se unen por código, encuesta, quiz con revelado y podio, nube de palabras, fin de sesión, CSV; y generación desde PDF. Requiere `npm run build` y Supabase local. |

`docs/brand/verificar-contraste.py` comprueba los 48 pares de color de la marca contra WCAG AA.

## Desplegar

1. **Supabase**: crea un proyecto y aplica la migración:

   ```bash
   npx supabase link --project-ref TU_PROYECTO
   ```

   ```bash
   npx supabase db push
   ```

2. En el panel de Supabase:
   - **Authentication → Sign In / Providers**: activa *Anonymous sign-ins* (necesario para estudiantes) y *Email*.
   - **Authentication → Rate Limits**: sube «anonymous sign-ins per hour» (por defecto 30 por IP). Un salón comparte IP pública; usa al menos 300.
   - **Authentication → URL Configuration**: agrega tu dominio y `https://TU_DOMINIO/auth/callback`.
   - Opcional: activa CAPTCHA para inicios anónimos si la app es pública.
3. **Next.js** (Vercel, Netlify o cualquier host Node): define `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y, si usas IA, `ANTHROPIC_API_KEY`. La ruta `/api/ai/generate` necesita runtime Node y hasta 300 s.
4. Para nombrar un administrador:

   ```sql
   update public.profiles set role = 'admin' where id = 'UUID_DEL_USUARIO';
   ```

## Límites conocidos del MVP

- Un estudiante que borra los datos del navegador obtiene un nuevo `uid` y podría votar de nuevo; mitígalo cerrando la sala cuando ya entraron todos.
- El límite de solicitudes de IA es en memoria por instancia (6 por minuto por docente).
- El informe PDF usa Helvetica estándar; los caracteres fuera de Latin-1 (p. ej. emoji) no se dibujan.

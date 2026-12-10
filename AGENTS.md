# EVENTO.AI: reglas para agentes de código

Este archivo lo leen las dos IA del equipo: Claude Code (Ian) y Antigravity (Ricardo).

## Flujo: primero la spec

No programes una tarea sin una spec aprobada por la persona. Los pasos están en [specs/README.md](specs/README.md). Los arreglos de menos de 30 minutos no llevan spec.

| Archivo | Para qué |
|---|---|
| [TAREAS.md](TAREAS.md) | Qué sigue y de quién es |
| [specs/](specs) | Qué construir en cada tarea y cuándo está lista |
| [PLAN.md](PLAN.md) | Alcance, arquitectura y horario |
| [lib/schema.ts](lib/schema.ts) | Contrato de datos |

## Reglas

- **Dueños de carpetas.** Ricardo: `app/api`, `lib`, `supabase`, `deska-panel`. Ian: páginas de `app` y `components`. No toques lo del otro sin avisar.
- **Contrato.** `lib/schema.ts` es la única fuente de tipos. Solo se cambia de acuerdo entre los dos.
- **El Diseñador devuelve JSON, nunca HTML.**
- **Fechas**: `date` y `time` son locales y se muestran tal cual. Para saber qué día es hoy, usar `America/Mexico_City`; el servidor corre en UTC.
- **No inventar** fecha, hora ni lugar: si falta, se pregunta al usuario.
- **Llaves** solo en `.env.local` y solo en el servidor. El repo es público.
- **Textos** de la interfaz en español de México, simples y sin tecnicismos.
- **Celular primero.** Probar a 375 px de ancho.
- Antes de subir a `main`: `npm test`, `npm run lint` y `npm run build` sin errores.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

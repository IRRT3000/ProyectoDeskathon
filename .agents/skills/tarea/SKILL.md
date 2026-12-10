---
name: tarea
description: Toma la siguiente tarea de Ricardo en TAREAS.md y la lleva de la spec al código comprobado. Usar cuando pida empezar, continuar o terminar una tarea del proyecto.
---

Sigue el flujo de `specs/README.md`, en orden y sin saltarte la aprobación.

1. Actualiza `main` y lee `specs/README.md`, `TAREAS.md` y `lib/schema.ts`.
2. Elige la tarea: la que pidió la persona o, si no dijo, la primera sin marcar de Ricardo en `TAREAS.md`. Su nombre es `persona-número`, por ejemplo `ian-2`.
3. Si no existe su spec en `specs/`, escríbela con `specs/_plantilla.md`. Si existe, léela.
4. Si el estado es "Por aprobar", resume la spec en 5 líneas o menos, muestra las dudas y **detente** hasta que la persona la apruebe.
5. Con la spec aprobada, programa en una rama con el nombre de la tarea. Solo lo que dice la spec y solo en las carpetas de Ricardo.
6. Comprueba cada punto de "Listo cuando" y di cómo lo comprobaste. Nunca marques algo que no viste funcionar.
7. Corre `npm test`, `npm run lint` y `npm run build`. Enseña el resultado y pide el visto bueno antes de unir a `main` y marcar la tarea.

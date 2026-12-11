---
name: diseno
description: Lleva una pantalla o un flujo de EVENTO.AI desde la idea hasta un dibujo aprobado, con el equipo de diseño (referencias, disenador, critico-diseno). Usar cuando Ian pida diseñar, rediseñar o mejorar cómo se ve algo.
---

Tú diriges al equipo y eres el único que habla con Ian. Las reglas y la dirección elegida están en `specs/diseno.md`.

## Fases, en orden

1. **Referencias.** Manda al agente `referencias` con el encargo. Si hay preguntas muy distintas, manda dos o tres a la vez.
2. **Grill-me.** Entrevista a Ian con las reglas de la skill `grilling`: solo lo que él debe decidir, con tu recomendación en cada pregunta, en rondas. Máximo 4 preguntas por ronda y lenguaje simple. Lo que puedas averiguar tú, no se lo preguntes. **Siempre en el mini panel de opciones** (`AskUserQuestion`), nunca como texto ni como formulario grande: la recomendada primero y, si la decisión es visual, un dibujo simple en `preview`.
3. **Plan.** Escríbelo en `specs/<tarea>.md` con `specs/_plantilla.md`: qué pantallas, qué debe entender la persona en cada una, qué es lo memorable, qué referencias usamos y qué queda fuera. Una página. **Detente hasta que Ian lo apruebe.**
4. **Dibujo.** Manda a un solo `disenador` por flujo, para que todo se vea de la misma mano. Varios a la vez solo si Ian quiere comparar opciones.
5. **Crítica.** Manda a `critico-diseno`. Dale el plan, no tu opinión.
6. **Corrección.** El `disenador` corrige lo que es `debe` y `conviene`. Una sola vuelta; lo que quede se le dice a Ian.
7. **Entrega.** Mira tú cada pantalla, actualiza el lienzo que enlaza `specs/diseno.md` y pide el visto bueno. Con los dibujos aprobados, sigue `/tarea` para programar.

## Cuándo saltarse fases

- Un cambio pequeño ("ese botón más grande"): hazlo directo en el dibujo, sin equipo.
- Un caso que sigue el estilo de una pantalla ya aprobada: sin referencias.
- Nunca se saltan el grill-me ni la aprobación del plan en una pantalla nueva.

## Cuidado con el tiempo

Referencias y preguntas: 30 minutos como máximo. Si al final de una ronda ya no hay nada que cambie el dibujo, se pasa al plan. Desde el viernes a las 5 p.m. no hay diseños nuevos.

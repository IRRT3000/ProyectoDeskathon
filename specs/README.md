# Cómo trabajamos: primero la spec, luego el código

Una **spec** es una hoja corta que dice qué se va a construir y cómo se sabe que quedó bien. La IA la escribe, la persona la aprueba, y solo entonces se programa.

## Los 4 pasos

1. **Spec.** La IA copia `_plantilla.md` a `specs/<tarea>.md` (por ejemplo `ian-2-subir-captura.md`) y la llena con lo que dicen `TAREAS.md`, `PLAN.md` y `lib/schema.ts`. Pregunta solo lo que no pueda resolver ahí. **Máximo 10 minutos.**
   **Si es una pantalla,** primero se dibuja en el lienzo de diseño y la spec enlaza el dibujo. Las reglas están en [diseno.md](diseno.md).
2. **Aprobación.** La persona la lee y dice "aprobada". Sin eso no se programa. La IA cambia el estado a `Aprobada`.
3. **Código.** En una rama con el nombre de la tarea (`ian-2-subir-captura`). Solo lo que dice la spec.
4. **Comprobación.** La IA prueba cada punto de "Listo cuando" y marca únicamente los que vio funcionar. Después corre `npm test`, `npm run lint` y `npm run build`. Si todo pasa, la persona da el visto bueno, se une a `main`, el estado pasa a `Terminada` y se marca la tarea en `TAREAS.md`.

## Reglas para que no nos quite tiempo

- Una página como máximo. Si sale más larga, la tarea es muy grande: se divide.
- Sin spec: errores, textos, colores y cualquier cambio de menos de 30 minutos.
- Si al programar descubrimos que la spec estaba mal, se corrige la spec y se sigue. No se deja mintiendo.
- Cambiar `lib/schema.ts` necesita el sí de Ian **y** de Ricardo.
- Desde el viernes a las 5 p.m. ya no hay specs nuevas: solo se arreglan errores.

## Cómo se usa

En Claude Code (Ian) o Antigravity (Ricardo), escribe `/tarea` y la IA toma tu siguiente tarea. También puedes decirle cuál: "/tarea ian-3".

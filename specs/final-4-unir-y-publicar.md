# final-4: unir todo, publicar y avisar que se puede grabar

**Estado:** Aprobada por Ian el viernes 11 en la noche
**Responsable:** Orquestador. Ian da el «Sí, únela»

## Qué hace

A la 1:00 a.m., o antes si todo está listo, se juntan en una rama `final` todas las piezas revisadas. Se prueba como si fuera el demo y, con el sí de Ian, se une a `main`. Vercel la publica y el orquestador comprueba que producción funciona. Entonces avisa a Ian y a la sesión del video que ya se puede grabar.

## Qué entra

1. Lo de Ricardo con `escena` y la peda (bbdc428).
2. El partido (`viernes-7-partido`) y la regla nueva del Diseñador de Ricardo, si los dos pasan sus pruebas a la 1:00 a.m.
3. Los arreglos del tester (`cazar-fallos`) y los arreglos graves de la revisión de código.
4. Los documentos (`entrega-final`): README, guion, licencia MIT si Ricardo dijo que sí, y TAREAS.md.
5. Las specs de esta noche (`noche-final`).

## Listo cuando

- [ ] `final` junta todo sin conflictos sin resolver, y `npm test`, `npm run lint` y `npm run build` pasan
- [ ] En la rama `final`, a 375 y 320 px: carne asada, cumpleaños, posada, gala, peda y (si entra) partido se ven como su mini demo, y un evento viejo sin `escena` sale como antes
- [ ] El flujo del video funciona de punta a punta con la IA real: captura → preguntas → «Elegí la escena de asada» → invitación → confirmar → panel → «cámbialo a las 6»
- [ ] Ian dijo «Sí, únela». Sin eso no se une
- [ ] Vercel terminó de publicar sin errores, y en evento-ai-eight.vercel.app la portada, una invitación y el panel abren bien en el celular
- [ ] Se le avisa a Ian y a la sesión del video, con un chat de ejemplo para cada escena
- [ ] TAREAS.md y el estado de las specs que entraron dicen `Terminada`

## Si algo sale mal

- Una pieza no pasa sus pruebas: se deja fuera y entra el resto.
- Producción falla después de unir: se regresa `main` al commit anterior y se le avisa a Ian antes de intentar otra vez.

## Usa del contrato

`lib/schema.ts` con `Design.escena` opcional, ya aceptado por los dos.

## No incluye

- Pulido que no esté listo a la 1:00 a.m.: sigue en final-5 y entra en la mañana, con otro sí de Ian.

## Dudas

Ninguna.

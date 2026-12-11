# viernes-2: la app con datos reales

**Estado:** Aprobada por Ian el viernes a las 12:30 p.m.
**Responsable:** Claude escribe el código con permiso de Ian y de Ricardo. Ricardo: base de datos y llaves. Ian: Vercel, pruebas y video.

Por hoy, una sola mano edita `lib`, `app/api` y `deska-panel`: Claude. Ricardo no sube cambios ahí mientras tanto.

## Qué hace

La dirección pública deja los datos de ejemplo. Cualquiera sube su chat, publica su evento, confirma desde otro celular y pide cambios.

## Tandas

| Hora | Qué | Se prueba |
|---|---|---|
| 12:30 a 1:20 | **1. Conectar.** Unir el trabajo de Ricardo, modelo rápido, llaves en Vercel, publicar | Un recorrido real desde un celular |
| 1:20 a 2:20 | **2. Que no truene.** Publicar aunque falle la IA, textos largos, topes por hora, cupo, enlace con el nombre del evento, frases de los agentes | Con IA y base simuladas |
| 2:20 a 3:10 | **3. El chat del organizador.** «Hielo (Beto)», contestar lo que se pregunta, decir lo que no pudo, lugar con su dirección, fechas | Con IA y base simuladas |
| 3:10 a 4:00 | **4. Ronda con IA real.** Carne asada, boda, cumpleaños y respaldo con Gemini | En la dirección pública |
| 4:00 a 5:00 | **5. Tres personas ajenas.** Solo se arregla lo grave | Cada una publica sin ayuda |
| 5:00 a 7:30 | **6. Panel de Deska** (7 puntos extra) y README | Dentro de Deska |
| 8:15 en adelante | **7. Video y entrega** | Todo abre en incógnito |

## Listo cuando

- [ ] Un evento creado en un celular se abre en otro
- [ ] El total no se duplica cuando confirma alguien que ya estaba en el chat
- [ ] «Beto lleva el hielo y Karla las tortillas» sale bien 3 de 3 veces
- [ ] Publicar funciona aunque la IA no conteste
- [ ] Al preguntar por una persona, contesta solo sobre ella
- [ ] No acepta fechas que ya pasaron, y pregunta si «el sábado» es hoy
- [ ] Tres personas ajenas publican su evento sin ayuda

## Cortes

- 1:30 p.m.: si la conexión no funciona, todo lo demás espera.
- 3:10 p.m.: lo que no esté terminado no entra antes de la prueba.
- 3:45 p.m.: si falla algo básico, se regresa a la última versión buena.
- 7:30 p.m.: si el panel de Deska no carga, se abandona.

## Usa del contrato

`lib/schema.ts` y `supabase/schema.sql`, sin cambiarlos.

## No incluye

Acciones de Deska para otros agentes, subir el tope de eventos por hora, recorrer la hora de fin y cambiar la frase del evento cuando cambia el título. Nadie lo notaría en la demo.

## Dudas

Ninguna. Se paga con la llave de Ian, con límite de gasto.

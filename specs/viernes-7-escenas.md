# viernes-7-escenas: la peda y el partido, cada uno con su escena

**Estado:** Aprobada por Ian el viernes 11 a las 6:10 p.m. Ricardo aceptó el cambio de contrato (`escena` opcional) y ya trabaja en viernes-7-escenas-backend
**Responsable:** Ian (escenas 3D, página y colores) y Ricardo (contrato y Diseñador)

## Qué hace

Si el chat es de una peda, la página del evento ya no sale con la mesa de un cumpleaños: sale una peda, con su propio lugar, su luz y sus colores. Si es un partido, sale el ambiente de un partido. Quien decide qué escena toca es el agente Diseñador, y su decisión queda escrita en la bitácora («Elegí la escena de peda: hablan de cheves y botanas»).

Se hace una escena a la vez: primero la peda y luego el partido. Cada una se planea antes con el equipo de diseño y lleva su mini demo.

## Cómo se ve

- **Mismo estilo 3D** que las mesas de hoy: mismas personas, misma cámara de arriba y el mismo momento de «te sientas».
- **Reusar lo que ya hay** (personas, sillas, platos, luz de noche) y hacer nuevo solo lo que hace falta para que se entienda el lugar.
- **El entorno cambia, no solo la comida.** La peda pasa en otro lugar (por ejemplo, un patio con foquitos y una cubeta de cheves). El partido pasa en un lugar de partido (por ejemplo, junto a una cancha o frente a una pantalla). Qué lugar exactamente sale de las referencias y lo decide Ian.
- **Colores de la página:** la hoja, los botones y el fondo toman los colores de cada escena, como hoy día, noche y gala.

## Para Ricardo (contrato y agente)

1. En `lib/schema.ts`, `Design` agrega `escena`, opcional: `z.enum(["asada", "cumple", "posada", "peda", "partido", "gala"]).optional()`. Es opcional para que los eventos ya guardados sigan funcionando.
2. En el prompt del Diseñador (`lib/agentes/disenador.ts`): elegir `escena` según el chat, con la regla de cada una, y anotar en la bitácora qué eligió y por qué, en una frase.
3. El Verificador revisa que la escena cuadre con el evento: una peda no sale con escena de gala.
4. Pruebas: que un chat de cheves dé `peda`, uno de partido dé `partido` y los de hoy no cambien.

Es un cambio al contrato, así que se hace de acuerdo entre los dos (AGENTS.md).

## Para Ian (pantallas)

1. `components/mesa/acomodo.ts`: si viene `design.escena`, se usa. Si no viene, se aplica la regla de hoy (emoji y título).
2. Ambientes nuevos `peda` y `partido` en `public/mesa/`, hechos con el código de Blender de `arte/mesa-3d`, con los colores en `hoja.module.css`.
3. Mientras trabajan los agentes, el renglón del Diseñador enseña la escena que eligió.

## Listo cuando

- [ ] La peda y el partido se ven como su mini demo aprobada, a 375 y 320 px
- [ ] Un chat de peda real da la escena de peda, elegida por el Diseñador, y se lee en la bitácora
- [ ] Los eventos de hoy (carne asada, cumpleaños, posada, gala) se ven igual que antes
- [ ] Un evento guardado sin `escena` sigue saliendo con la regla de hoy
- [ ] Confirmar, «tal vez», «no puedo», lleno y cerrado siguen funcionando en las escenas nuevas
- [ ] Las imágenes de una página pesan menos de 600 KB
- [ ] Probado en el Android
- [ ] `npm test`, `npm run lint` y `npm run build` sin errores

## No incluye

- Más tipos de fiesta (baby shower, graduación), textos con otro tono, «qué llevar» sugerido y animaciones propias al confirmar.
- La toma del video. Se graba al final, cuando las escenas estén publicadas.

## Orden y tiempos

1. Peda: referencias y preguntas (30 min), mini demo y crítica (1 h), Blender y página (2 h).
2. Contrato y Diseñador (Ricardo, al mismo tiempo que el paso 1, unas 1.5 h).
3. Partido: el mismo proceso (3 h).
4. Grabar el video completo.

Si a las 2 a.m. la peda no está publicada, se para y se graba el video con lo de hoy.

## Dudas

1. Que Ricardo acepte el cambio de contrato (`escena` opcional en `Design`).
2. El lugar exacto de cada escena: sale de las referencias, en la siguiente ronda de preguntas.

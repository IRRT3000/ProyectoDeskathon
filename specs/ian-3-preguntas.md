# ian-3: Contestar lo que falta y publicar

**Estado:** Terminada
**Responsable:** Ian

## Qué hace

Cuando los agentes terminan de leer, quien organiza ve su mesa con la gente ya sentada y contesta solo lo que falta: si es a las 5 de la tarde y en cuál parque. Toca "Publicar evento", ve trabajar al Diseñador y llega a la página de su evento.

Dibujo en el [lienzo](https://claude.ai/artifact/CwnQf36HPbWTR5rdcE2pH2): 3 Pregunta.

## Listo cuando

- [x] Se ven el título, la fecha, la mesa con nombres, y quién dijo "tal vez" o "no puede"
- [x] Cada pregunta sale con su texto y su control: reloj para la hora, calendario para la fecha, texto para lo demás
- [x] "Sí, 5:00 p.m." se contesta con un toque; "Elegir otra hora" abre el reloj
- [x] Nada viene contestado de antemano
- [x] "Publicar evento" con algo vacío no publica: marca lo que falta y lo dice
- [x] Al publicar se ven los pasos del Diseñador y del Verificador, incluido el regreso
- [x] Si la API dice que aún falta algo, salen las preguntas que quedan y no se borra lo contestado
- [x] Si algo falla, lo dice, conserva las respuestas y deja intentar otra vez
- [x] Si no falta nada, va directo a "Publicar evento"
- [x] Al terminar abre `/e/{slug}`
- [x] Cambios de [noche-1](noche-1-pulido.md): "Publicar evento" va al final y no tapa nada, un solo renglón del Verificador con cuántos datos faltan, y cada aviso junto a su pregunta
- [x] A 375 px como el dibujo, sin desbordarse a 320 px, y se puede usar con teclado

## Usa del contrato

`IntakeResponse`, `Question`, `Answer`, `PublishRequest`, `PublishResponse`. Datos: `intakeFalso` y `bitacoraFalsa`. La llamada va en `components/crear/api.ts`, falsa hasta que exista la ruta.

## No incluye

Corregir lo que el Extractor leyó mal (se pide en el panel, ian-5) ni el panel.

## Dudas

Ninguna. Al publicar se abre la página del evento (decidido por Ian). El botón "Ir a mi panel", visible solo para quien organiza, se agrega en ian-5.

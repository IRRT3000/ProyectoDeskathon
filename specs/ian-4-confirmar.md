# ian-4: Página con la mesa y confirmar asistencia

**Estado:** Por aprobar
**Responsable:** Ian

## Qué hace

El invitado abre el enlace y ve la mesa con una silla libre: "Tu lugar". Dice si va, escribe su nombre y cuántos son, y al enviar su silla se acerca a la mesa. Sin cuenta. Si cambia de opinión, entra otra vez desde el mismo celular y cambia su respuesta.

Dibujos en el [lienzo](https://claude.ai/artifact/CwnQf36HPbWTR5rdcE2pH2): 4 Página, 5 Confirmado, 11 Tal vez, 12 No puedo, 13 Sin lugar, 13b Cerrado y "Título largo".

## Listo cuando

- [ ] `/e/carne-asada-k7m2` se ve como el dibujo 4, con los colores de `design`
- [ ] Voy, Tal vez y No puedo abren sin elegir; "¿Cuántos van?" solo sale con Voy
- [ ] "Enviar respuesta" con algo vacío no envía: lo marca y lo dice
- [ ] **Voy:** la silla se acerca, "Listo, ya tienes tu lugar" y el total que devuelve la API
- [ ] **Tal vez** y **No puedo:** su pantalla, sin prometer lugar
- [ ] Al volver a abrir el enlace en ese celular sale su respuesta y puede cambiarla sin escribir todo otra vez
- [ ] Con cupo lleno o respuestas cerradas sale su pantalla, también si se llenó mientras escribía
- [ ] Si falla, lo dice y no borra lo escrito
- [ ] Se lee con cualquier par de colores y con el título más largo
- [ ] A 375 px como el dibujo, sin desbordarse a 320 px, con teclado y sin animación si se pide

## Usa del contrato

`PublicEvent`, `RsvpRequest`, `RsvpResponse`, `ApiError`. El celular guarda `rsvp_token` y la respuesta. La llamada va en `components/evento/api.ts`, falsa hasta que exista la ruta (ricardo-6).

## Decisión

Por ahora **todos** los eventos usan la mesa, diga lo que diga `design.template`. Así no dependemos de que Ricardo cambie nada. El cartel se queda guardado y vuelve en ian-6.

## No incluye

Calendario, WhatsApp e imagen del enlace (ian-7), ni el panel (ian-5).

## Dudas

Qué ve quien ya había dicho que sí en el chat si la fiesta se llenó.

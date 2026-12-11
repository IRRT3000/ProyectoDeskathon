# ian-4: Página con la mesa y confirmar asistencia

**Estado:** Terminada
**Responsable:** Ian

## Qué hace

El invitado abre el enlace y ve la mesa con una silla libre: "Tu lugar". Dice si va, escribe su nombre y cuántos son, y al enviar su silla se acerca a la mesa. Sin cuenta. Si cambia de opinión, entra otra vez desde el mismo celular y cambia su respuesta.

Dibujos en el [lienzo](https://claude.ai/artifact/CwnQf36HPbWTR5rdcE2pH2): 4 Página, 5 Confirmado, 11 Tal vez, 12 No puedo, 13 Sin lugar, 13b Cerrado y "Título largo".

## Listo cuando

- [x] `/e/carne-asada-k7m2` se ve como el dibujo 4, con los colores de `design`
- [x] Voy, Tal vez y No puedo abren sin elegir; "¿Cuántos van?" solo sale con Voy
- [x] "Enviar respuesta" con algo vacío no envía: lo marca y lo dice
- [x] **Voy:** la silla se acerca, "Listo, ya tienes tu lugar" y el total que devuelve la API
- [x] **Tal vez** y **No puedo:** su pantalla, sin prometer lugar
- [x] Al volver a abrir el enlace en ese celular sale su respuesta y puede cambiarla sin escribir todo otra vez
- [x] Con cupo lleno o respuestas cerradas sale su pantalla
- [x] Si se llenó mientras escribía, o son más de los que caben, lo dice ahí mismo y puede bajar el número
- [x] Con cupo lleno, "Yo ya había dicho que sí" deja confirmar a quien estaba en el chat
- [x] Si falla, lo dice y no borra lo escrito
- [x] Se lee con cualquier par de colores y con el título más largo
- [x] A 375 px como el dibujo, sin desbordarse a 320 px, con teclado y sin animación si se pide

## Usa del contrato

`PublicEvent`, `RsvpRequest`, `RsvpResponse`, `ApiError`. El celular guarda `rsvp_token` y la respuesta. La llamada va en `components/evento/api.ts`, falsa hasta que exista la ruta (ricardo-6).

## Decisión

Por ahora **todos** los eventos usan la mesa, diga lo que diga `design.template`. Así no dependemos de que Ricardo cambie nada. El cartel ya no existe: [mesa-3d.md](mesa-3d.md) cambió después cómo se ve y los textos de esta pantalla.

## No incluye

Calendario, WhatsApp e imagen del enlace (ian-7), ni el panel (ian-5).

## Dudas

Ninguna. Ian decidió que, con la fiesta llena, quien ya había dicho que sí en el chat puede confirmar.

**Para Ricardo (ricardo-6):** con cupo lleno, `POST /rsvp` debe aceptar un "sí" si el nombre ya está en la lista con "sí" y no pide más lugares que antes. A los demás les responde `cupo_lleno`, con un mensaje que diga cuántos lugares quedan.

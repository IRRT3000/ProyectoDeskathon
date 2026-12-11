# ian-1: Página del evento

**Estado:** Terminada
**Responsable:** Ian

## Qué hace

El invitado abre el enlace que le llegó por WhatsApp y en segundos entiende qué es, cuándo, dónde y qué llevar. Es la pantalla que más se ve en el video, así que tiene que verse como una invitación, no como un formulario.

## Listo cuando

- [x] `/e/carne-asada-k7m2` muestra el evento falso con el estilo "fiesta"
- [x] Sin bajar la pantalla, a 375 px se ven: título, fecha, hora y lugar
- [x] La fecha se lee "sábado 19 de diciembre, 5:00 p.m." en cualquier zona horaria
- [x] "Cómo llegar" abre Google Maps con la dirección
- [x] Muestra cuántas personas van, sin nombres
- [x] Los colores salen de `design`: al cambiarlos, la página cambia y el texto se sigue leyendo
- [x] Sin descripción o sin cosas que llevar, esa sección desaparece
- [x] Un enlace que no existe muestra "No encontramos este evento"

## Usa del contrato

`PublicEvent` y `Design`. Datos: `eventoPublicoFalso`.

## No incluye

Formulario para confirmar (ian-4), estilos elegante y casual (ian-6), mapa incrustado, WhatsApp y calendario (ian-7).

## Dudas

Ninguna.

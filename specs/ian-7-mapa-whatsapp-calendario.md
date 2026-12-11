# ian-7: Mapa, WhatsApp y calendario

**Estado:** Aprobada por el revisor de la noche (ver [noche.md](noche.md)); el dibujo pasa primero por una mini demo
**Responsable:** Ian

## Qué hace

Quien recibe la invitación ve dónde es en un mapa chico, llega con un toque y guarda la fecha en el calendario de su celular para que no se le olvide. Cuando el enlace se manda por WhatsApp, llega con la foto de la mesa, el nombre del evento, el día y la hora.

## Listo cuando

- [x] La página del evento enseña un mapa del lugar con el tono de cada ambiente; al tocarlo, o al tocar "Cómo llegar", se abre Google Maps
- [x] Deslizar la página con el dedo encima del mapa no mueve el mapa
- [x] Si el mapa no carga, queda la dirección y "Cómo llegar"
- [ ] Al apartar tu lugar aparece "Guardar en mi calendario": en Android abre Google Calendar con todo lleno; en iPhone y computadora descarga el evento
- [x] Día, hora y zona horaria salen bien aunque el celular esté en otra zona. Un evento que termina después de medianoche acaba al día siguiente. Sin hora de fin, no se inventa una
- [ ] El enlace en WhatsApp trae foto de la mesa (según la fiesta), nombre, día y hora. La foto pesa menos de 300 KB
- [x] "Compartir por WhatsApp" y "Mandar este recordatorio" abren WhatsApp con el mensaje listo (hecho en ian-5)

## Usa del contrato

`PublicEvent`: `title`, `date`, `time`, `end_time`, `timezone`, `place_name`, `address`, `description`, `bring_items`, `design`.

## Decisiones

- **El archivo de calendario lo arma la página** (`/e/{slug}/calendario`), no la API. Ricardo ya no tiene que hacer `GET /api/events/{slug}/ics`.
- El mapa de Google sin llave no es oficial (ver PLAN.md). Por eso el botón va siempre y el mapa es un extra.
- La foto del enlace es fija por ambiente. El nombre y la fecha van en el texto, que WhatsApp enseña junto a la foto.

## Dibujo

[Mapa, calendario y WhatsApp](https://claude.ai/artifact/8JQySMcnvmveWHRuopkecU) (privado). El mapa vive dentro del botón "Cómo llegar".

## Falta ver en un celular real

Guardar en el calendario (el emulador no tiene cuenta de Google), el archivo en un iPhone y la foto del enlace en WhatsApp, que necesita la página publicada.

**Límite conocido:** con una dirección vaga, Google puede enseñar otro lugar. La dirección escrita siempre se ve arriba.

## No incluye

Recordatorios automáticos, mandar mensajes sin abrir WhatsApp, rutas dentro de la app.

## Dudas

Ninguna.

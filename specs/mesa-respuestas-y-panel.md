# Dibujos que faltan: respuestas del invitado y panel

**Estado:** Dibujos aprobados por Ian
**Responsable:** Ian

Plan de diseño. Sirve para programar ian-4, ian-5 e ian-7.

## La idea

La mesa también es el panel. Cada respuesta cambia algo que se ve en la mesa, y la lista lo repite con palabras.

| La persona | En la mesa del organizador | En la lista |
|---|---|---|
| Confirmó en la página | Sentada, plato servido | "Confirmó" |
| Lo dijo en el chat | Sentada, plato vacío, "sin confirmar" | En el recordatorio ([ian-5](ian-5-panel.md)) |
| Contestó "Tal vez" | Silla vacía, separada | "Tal vez" |
| Contestó "No puedo" | No aparece | "No puede" |

## Qué se dibuja

1. **Panel.** Mesa arriba con "Van 8 personas", lista abajo y, fijo al pie, "¿Qué quieres cambiar?". Al final, lo último que hicieron los agentes y "Ver todo".
2. **Panel después de un cambio.** "6:00 p.m." grande y "5:00 p.m." tachado. Debajo, el aviso listo y el botón "Avisar por WhatsApp".
3. **Panel sin invitados.** Mesa vacía y el botón "Compartir por WhatsApp".
4. **Invitado: "Tal vez".** Su silla separada, "Anotado: tal vez" y "Cambiar mi respuesta". No se le dice que su lugar está apartado.
5. **Invitado: "No puedo".** "Gracias por avisar" y "Cambiar mi respuesta".
6. **Invitado: ya no hay lugar, o ya no se puede confirmar.**
7. **Imagen del enlace en WhatsApp.** La mesa y la silla "Tu lugar", sin más texto.

**Cambió con [mesa-3d.md](mesa-3d.md):** el formulario se abre al tocar "Apartar mi lugar", "Tal vez" o "No puedo", y el botón dice lo que se va a enviar. Antes era así: en la página del evento todo sigue a la vista, como está dibujada. Dos ajustes: el botón dice "Enviar respuesta", porque sirve para las tres opciones, y "¿Cuántos van?" se quita si la persona toca "Tal vez" o "No puedo".

## Listo cuando

- [x] Están las 7 en el lienzo, a 375 px, con los datos de `lib/datos-falsos.ts`
- [x] Sin leer la lista, se distingue quién confirmó y quién falta
- [x] Cada estado se entiende también con palabras, no solo con el dibujo
- [x] Hay un solo botón principal en cada pantalla
- [x] Pasan las reglas de [diseno.md](diseno.md)

## Usa del contrato

`Guest.status`, `Guest.source`, `party_size`, `ChatResponse`, `AgentLog`, `full` y `rsvp_open`. No cambia nada.

## Referencias

- **SevenRooms** (restaurantes): el plano de mesas es la pantalla de trabajo.
- **Google Calendar:** el dato nuevo junto al viejo tachado.
- **Apple Invites:** primero la gente dibujada, luego la lista.

## No incluye

Deshacer un cambio, acomodar lugares a mano ni historial del chat.

## Dudas

El estilo ya no elige entre Cartel y Mesa, sino el ambiente de la mesa. La tabla está en [mesa-3d.md](mesa-3d.md), y le sirve al agente Diseñador de Ricardo.

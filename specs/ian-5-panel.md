# ian-5: Panel del organizador

**Estado:** Aprobada
**Responsable:** Ian

## Qué hace

El organizador abre su enlace secreto `/panel/{token}`. Ve la mesa con quién va, quién confirmó y quién falta, lo último que hicieron los agentes, y al pie escribe lo que quiere cambiar: "cámbialo a las 6". El Anfitrión le muestra qué cambió y le deja listo el aviso para el grupo.

**Lo memorable:** cuando alguien confirma, le sirven. Llega su plato, "sin confirmar" se vuelve palomita y la mesa brinca una vez.

## Pantallas

1. **Panel.** La mesa con el ambiente de la fiesta, "Van 8 personas", "Compartir por WhatsApp", el recordatorio, lo último que hicieron los agentes y, fija al pie, una barra de un renglón: "¿Qué quieres cambiar?".
2. **Alguien confirma.** El momento de arriba y una línea: "Karla confirmó con 2 más". Si pasó con el panel cerrado, al abrir se sirven todos juntos: "Mientras no estabas: Karla y Diana". Si está escribiendo, espera.
3. **Escribiendo.** La barra crece y la mesa se encoge a una franja con el título y la hora, para ver lo que va a cambiar.
4. **Después de un cambio.** Franja de la mesa, lo que pidió, "6:00 p.m." enorme con "5:00 p.m." tachado, el aviso y "Avisar por WhatsApp".
5. **Sin invitados.** Mesa vacía y "Compartir por WhatsApp".

| La persona | En la mesa | Abajo |
|---|---|---|
| Lo dijo en el chat | Sentada, plato vacío, ficha amarilla "sin confirmar" | Su cara, sobre el recordatorio |
| Confirmó en la página | Sentada, plato servido, ficha con palomita | "Ya confirmaron" |
| Contestó "Tal vez" | Una silla vacía al frente: "Sofi: tal vez" | El recordatorio le pregunta, y "Sofi dijo que tal vez" |
| Contestó "No puedo" | No aparece | "Luis no puede ir" |

**El recordatorio** (lo eligió Ian el 10 de diciembre en lugar de la lista por grupos, que no se entendía): "Recuérdales que confirmen", las caras de quienes faltan y el mensaje ya escrito. "Mandar este recordatorio" abre WhatsApp y el organizador elige a qué chat mandarlo. No se manda solo ni guardamos teléfonos. Si no falta nadie, no aparece.

## Listo cuando

- [x] Se ve como el dibujo aprobado en los tres ambientes, y sin invitados
- [x] En la mesa y abajo se distingue a los cuatro tipos de persona, sin emojis ni claves que aprenderse
- [x] El recordatorio solo nombra a quien falta, y lleva el evento y el enlace público
- [x] El número grande es `attending` de `countGuests`, y los demás se dicen con nombres
- [x] El panel se actualiza solo cuando alguien confirma, nadie cambia de silla y no se borra lo que el organizador escribe
- [x] "Ver todo" muestra la bitácora completa, con lo que el Verificador regresó
- [x] Al pedir un cambio se ve que el Anfitrión trabaja; luego sale lo nuevo junto a lo anterior y el aviso
- [x] "Avisar por WhatsApp" abre WhatsApp con el aviso y el enlace; "Compartir por WhatsApp", con la invitación
- [x] Si el cambio falla, lo dice y no borra lo escrito
- [x] Un enlace de panel que no existe lo dice, sin mostrar datos
- [x] A 375 px como el dibujo, a 320 px sin desbordarse, con teclado y con "reducir movimiento"

## Seguridad del enlace

Sirve para la demo, como un documento compartido por enlace: quien lo tiene, entra. El resto está en [seguridad.md](seguridad.md).

- [x] El celular guarda la llave al publicar, antes de abrir la página del evento, y también cuando el panel carga bien. La página del evento muestra "Ir a mi panel" **solo** en ese celular
- [x] "Compartir por WhatsApp" y los avisos usan siempre `/e/{slug}`, nunca la dirección de la pantalla
- [x] "Copiar el enlace de mi panel" va pequeño y al final: "Guárdalo solo para ti. Quien lo tenga puede cambiar tu evento". Si no deja copiar, muestra el enlace
- [x] El panel tiene título fijo, sin datos del evento, y no sale en buscadores

## Usa del contrato

`PanelResponse`, `ChatRequest`, `ChatResponse`, `AgentLog`, `countGuests`, `ApiError`. Las llamadas van en `components/panel/api.ts`, falsas hasta que existan las rutas. No cambia el contrato.

## Referencias

- **PlateUp!** (juego): quien ya tiene comida se distingue por su plato.
- **Wendus** (bodas): las respuestas nuevas van juntas y separadas de quienes faltan.
- **Google Calendar:** lo nuevo junto a lo viejo tachado.
- **Apple Maps:** la escena llena la pantalla y al pie queda una barra baja.

Los dibujos 8, 9 y 10 del [lienzo](https://claude.ai/artifact/CwnQf36HPbWTR5rdcE2pH2) son de la mesa plana: sirven para los textos y el orden, no para cómo se ve.

## No incluye

Deshacer un cambio, editar campos a mano, quitar invitados, historial del chat ni calendario (ian-7).

## Dudas

Ninguna.

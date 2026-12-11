# ian-5: Panel del organizador

**Estado:** Aprobada, en pausa mientras se mejora el diseño
**Responsable:** Ian

## Qué hace

El organizador abre su enlace secreto `/panel/{token}`. Ve la mesa con quién va, quién confirmó y quién falta, lo último que hicieron los agentes, y al pie escribe lo que quiere cambiar: "cámbialo a las 6". El Anfitrión le muestra qué cambió y le deja listo el aviso para el grupo.

Dibujos en el [lienzo](https://claude.ai/artifact/CwnQf36HPbWTR5rdcE2pH2): 8 Panel, 9 Después de un cambio y 10 Sin invitados.

## Listo cuando

- [ ] El panel se ve como el dibujo 8 con los datos falsos, y sin invitados como el 10
- [ ] En la mesa y en la lista se distingue quién confirmó, quién lo dijo en el chat, quién duda y quién no puede
- [ ] Los números son los de `countGuests`
- [ ] "Ver todo" muestra la bitácora completa, con lo que el Verificador regresó
- [ ] Al escribir un cambio se ve que el Anfitrión trabaja; luego sale lo nuevo junto a lo anterior y el aviso, como el dibujo 9
- [ ] "Avisar por WhatsApp" abre WhatsApp con el aviso y el enlace; "Compartir invitación", con la invitación
- [ ] Si el cambio falla, lo dice y no borra lo escrito
- [ ] El panel se actualiza solo cuando alguien confirma, sin borrar lo que el organizador escribe
- [ ] Después de publicar, la página del evento muestra "Ir a mi panel" **solo** en el celular del organizador
- [ ] Un enlace de panel que no existe lo dice, sin mostrar datos
- [ ] A 375 px como el dibujo, sin desbordarse a 320 px y con teclado

## Usa del contrato

`PanelResponse`, `ChatRequest`, `ChatResponse`, `AgentLog`, `countGuests`, `ApiError`. Las llamadas van en `components/panel/api.ts`, falsas hasta que existan las rutas (ricardo-4 y ricardo-7). No cambia el contrato.

## Seguridad del enlace

Ian pidió probarlo antes de programar. Dos atacantes, un desarrollador y un juez lo revisaron en una copia. **Sirve para la demo**, como un documento compartido por enlace: quien lo tiene, entra. Cuentas o cookies no valen la pena antes del sábado. Lo que sigue va en [seguridad.md](seguridad.md).

- [ ] El celular guarda la llave al publicar, antes de abrir la página del evento, y también cuando el panel carga bien
- [ ] "Compartir invitación" y los avisos usan siempre `/e/{slug}`, nunca la dirección de la pantalla
- [ ] "Copiar el enlace de mi panel" va pequeño y al final: "Guárdalo solo para ti. Quien lo tenga puede cambiar tu evento". Si no deja copiar, muestra el enlace
- [ ] El panel tiene título fijo, sin datos del evento, y no sale en buscadores

## No incluye

Deshacer un cambio, editar campos a mano, quitar invitados, historial del chat ni calendario (ian-7).

## Dudas

Ninguna.

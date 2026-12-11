# ian-2: Subir la captura

**Estado:** Terminada
**Responsable:** Ian

## Qué hace

Quien organiza entra a la página, sube la captura del chat (o escribe el plan) y ve cómo trabajan los agentes mientras la gente se sienta a la mesa. No llena ningún formulario ni crea cuenta.

Dibujos en el [lienzo](https://claude.ai/artifact/CwnQf36HPbWTR5rdcE2pH2): 1 Subir, 2 Leyendo y 6 Error.

## Listo cuando

- [x] `/` se ve como el dibujo a 375 px y no se desborda a 320 px
- [x] "Subir captura" abre las fotos del celular; solo acepta imágenes
- [x] La imagen se reduce en el celular a 1600 px como máximo y queda en menos de 4 MB
- [x] "Escribirlo" abre un cuadro de texto en la misma pantalla; vacío no se puede enviar y lo dice
- [x] Al enviar se ve "Leyendo", con los pasos de la bitácora apareciendo uno por uno
- [x] Cada agente sale con su última frase: plato con palomita si terminó, con puntos si sigue
- [x] La mesa empieza vacía y la gente se sienta solo cuando ya se sabe quién va
- [x] Al terminar avisa que hay 2 preguntas; contestarlas es de ian-3
- [x] Si algo falla, sale la pantalla de error con el mensaje de la API, y lo escrito no se pierde
- [x] "Cancelar" regresa al inicio
- [x] Se puede usar con teclado, y sin animación si el celular pide menos movimiento

## Usa del contrato

`INTAKE_FIELDS`, `MAX_UPLOAD_BYTES`, `IntakeResponse`, `AgentLog`, `ApiError`. Datos: `intakeFalso` y `bitacoraFalsa`.

Las llamadas a la API quedan en un solo archivo, `components/crear/api.ts`. Hoy responde con datos falsos; cuando Ricardo termine su tarea 4, solo se cambia ese archivo.

## No incluye

Contestar preguntas y publicar (ian-3) ni nota de voz.

## Dudas

Ninguna. "Grabar voz" queda oculto hasta que la voz funcione (decidido por Ian).

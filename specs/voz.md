# ian-10 y ricardo-10: Contar el plan con la voz

**Estado:** Terminada (unida a main el viernes 11 dic). Falta probarla en un celular de verdad.
**Responsable:** Ian (pantalla) y Ricardo (servidor). Cada quien avanza sin esperar al otro.

## Qué hace

En la pantalla de inicio, quien organiza toca "Grabar voz" y dice el plan: "Carne asada el sábado a las 6 en mi casa, Calle Roble 45". Si su celular sabe dictar, ve sus palabras aparecer en el cuadro de texto, las corrige si quiere y las envía como texto. Si su celular no sabe dictar, se graba la nota y el servidor la convierte en texto. En los dos casos el Extractor recibe texto y todo sigue igual que hoy.

## Listo cuando

**Ian** (`components/crear`):
- [x] En `/` aparece "Grabar voz" junto a "Subir captura" y "Escribirlo", a 375 px y sin desbordarse a 320 px
- [ ] Con dictado del navegador (Chrome en Android, Safari en iPhone): las palabras salen en vivo en el cuadro de "Escribirlo", en español de México, y se envían como `text`
- [x] Sin dictado: graba con el micrófono hasta 60 segundos, con contador y botón "Listo", y envía el archivo como `audio`
- [x] Mientras escucha se nota con claridad (punto rojo que late, o quieto si el celular pide menos movimiento)
- [x] Si niega el permiso del micrófono o no se oye nada: "No te pude escuchar. ¿Lo escribes?" con el botón "Escribirlo", que abre el cuadro con lo que ya se haya dictado (así quedó en la mini demo aprobada)
- [x] Si el navegador no tiene micrófono, el botón no aparece
- [x] Con los datos falsos funciona la grabación de punta a punta antes de que exista la parte de Ricardo

> Comprobado el 11 dic en el navegador de Claude, a 375 y 320 px, con micrófono y dictado simulados (ese navegador bloquea el micrófono de verdad). El dictado salió en vivo y se envió como texto; la grabación se envió como audio; sin permiso, sin micrófono o si la grabación se corta sola, sale "No te pude escuchar". **Falta probarlo en un celular de verdad** (Chrome en Android y Safari en iPhone): por eso el segundo punto sigue sin marcar. El corte a los 60 segundos tampoco se probó.

**Ricardo** (`app/api/panel/[token]/intake` y `lib`):
- [ ] La ruta acepta el campo `audio` (webm, mp4, m4a, mp3, ogg o wav; máximo 4 MB). Si pesa más: error `archivo_muy_grande`
- [ ] Convierte el audio en texto y se lo pasa a `extraerEvento` como si fuera `text`
- [ ] La bitácora dice primero "Escuchando tu nota de voz…" (Extractor, `inicio`)
- [ ] Si no entiende nada: error `datos_invalidos` con "No te pude escuchar bien. ¿Lo escribes?"
- [ ] La llave de Gemini (`GEMINI_API_KEY`) va solo en `.env.local` y en Vercel, nunca en el repo
- [ ] Prueba con una nota de voz de la carne asada: acierta fecha, hora y lugar como con el texto

## Usa del contrato

`INTAKE_FIELDS.audio`, `MAX_UPLOAD_BYTES`, `IntakeResponse`, `AgentLog` y `ApiError`. **No cambia `lib/schema.ts`**: el campo `audio` ya existe.

## No incluye

Notas de voz dentro del chat del panel, guardar el audio, ni varios idiomas.

## Dudas

1. ~~Servicio para convertir la voz en texto~~ **Decidido: Gemini.** Claude no escucha audio, pero Gemini sí y entiende webm, ogg, m4a y mp3, que son los formatos que graban los celulares. Ricardo le manda el audio a Gemini (`gemini-3.8-flash`) solo para pasarlo a texto, y ese texto sigue al Extractor de Claude como hoy. Llave gratis de Google AI Studio en `GEMINI_API_KEY` (tiene límite diario, sobra para la demo).
2. **Dibujo.** Es un botón más en el dibujo "1 Subir" del lienzo; antes de programar, Ian ve una mini demo del botón y de la pantalla "Escuchando".
3. **Hora.** A las 5 p.m. del viernes ya no hay funciones nuevas. Si no entra antes, se queda para después de la entrega.

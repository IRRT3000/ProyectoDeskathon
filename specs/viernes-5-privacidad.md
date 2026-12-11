# viernes-5-privacidad: aviso de cómo cuidamos los datos

**Estado:** Aprobada por Ian (mini demo incluida) el viernes 11 a las 4:50 p.m.
**Responsable:** Ian (pantallas y README). Ricardo, solo lo que dice «Para Ricardo».
**Origen:** la revisión legal de otra sesión. No es asesoría legal.

## Qué hace

Quien va a subir la captura de su grupo sabe antes, en una línea, que la captura no se guarda y que una IA de terceros lee los nombres. Si quiere más detalle, toca un enlace y lee el aviso completo en una hoja que sube desde abajo.

## Alcance mínimo (hoy, antes de la entrega)

1. **Nota en el inicio**, en `components/crear/crear.tsx`, donde hoy dice «No necesitas cuenta.»:
   - Variante corta: «No necesitas cuenta. La captura no se guarda. Solo guardamos el plan y los nombres para armar tu lista.»
   - Variante larga: «No necesitas cuenta. La captura no se guarda. La IA (Claude, y a veces Gemini) lee los nombres para armar tu lista. **Cómo cuidamos tus datos**».
   - Ian elige una.
   - La nota también sale en la pantalla «Escribe el plan», abajo del cuadro, porque ahí también se pegan nombres.
   - Hoy la nota se esconde cuando sale «Ir al panel de…». El aviso se queda visible siempre.
2. **Hoja «Cómo cuidamos tus datos»** (solo en la variante larga). Usa la hoja inferior que ya existe en la app, con el botón «Entendido». El texto, en párrafos cortos:
   - **Tu captura:** la leemos una vez y la descartamos; no se guarda.
   - **Lo que guardamos:** los datos del evento y, de cada invitado, su nombre, su respuesta y cuántos van. No guardamos teléfonos.
   - **Quién más lo ve:**
     - Claude (Anthropic) y, si falla, Gemini (Google).
     - Quien tenga tu enlace de panel ve la lista.
     - La invitación pública no muestra nombres, salvo en «Quién lleva qué».
   - **Tú decides:** sube chats de gente que no tenga problema con eso. Para borrar un evento, pídeselo a quien lo organizó.
   - **Es un proyecto de hackathon:** úsalo con datos de ejemplo.
3. **README:** la sección «Privacidad» dice lo mismo que la hoja.

## Opcional (solo si sobra tiempo)

- Nada: sin correo no hay botón de borrar.

## Para Ricardo (no lo toca la sesión de Ian)

- **a)** Confirmar que la llave de Claude en Vercel es una llave de la consola de API (console.anthropic.com) y no de una cuenta personal.
- **b)** Gemini de respaldo:
  - En el servicio gratis de Google, el contenido puede usarse para mejorar sus productos y lo pueden revisar personas.
  - Hay dos salidas: activar la facturación en esa cuenta de Google, o dejar a Gemini solo para texto y no para capturas.
  - **Mientras no se resuelva, el aviso debe decir «úsalo con datos de ejemplo»**, como ya lo dice el texto de arriba.
- **c)** Dejar escrito cómo borrar un evento a mano en Supabase: borrar en `events` por su `slug` y que caigan sus `guests` y su `agent_log`.

## Listo cuando

- [ ] La nota se ve completa en el inicio y en «Escribe el plan», a 375 y 320 px, sin empujar los botones fuera de la pantalla.
- [ ] En la variante larga, el enlace abre la hoja, se lee completa, «Entendido» la cierra y el foco regresa al enlace.
- [ ] El texto no promete nada que no sea cierto hoy: si Ricardo no resolvió el punto b), dice «úsalo con datos de ejemplo».
- [ ] No se publica ningún correo (decisión de Ian).
- [ ] El README dice lo mismo que la hoja.
- [ ] `npm test`, `npm run lint` y `npm run build` sin errores. Revisado en el Android.

## No incluye

- Borrar eventos solos cuando caducan, una política de privacidad legal completa y consentimiento de cada invitado.
- Cambios en `lib`, `app/api` o `supabase`.

## Decisiones de Ian

- Variante larga, con la hoja «Cómo cuidamos tus datos».
- Sin correo: para borrar un evento dice «pídeselo a quien lo organizó».
- Entra hoy aunque pasen las 5:00 p.m.
- Antes de programar, mini demo: https://claude.ai/artifact/RopV5DXtqj9Zf4dqhYyrPC (privada).

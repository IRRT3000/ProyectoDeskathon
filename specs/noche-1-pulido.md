# noche-1: Pulido después de la primera prueba

**Estado:** Aprobada por el revisor de la noche (ver [noche.md](noche.md))
**Responsable:** Ian

## Qué hace

Tres usuarios simulados probaron toda la app en un Android: Lupita (tía organizadora, 7 de 10), Memo (invitado con prisa, 6.5) y una jueza (7.5). A los tres les gustó la mesa, la silla vacía y cómo se siente viva. Esto arregla lo que los detuvo.

## Cambios

### 1. Las preguntas se ven completas y la barra de "Publicar evento" no tapa nada

**Problema.** Comprobado. En una ventana de 375 x 690, como la de Chrome en un celular, los botones de la hora quedan escondidos por completo detrás de la barra fija. A 812 px de alto se ven cortados a la mitad. Parece que solo hay una pregunta. Además, el aviso "Falta contestar la hora" sale debajo del botón, lejos de la pregunta.

1) En esta pantalla, "Publicar evento" va al final de las preguntas y deja de estar pegado abajo. Solo aquí: en la invitación y en el formulario del invitado se queda fijo. 2) Quitar los dos renglones de "Extractor" y "Verificador". Repiten lo que ya dicen el resumen y las preguntas, y ponen "6 personas" junto a "Ya van 7". 3) En su lugar, un solo renglón antes de las preguntas: "El Verificador solo necesita 2 datos:" (o "1 dato"). El número sale de cuántas preguntas hay. Así el agente sigue a la vista para el video. 4) Si falta contestar algo, decirlo junto a esa pregunta. Se conserva el aviso para lectores de pantalla y el foco en la primera que falta.

**Dónde:** components/crear/preguntas.tsx y components/crear/crear.module.css. Actualizar specs/ian-3-preguntas.md.

### 2. "Elegir otra hora" abre el reloj, con su letrero

**Problema.** Comprobado. Al tocar "Elegir otra hora" aparece un cuadro vacío, sin letrero y detrás de la barra. La spec ian-3 dice que debe abrir el reloj, pero el código solo muestra el campo.

Al tocarlo, mostrar el campo con un letrero visible ("¿A qué hora empieza?"), llevarlo a la vista, ponerle el foco y abrir el reloj del celular con ese mismo toque. Si el navegador no deja abrirlo, el campo queda listo para tocarse. Lo mismo para "Elegir otra fecha" ("¿Qué día es?"). Con el teclado, moverse entre opciones no debe abrir el reloj sin querer.

**Dónde:** components/crear/preguntas.tsx (componente Pregunta) y components/crear/crear.module.css

### 3. Cuando alguien confirma, también cambia la cuenta

**Problema.** En el momento más importante del video (Karla confirma y el panel se mueve), "Van 8 personas" no cambia, porque Karla ya contaba desde el chat. La cuenta de confirmados se esconde 6 segundos detrás de "Karla confirmó con 2 más". Después sí vuelve, como "6 ya confirmaron y 2 sin confirmar": la jueza dijo que nunca regresa y eso es falso. Pero el dato falta justo cuando todos miran.

Que la noticia traiga la cuenta nueva: "Karla confirmó con 2 más. Ya son 6 de 8." Usa los mismos totales que ya calcula el panel y se queda igual de tiempo. El titular "Van 8 personas" no cambia. Aplica también a "Mientras no estabas..." y a cuando confirman varios.

**Dónde:** components/panel/textos.ts (noticia), components/panel/textos.test.ts y components/panel/panel.tsx

### 4. El recordatorio enseña el enlace de verdad

**Problema.** Comprobado. El globo verde dice "(aquí va el enlace de tu invitación)". El mensaje que se abre en WhatsApp sí lleva el enlace, pero en pantalla parece a medio hacer. El aviso de cambio de hora, en el mismo panel, sí enseña el enlace.

Poner en el globo el enlace público, con el mismo estilo que en "Así le llega al grupo". Siempre /e/{slug}, nunca la dirección del panel. Solo se lee, no se toca.

**Dónde:** components/panel/quienes.tsx y components/panel/quienes.module.css

### 5. El botón Atrás del celular no te saca a media creación

**Problema.** Comprobado en el código y con la foto de Lupita. Escribir, leer, contestar y publicar son la misma dirección, sin historial. Atrás cierra la app a media lectura y se pierde todo. En un demo en vivo, un toque por error obliga a empezar de cero.

Al salir del inicio, agregar una sola entrada al historial, como permite esta versión de Next (leer su guía en node_modules antes). Desde escribir, leyendo o error, Atrás hace lo mismo que "Regresar" o "Cancelar". Desde las preguntas vuelve al inicio, y con Adelante regresan las preguntas con lo ya contestado. Mientras publica, Atrás no interrumpe. Al abrir la invitación recién publicada, Atrás lleva al inicio y no a preguntas viejas.

**Dónde:** components/crear/crear.tsx

### 6. Función nueva (la única): volver a mi panel desde el inicio

**Problema.** Comprobado: después de publicar, al volver al inicio no hay rastro del evento. Si se cierra la pestaña y no se copió el enlace, el panel se da por perdido, aunque el celular sí guarda la llave. También sirve de red de seguridad en el demo.

Si este celular ya publicó un evento, cambiar el renglón "No necesitas cuenta." por un enlace discreto al último panel: "Ir al panel de Carne asada de fin de año". Al publicar se guardan nombre y slug junto a la llave que ya existe, y se actualizan cuando el panel carga bien. Solo el último evento: sin lista, sin cuentas y sin borradores.

**Dónde:** components/panel/llave.ts, components/crear/crear.tsx, components/crear/crear.module.css y components/panel/panel.tsx

### 7. "No encontramos este evento" con la mesa de la app

**Problema.** Comprobado. Un enlace mal copiado muestra una pantalla blanca, con otra letra, sin marca y sin salida. La página general de "No encontramos esta página" ya tiene la mesa. Un juez puede caer aquí con un enlace incompleto.

Usar lo mismo que ya existe en app/not-found.tsx: mesa de día sin gente, hoja y letra de la app. Se conservan el título y el texto de hoy, y se agrega el botón "Crear un evento".

**Dónde:** app/e/[slug]/not-found.tsx

### 8. Los datos de ejemplo cuentan una sola historia

**Problema.** Comprobado: varias "fallas" salen de los ejemplos, no de la app. La boda y el cumpleaños usan el texto de la carne asada. Quien aparta lugar como "Dani" no sale en el panel. La invitación pasa de 7 a 8 porque el ejemplo agrega a Diana. Importa porque los ejemplos son el plan B del demo.

1) Dar a prueba-boda y prueba-cumple su propio título, descripción y cosas que llevar. 2) En modo ejemplo, que el panel falso incluya la respuesta guardada en ese celular, sin duplicar a quien ya estaba en el chat. 3) Que la cuenta coincida entre invitación y panel: 8 antes de apartar lugar, 9 después en los dos lados. Diana se queda: es alguien que llegó después del chat. No tocar lib/datos-falsos.ts, que es de Ricardo.

**Dónde:** app/e/[slug]/datos.ts, components/evento/falsos.ts y components/panel/falsos.ts

### 9. Un ejemplo dentro del cuadro de "Escribe el plan"

**Problema.** El cuadro sale vacío. La ayuda pide cuatro cosas, pero no enseña cómo se ve un plan. Si alguien no escribe quién va, la mesa sale vacía y se pierde lo mejor de la app.

Poner un ejemplo de fondo, en gris, que desaparece al escribir: "Carne asada el sábado 19 a las 5 en el parque. Van Beto, y Mariana con su novio." Se conservan el título y la ayuda. No se agrega la mesa a esta pantalla.

**Dónde:** components/crear/crear.tsx

### 10. Al publicar, lo primero es compartir

**Problema.** Lupita y Memo terminaron de publicar y llegaron a una invitación para invitados: el único paso para quien organiza era una ficha chica sobre la foto.

En el celular de quien organiza, la página recién publicada dice que ya está lista y su botón principal es "Compartir por WhatsApp". "Ir a mi panel" queda a la vista. Apartar lugar sigue ahí, en segundo plano. Los invitados no ven ningún cambio.

**Dónde:** components/evento/pagina-mesa.tsx

### 11. La parrilla solo sale en una carne asada

**Problema.** Al probar otros planes con datos reales, "Ir al cine" salió con un asador en la mesa.

El asador aparece solo si el nombre o el emoji hablan de asada o parrillada. Los demás eventos de día llevan tacos, guacamole y agua de jamaica sobre la misma mesa, también en la foto del enlace. Mini demo: [mesa de día sin asador](https://claude.ai/artifact/19g29sth7HNRWYSH61f7xn) (privado).

**Dónde:** `arte/mesa-3d`, `components/mesa/acomodo.ts` y las pantallas que enseñan la mesa.

## Dibujo

[Pulido de la vuelta 1](https://claude.ai/artifact/RFQDxHcWwRD1S6wKVAVFhz) (privado). Dos ajustes que salieron al dibujar:

- La mesa del inicio baja 24 px para todos. Antes, "No necesitas cuenta." salía cortado en un celular normal.
- El botón se llama "Compartir por WhatsApp" en el panel y en la invitación: la misma acción, el mismo nombre.

## Listo cuando

- [x] **1.** A 375 x 690 y a 320 px, con la captura de ejemplo, ningún botón ni campo queda tapado. Se ve que hay dos preguntas o se llega a la segunda deslizando un poco. Con una, dos o tres preguntas el renglón dice el número correcto, y sin preguntas no sale. Publicar con algo vacío marca la pregunta y lo dice ahí mismo. El error de la API al publicar se sigue viendo. También funciona con tres opciones de hora, como las manda Ricardo: "Sí, 5:00 p.m.", "No, 5:00 a.m." y "Elegir otra hora".
- [x] **2.** En Android, un toque en "Elegir otra hora" abre el reloj. Al cancelarlo se ve el campo con su letrero, sin nada encima. Si el navegador no puede abrir el reloj, no sale ningún error.
- [x] **3.** En /panel/token-falso-solo-para-probar, a los 12 segundos se leen juntos quién confirmó y "6 de 8". El botón de compartir no brinca a 375 ni a 320 px. Un nombre largo no corta la cuenta. Si ya confirmaron todos, lo dice bien. Hay pruebas para uno, varios, ausente y todos.
- [x] **4.** Lo que se ve en el globo es lo mismo que llega a WhatsApp. Un enlace largo no se sale a 320 px en los tres ambientes. Ya no existe el texto entre paréntesis.
- [x] **5.** Probado en Android con el gesto y el botón en cada paso: nunca sale de la app desde un paso intermedio, no pide dos veces Atrás para lo mismo y cancelar detiene las consultas. Desde el inicio, Atrás sí sale. El texto escrito sigue ahí al volver a "Escribirlo". Los botones "Regresar" y "Cancelar" funcionan igual que hoy.
- [x] **6.** Tras publicar, cerrar y abrir /, un toque lleva al panel. Quien no ha creado nada ve el inicio igual que hoy. "Subir captura" y "Escribirlo" siguen completos en la pantalla a 375 px. Un nombre largo se corta bien. El enlace no se precarga, igual que "Ir a mi panel".
- [x] **7.** /e/no-existe se ve como la página general de no encontrado, a 375 y 320 px, con botón al inicio. Sigue respondiendo 404.
- [x] **8.** En /e/prueba-boda y /e/prueba-cumple nada habla de carbón ni de asador. En modo ejemplo, apartar lugar como "Dani" y abrir el panel muestra a Dani confirmado y "Van 9 personas". Con datos reales no cambia nada. Los otros casos de prueba siguen igual.
- [x] **9.** El ejemplo se lee completo a 320 px, con contraste suficiente, y no se confunde con texto ya escrito. Enviar sin escribir sigue diciendo "Falta escribir el plan".
- [x] **10.** Después de publicar, un toque abre WhatsApp con la invitación. Sin la llave guardada, la página es igual que antes. La llave nunca va en el mensaje

- [x] **11.** Carne asada, boda, cumpleaños y posada se ven igual que antes. `/e/prueba-tacos` sale sin asador ni humo, con su foto para WhatsApp

## Fallas que encontró la revisión, ya corregidas

- [x] Atrás justo al abrir la página recién publicada dejaba la app atorada
- [x] Si la página se recargaba al publicar, se perdía la entrada al panel
- [x] Al volver del panel con Atrás, la invitación enseñaba datos viejos
- [x] El aviso de error del formulario quedaba detrás del botón
- [x] Con el evento lleno, quien organiza veía cosas distintas según si ya había contestado
- [x] Una diagonal invertida en el nombre rompía el archivo de calendario
- [x] En 320 px se cortaban el letrero "Tu lugar" y los mensajes del inicio
- [x] Faltaban el título de la página no encontrada y el ícono de la pestaña

## No incluye

Lo que el revisor descartó, y por qué:

- **Cambiar los nombres Extractor, Verificador, Diseñador y Anfitrión.** Los tres lo mencionaron, pero la voz del video los usa y los agentes valen 25 puntos. La misma jueza dijo que verlos pasarse el trabajo demuestra que hay agentes. Con el cambio 1 salen menos en la pantalla de preguntas. Queda como decisión para Ian.
- **"Dani" aparece como "Diana" en el panel.** No es una falla: Diana es otra invitada del ejemplo. Lo que faltaba era Dani, y se arregla con el punto 8.
- **La app agrega "Zapopan, Jalisco" al lugar.** Es la dirección fija del evento de ejemplo. La ruta real guarda tal cual lo que escribe el organizador.
- **La cuenta de confirmados nunca vuelve después de que Karla confirma.** Falso: a los 6 segundos sale "6 ya confirmaron y 2 sin confirmar". Lo útil de la queja está en el punto 3.
- **Tras publicar sale "Gracias por avisar, no puedes ir".** Pasa porque el ejemplo siempre publica el mismo evento, que Memo ya había contestado. Con datos reales cada evento tiene su propio enlace.
- **"Apartar mi lugar" abrió "No puedes ir".** No es una falla de los botones: cada uno abre su respuesta. La página se había movido y el toque cayó en "No puedo", que está justo abajo. Además, se corrige con un toque en "Voy".
- **El primer toque en "¿Qué quieres cambiar?" no abrió nada.** No se pudo repetir. Con el panel hasta abajo, el campo se abre y conserva lo escrito. Conviene verlo en la prueba con celular real.
- **Quitar el muñeco "Tú" en cuanto se toca "No puedo".** Todavía no se envía nada. Si se quita antes, parecería que ya quedó avisado. Al enviar sí desaparece.
- **Reloj en inglés y difícil de entender, o un selector de hora propio.** Es el reloj del sistema y el emulador está en inglés. En un celular en español sale en español. Hacer uno propio sería peor y más lento.
- **Aviso de "Listo, ya se mandó" al volver de WhatsApp.** La app no puede saber si el mensaje se mandó. Decirlo sería inventar.
- **Enseñar la foto elegida antes de leerla, con botón para cambiarla.** Agrega un paso al momento más rápido del demo. Ya existen "Cancelar" y "Subir otra captura".
- **Mesa y ambiente en "Escribe el plan".** Es rediseño, y con el teclado abierto la mesa no se vería. Basta con el ejemplo del punto 9.
- **Arreglos para el celular en horizontal.** La app se usa y se graba en vertical. No cambia nada del demo.
- **Calendario, mapa, dirección y compartir desde la invitación.** Ya están en camino con ian-7.
- **Ver los nombres de los invitados en la invitación.** Decisión tomada: la página pública solo dice cuántos van. Los nombres los ve quien organiza.
- **Recordatorios automáticos, quién lleva qué, votar fechas, comentarios, dictar por voz, cuenta regresiva y recordarle a una sola persona.** Son funciones nuevas. Varias necesitan backend o están fuera del plan, y esta noche solo cabe una.
- **Cambiar el orden de "Lo último que hicimos" o el titular por "4 de 8 ya confirmaron".** El orden sigue la historia: el Verificador regresa, el Diseñador corrige y todo coincide. El titular con el total de personas está decidido en ian-5. El punto 3 da el movimiento que faltaba.
- **Aviso de Chrome encima de los botones e inicio de sesión en Maps.** Son del emulador, no de la app.

## Dudas para Ian

- ¿Se quedan los nombres Extractor, Verificador, Diseñador y Anfitrión? A los tres usuarios les sonaron raros. Recomiendo dejarlos: el video los explica y los agentes valen 25 puntos.
- Al publicar se abre la invitación, como decidiste. A Lupita le costó ver "Ir a mi panel" y Memo esperaba una pantalla para quien organiza. Cuando esté el botón de compartir de ian-7, dime si con eso basta o si prefieres abrir el panel al publicar. Recomiendo dejarlo como está.
- La función nueva de esta noche es un enlace en el inicio para volver al panel de tu último evento. Solo aparece en el celular que lo creó. Si no te gusta, se quita sin afectar lo demás.
- Prueba en un celular real y en español: el reloj de "Elegir otra hora", el botón Atrás y la barra "¿Qué quieres cambiar?". A la jueza el primer toque en esa barra no le funcionó y aquí no se pudo repetir.

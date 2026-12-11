# EVENTO.AI: plan de acción Deskathon

**Equipo:** Ian y Ricardo

**Entrega: sábado 12 dic, 12:00 p.m. (hora de Guadalajara).** Meta interna: todo subido a las 10:30 a.m.
Plan escrito el jueves 10 a las 5 p.m.: quedan **43 horas, no 48**, y unas **21 por persona** son de trabajo real (sin sueño ni comidas).

## 0. Hoy antes de las 6:00 p.m.

- [ ] Equipo registrado con los dos integrantes en deskathon.deska.dev (`/registro`, luego `/mi-equipo`). El sitio da dos horas de cierre (1 p.m. y 6 p.m.); si no los deja entrar, escriban ya en el Discord, `#deskathon-dudas`.
- [x] Repo **público**: https://github.com/IRRT3000/ProyectoDeskathon
- [ ] Invitar a Ricardo como colaborador del repo.
- [ ] Nada de código reciclado: las reglas piden que empiece en el hackathon.
- [ ] Preguntar en `#deskathon-preguntas`: "Para los puntos extra, ¿basta con que el panel cargue desde carpeta local, o debe estar publicado en el marketplace?"

## 1. Qué construimos

**Frase:** "Mándale la captura del chat donde tus amigos planean la fiesta. EVENTO.AI te devuelve la página del evento, con la lista de quién ya dijo que va."

**El giro (originalidad):** no pedimos llenar un formulario. El evento ya existe, desordenado, en un chat de WhatsApp. El agente lee la captura y saca los datos del evento **y los invitados con su respuesta**. Después el evento sigue vivo: "cámbialo a las 6" actualiza la página, revisa a quién afecta y deja listo el aviso para WhatsApp.

| Rúbrica | Pts | Cómo lo ganamos | Se ve en el video |
|---|---|---|---|
| Punta a punta | 30 | Captura → página publicada → un invitado confirma desde otro celular → el panel sube | 0:12 a 1:10 |
| Agentes | 25 | 5 agentes, cada uno con una tarea y respuestas con forma fija; el Verificador puede regresarle el trabajo a otro; bitácora en vivo | 0:20 a 0:56, 1:28 |
| Consumidor | 20 | Una sola pantalla de entrada, sin cuenta, español simple, celular primero | todo |
| Originalidad | 15 | Captura de chat → evento con invitados; cambios con impacto | 0:00, 1:10 |
| Video y descripción | 10 | Guion de abajo, grabado el viernes en la noche | - |
| Extra Deska | +7 | Panel que crea y consulta eventos | 1:42 |

**Los otros 3 puntos de Deska no los buscamos.** Según su documentación, un panel que expone acciones a otros agentes no puede tener acceso a red (`agent` y `network` son incompatibles), y el nuestro necesita llamar a nuestra API.

**Fuera del alcance:** cuentas/login, QR, presupuesto, lista de pendientes, envío automático por WhatsApp (solo abrimos WhatsApp con el mensaje listo), pagos.

## 2. Stack

| Pieza | Elección | Por qué |
|---|---|---|
| App completa | Next.js + TypeScript + Tailwind | Un repo, un lenguaje, un deploy. Sin FastAPI: evita un segundo servidor |
| Agentes | AI SDK (`generateText`, `Output.object`, tools) + Zod | Salida validada por esquema. Sin LangChain: más capas que depurar |
| Modelo de los 4 agentes | Claude Sonnet 5.5 (`claude-sonnet-5-5`) con esfuerzo bajo; Haiku 5.5 (`claude-haiku-5-5`) solo para revisar el texto del Diseñador y el resumen de asistencia | Probado el jueves con la captura real: acierta igual que Opus, más rápido y más barato. Si Claude falla, responde Gemini. El nombre del modelo va en un solo archivo para poder cambiarlo en un minuto |
| Audio a texto | Gemini (`gemini-3.8-flash`) | Claude recibe texto e imagen, no audio. Gemini solo transcribe la nota de voz y el texto pasa al Extractor. En el nivel gratuito Google usa ese contenido para mejorar sus productos: solo audios ficticios |
| Datos | Supabase (Postgres), solo desde el servidor | Rápido y con panel para revisar datos. Activar RLS sin políticas: así la llave pública no puede leer nada |
| Deploy | Vercel, conectado a GitHub desde la primera hora | Cada push se publica |
| Mapa | Iframe de Google Maps sin llave + botón "Cómo llegar" | El iframe sin llave no es oficial y puede fallar; el botón sí está documentado y va siempre |
| `.ics` | Texto generado en una ruta propia | Pocas líneas |
| Tiempo real | Consultar cada 3 segundos | Nadie nota la diferencia con websockets |

**Crédito de Claude:**
- Se reclama en claude.ai → Settings → Billing → "API credits", enlazando una organización de la Console. **El enlace no se puede cambiar después:** elegir bien la organización.
- Si el plan Max tiene menos de 7 días, todavía no se puede reclamar. En ese caso los 4 agentes arrancan con Gemini y se cambia después.
- Crear un workspace "evento-ai" con límite de gasto y una llave para cada quien. Auto-reload apagado: al acabarse el crédito las llamadas se detienen y no se cobra nada.
- Costo estimado, sin medir: entre $0.15 y $0.30 por evento completo, o sea más de 300 eventos. Ricardo lo mide con la primera prueba real.
- Si un agente tarda más de 10 segundos, bajar su `effort` a `low`; si sigue lento, probar `claude-sonnet-5-5`.

**Decisión clave:** el Agente Diseñador **no escribe HTML**. Elige una plantilla, colores, emoji y textos, y devuelve JSON. La tipografía viene con cada plantilla. Los componentes los hace Ian. Así la página siempre sale bonita y nunca sale rota.

**Organizador sin login:** al crear el evento recibe un enlace secreto `/panel/{admin_token}`. Los invitados usan `/e/{slug}`.

## 3. Agentes

```
texto / captura / audio
      ↓
 EXTRACTOR ──→ datos + invitados mencionados en el chat
      ↓
 VERIFICADOR ──→ ¿falta o se contradice algo? → pregunta al usuario (máx. 3)
      ↓
 DISEÑADOR ──→ plantilla, colores, textos
      ↓
 VERIFICADOR ──→ ¿los textos coinciden con los datos? ¿se leen los colores?
      │              └─ no → regresa al DISEÑADOR con el motivo (máx. 1 vez)
      ↓
 publicar → /e/{slug}
      ↓
 ANFITRIÓN (después de publicar) ──→ tools: actualizar_evento, cambiar_diseno,
                                     consultar_invitados, cerrar_cupo, redactar_aviso
```

**Decisiones de invitados:** pueden llevar acompañantes (un número); la página muestra solo el total de personas, los nombres los ve el organizador; al llenarse el cupo se cierran las confirmaciones, sin lista de espera.

- **El regreso del Verificador al Diseñador es lo que demuestra coordinación.** Sin eso son tres llamadas en fila.
- Cada agente escribe en `agent_log` al empezar y al terminar. La pantalla la consulta cada segundo mientras trabajan. Son acciones reales, no una animación: los jueces revisan el código.
- El Extractor solo copia cómo se dijo la fecha ("el sábado"); el código calcula cuál es y avisa si ya pasó.
- La fecha y la hora se guardan locales (`date` + `time`), no en UTC. El servidor de Vercel corre en UTC: para saber qué día es "hoy" hay que usar `America/Mexico_City`.
- Nunca inventar fecha, hora ni lugar. Si falta, se pregunta.
- La captura y el audio no se guardan: se procesan y se descartan.

### Contrato compartido

Los tipos viven en [lib/schema.ts](lib/schema.ts), las tablas en [supabase/schema.sql](supabase/schema.sql) y los datos de ejemplo en [lib/datos-falsos.ts](lib/datos-falsos.ts). Si algo no coincide con este plan, manda `lib/schema.ts`.

El borrador se crea **antes** de que trabajen los agentes; así la bitácora tiene a qué evento pertenecer y se ve en vivo.

| Ruta | Entrada | Salida |
|---|---|---|
| `POST /api/events` | - | crea borrador: `{slug, admin_token}` |
| `POST /api/panel/{token}/intake` | texto, imagen o audio | `{event, guests, questions[]}` |
| `POST /api/panel/{token}/publish` | `{answers}` | `{published: true, slug}`, o `{published: false, questions[]}` si aún falta algo |
| `GET /api/panel/{token}` | - | evento, invitados, bitácora |
| `POST /api/panel/{token}/chat` | instrucción | `{reply, changes[], whatsapp_text?}` |
| `GET /api/events/{slug}` | - | evento publicado, **sin** `admin_token` ni nombres de invitados |
| `POST /api/events/{slug}/rsvp` | nombre, estado, personas | `{rsvp_token, attending}` |
| `GET /api/events/{slug}/ics` | - | archivo |

**Invitados duplicados:** si Ana dijo "yo voy" en el chat y luego confirma en la web, es la misma persona. `name_key` es el nombre en minúsculas y sin acentos; el RSVP actualiza el registro que venía del chat en vez de crear otro. Un registro ya confirmado en la web solo lo cambia el mismo navegador (token guardado en el celular); si otra "Ana" confirma, es una invitada nueva. En el panel se distinguen "Dijo en el chat" y "Confirmó".

Ian trabaja con datos falsos que cumplen este contrato hasta que la API exista.

## 4. Horario y roles

| Quién | Se encarga de | Es dueño de |
|---|---|---|
| **Ricardo** | Backend, agentes y panel Deska | `app/api`, `lib`, `deska-panel` |
| **Ian** | Frontend, diseño y video | páginas, `components` |

**Por qué así:** en backend y video están parejos; Ian tiene mejor ojo para el diseño y más práctica programando con IA. Como los agentes son la parte más incierta, el primer Extractor lo hacen juntos, y si Ricardo se atora 30 minutos, llama a Ian.

Commits pequeños, y merge a `main` al final de cada bloque.

### Día 1: jueves 10, noche

| Hora | Ricardo | Ian |
|---|---|---|
| 5:00-6:00 | Registro, Discord, Supabase, llave de Gemini | Reclamar el crédito de Claude y crear las llaves; primer deploy en Vercel |
| 6:00-7:00 | **Juntos:** contrato en `lib/schema.ts`, tablas, datos falsos y captura de chat ficticia | **Juntos** |
| 7:00-7:45 | **Juntos, prueba crítica:** captura ficticia → JSON correcto con el primer Extractor | **Juntos** |
| 7:45-8:30 | Misma prueba con nota de voz | Página `/e/{slug}` con datos falsos, plantilla "fiesta" |
| 8:30-9:15 | Cena | Cena |
| 9:15-12:00 | Extractor + Verificador, rutas de borrador, `intake` y `publish` | Terminar la página, entrada (texto y foto; el micrófono al final) y pantalla de preguntas |

**Meta, medianoche:** escribir un texto en la URL pública y obtener una página de evento publicada, aunque sea fea.

### Noche del jueves: la PC de Ian trabaja sola (12:00 a 9:00)

La PC se queda prendida y Claude avanza mientras los dos duermen. Antes de dormir, Ian deja la lista escrita y `main` compilando.

| Tarea | Por qué sirve para la noche |
|---|---|
| Plantillas "elegante" y "casual" a partir de "fiesta" | Ya existe un ejemplo que seguir |
| Formulario RSVP y panel con datos falsos | El contrato ya está definido |
| Fechas, `name_key` y `.ics` con pruebas automáticas (avisar a Ricardo: es su carpeta) | Se comprueba solo: pasa o no pasa |

**Reglas de la noche:** todo en una rama `noche-jueves`, nunca en `main`. Sin funciones nuevas. Sin gastar el crédito de Claude: se usan respuestas guardadas. A las 9:00 Ian revisa en su celular y decide qué entra.

### Día 2: viernes 11

Si la noche salió bien, el bloque de 9:00 a 11:30 de Ian pasa de construir a revisar y pulir. **Ese tiempo ganado va a calidad y video, no a más funciones.**


| Hora | Ricardo | Ian |
|---|---|---|
| 9:00-11:30 | Diseñador, regreso del Verificador, bitácora, RSVP | Plantillas "elegante" y "casual", formulario RSVP |
| 11:30-1:30 | Anfitrión con sus 5 tools | Panel: contadores, invitados, bitácora, chat |
| 1:30-2:15 | Comida | Comida |
| 2:15-4:00 | `.ics`, texto de WhatsApp, errores y reintentos | Mapa, compartir, vista previa del enlace, pulido en celular |
| **4:00-5:00** | **Juntos: prueba completa en 2 celulares con 3 personas ajenas** | **Juntos** |
| **5:00** | **Congelar funciones. Solo se arreglan errores** | Igual |
| 5:00-7:30 | Errores graves; luego panel Deska (si a las 7:30 no carga, se corta) | Evento de demostración, grabar tomas 0:00 a 1:28 |
| 7:30-8:15 | Cena | Cena |
| 8:15-11:00 | README y descripción; ayudar con la toma de Deska | **Tomas finales y edición: video versión 1 completo** |

**Meta, viernes 11:00 p.m.:** proyecto entregable ya guardado en `/mi-equipo`. Vale la última versión guardada, así que el sábado solo se mejora.

### Noche del viernes: solo revisión (11:00 p.m. a 8:30)

Las funciones ya están congeladas. Claude recorre la app completa en tamaño celular, anota errores y propone arreglos en la rama `noche-viernes`. El sábado solo entran los que corrijan algo grave.

### Cierre: sábado 12

| Hora | Ricardo | Ian |
|---|---|---|
| 8:30-9:30 | Prueba completa en producción, errores graves | Retomar tomas malas, subtítulos |
| 9:30-10:30 | Descripción final, revisar repo público y sin llaves | Subir video a YouTube como "no listado" |
| **10:30** | **Entrega final. Abrir video, repo y demo en modo incógnito** | Igual |
| 10:30-12:00 | Colchón. No tocar `main` | Colchón |

## 5. Riesgos

| Si pasa esto | Hacemos esto | Se prepara |
|---|---|---|
| Falla el wifi | Datos del celular; cada quien tiene el suyo. `npm install` hecho en ambas laptops. El video no depende de una demo en vivo | Jueves |
| Falla el mapa | Quitar el iframe y dejar dirección + botón "Cómo llegar" (`https://www.google.com/maps/search/?api=1&query=...`). El botón va siempre, aunque el mapa funcione | Viernes 2 p.m. |
| Gemini no acepta el audio del navegador | Google lista `audio/webm` (Chrome, Android) pero no `audio/mp4` (el habitual en iPhone). Grabar en webm cuando se pueda; en iPhone, probar `audio/m4a` o convertir a WAV. Si a las 8:30 p.m. no funciona, el audio sale del MVP | Jueves 7 p.m. |
| La foto pesa demasiado | Vercel rechaza peticiones de más de 4.5 MB. Reducir la imagen en el navegador (1600 px, JPEG) y limitar el audio a 60 segundos | Jueves |
| Claude falla o se acaba el crédito | Un reintento y luego Gemini como respaldo, que ya está instalado. Revisar el gasto en la Console cada noche | Viernes 2 p.m. |
| Un extraño gasta el crédito con la demo pública | Límite de gasto en el workspace y tope de eventos nuevos por hora en `POST /api/events` | Viernes 2 p.m. |
| El modelo devuelve datos malos | Validar con Zod, reintentar una vez y luego mostrar formulario editable con lo que se obtuvo | Viernes |
| El diseño sale feo | Plantilla por defecto; revisar contraste del color con código | Viernes a.m. |
| Conflictos de Git | Carpetas con dueño; `schema.ts` solo se cambia avisando | Siempre |
| El panel Deska no conecta con la API | El panel envía `Origin: null`: las rutas que use deben responder `Access-Control-Allow-Origin: *`. Declarar en `network` el dominio exacto, sin comodines. Dentro del panel no hay micrófono ni localStorage: solo texto y captura | Viernes 5 p.m. |
| Deska tarda en aprobar el panel | Cargarlo desde carpeta local, grabarlo funcionando y explicar la instalación en el README | Viernes |
| Se filtra una llave | `.env.local` en `.gitignore` desde el primer commit; llaves solo en el servidor | Jueves |
| Datos personales en el video | Captura de chat ficticia hecha por ustedes, sin números ni nombres reales | Jueves 6 p.m. |
| Cansancio | Dormir 7 horas ambas noches | Siempre |

## 6. Plan B: qué cortar

Cortar en este orden:

1. Nota de voz (quedan captura y texto)
2. Plantillas 2 y 3 (queda una, con colores variables)
3. Panel Deska (pierde hasta 7 puntos extra, ninguno base)
4. Cupo y "qué llevar"
5. `.ics`
6. Mapa incrustado (queda el botón "Cómo llegar")

**Nunca cortar:** captura o texto → preguntas → página publicada → RSVP → panel → **una** edición en lenguaje natural → bitácora de agentes. De esto dependen los 90 puntos que no son video.

| Alarma | Acción |
|---|---|
| Medianoche del jueves sin evento publicado desde texto | Cortar 1 y 2 |
| Viernes 1:30 p.m. sin RSVP funcionando | Cortar también 3, 4 y 5 |
| Viernes 5:00 p.m. sin edición por chat | Cortar todo lo anterior, dejar solo "cambiar hora/lugar" y pasar al video |

## 7. Guion del video (2:00 máximo; apuntar a 1:55)

Pantalla de celular grabada, voz encima, subtítulos grandes. Las esperas del modelo se recortan con un "x4" visible para no engañar.

| Tiempo | Imagen | Voz |
|---|---|---|
| 0:00-0:06 | Chat de grupo caótico, mensajes cayendo | "Así se organiza una carne asada en México: ochenta mensajes y nadie sabe a qué hora es." |
| 0:06-0:12 | Captura de pantalla; logo EVENTO.AI | "EVENTO.AI es para quien siempre termina organizando. Solo toma una captura." |
| 0:12-0:20 | Se sube la captura en la app | "No hay formularios ni cuenta. La subes y los agentes empiezan a trabajar." |
| 0:20-0:32 | Bitácora: Extractor llena datos e invitados | "El Extractor lee la conversación: qué es, cuándo, y quién ya dijo que va." |
| 0:32-0:42 | Pregunta: "¿Cuál es la dirección?"; se responde | "El Verificador nota que falta la dirección. No la inventa: la pregunta." |
| 0:42-0:56 | Diseñador elige estilo; aparece la página y se recorre | "El Diseñador arma la página. Y ya está publicada, con mapa, calendario y confirmación." |
| 0:56-1:10 | WhatsApp → **segundo celular** abre, confirma; el panel sube | "La compartes por WhatsApp. Tu invitada confirma desde su celular, y tú lo ves al momento." |
| 1:10-1:28 | Escribe "cámbialo a las 6 y que cada quien lleve refresco"; la página cambia; aparece el aviso | "¿Cambio de planes? Lo dices normal. El Anfitrión actualiza la página, conserva las confirmaciones y te deja listo el aviso para el grupo." |
| 1:28-1:42 | Diagrama de los 4 agentes; la bitácora real donde el Verificador regresa un diseño | "Por dentro son cuatro agentes que comparten los mismos datos. Si el Verificador ve un error, le regresa el trabajo al Diseñador. Cada paso queda registrado." |
| 1:42-1:50 | Panel dentro de Deska creando un evento | "También funciona como panel dentro de Deska." |
| 1:50-1:55 | Página final, URL | "EVENTO.AI. Del chat a la fiesta." |

Sin panel Deska: el bloque 1:28 se alarga hasta 1:50 y muestra la bitácora real.

## 8. Entrega

- [ ] Repo público: README con qué es, captura, diagrama de agentes, cómo correrlo e instalación del panel Deska
- [ ] Video de 2:00 o menos, visible sin cuenta
- [ ] Descripción: problema, cómo se usa, cómo trabajan los agentes
- [ ] Enlace de prueba (opcional, pero lo ponemos)
- [ ] Todo abierto en incógnito por alguien que no sea del equipo

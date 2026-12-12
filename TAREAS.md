# Tareas

**Cómo se usa:** abre tu IA en la carpeta del proyecto y escribe `/tarea`. Ian usa Claude Code y Ricardo usa Antigravity. La IA toma tu primera tarea sin marcar, te enseña una hoja corta (la *spec*) y espera a que la apruebes antes de programar. El flujo completo está en [specs/README.md](specs/README.md). Si te atoras 30 minutos, pide ayuda.

## Los dos, antes de empezar

- [x] Confirmar que ambos aparecen en https://deskathon.deska.dev/mi-equipo (jueves, antes de las 6 p.m.)
- [ ] Ian: reclamar el crédito de Claude y pasarle su llave a Ricardo en privado
- [ ] Cada quien: copiar `.env.example` como `.env.local` y poner sus llaves

## Cómo avanzar sin esperar al otro

1. Escribe `/tarea`, lee el resumen y contesta "aprobada" o pide cambios.
2. Cuando termine, pruébalo tú. Si funciona, di "únelo a main y sube".
3. Abre una conversación nueva y escribe `/tarea` otra vez: toma la siguiente.

Avisa al otro solo en tres casos: hay que cambiar `lib/schema.ts`, llevas 30 minutos atorado, o terminaste algo que el otro estaba esperando. Si se te ocurre una función nueva, anótala al final en **Ideas** y sigue con tu lista.

## Ian: lo que se ve

Carpetas: páginas de `app` y `components`. Usa los datos de `lib/datos-falsos.ts` hasta que exista la API.

**Jueves**
- [x] **0. Elegir el diseño** de toda la app. Listo cuando: la dirección está escrita en [specs/diseno.md](specs/diseno.md).
- [x] **1. Página del evento** (`/e/...`), estilo fiesta. Listo cuando: se ve bien en el celular con la carne asada falsa.
- [x] **2. Pantalla para subir la captura o escribir texto.** Listo cuando: se puede elegir una imagen y ver cómo trabajan los agentes (con la bitácora falsa).
- [x] **3. Pantalla de preguntas.** Listo cuando: se puede contestar la dirección y la hora.

**Viernes**
- [x] **4. Botón y formulario para confirmar asistencia**
- [x] **5. Panel del organizador:** quién va, bitácora y chat para pedir cambios
- [x] **6. Mesa en 3D con ambiente según la fiesta** ([spec](specs/mesa-3d.md); reemplaza los estilos elegante y casual)
- [x] **7. Mapa, botón de WhatsApp y calendario**
- [ ] **8. Video de 2 minutos** (guion listo en [docs/guion-video.md](docs/guion-video.md); falta grabarlo y subirlo)
- [x] **10. Grabar voz en la pantalla de inicio** ([spec](specs/voz.md))

## Ricardo: lo que piensa

Carpetas: `app/api`, `lib`, `supabase` y `deska-panel`. Las rutas que necesita la app están en la tabla "Contrato compartido" de [PLAN.md](PLAN.md).

La 3 no depende de nadie: puede hacerse mientras llega la llave de Claude. La 4 necesita las tres anteriores.

**Jueves**
- [x] **1. Extractor:** lee la captura y saca los datos. Listo cuando: con `pruebas/chat-carne-asada.png` acierta fecha, hora y las 6 personas, y deja la dirección vacía.
- [x] **2. Verificador:** detecta lo que falta. Listo cuando: pregunta cuál parque es.
- [x] **3. Supabase:** crear el proyecto y ejecutar `supabase/schema.sql` en el SQL Editor. Listo cuando: aparecen las 3 tablas.
- [x] **4. Rutas de la API** para crear, llenar y publicar el evento. Listo cuando: las pantallas de Ian funcionan con datos reales.

**Viernes**
- [x] **5. Diseñador:** elige estilo, colores y textos; el Verificador lo revisa
- [x] **6. Ruta para confirmar asistencia**
- [x] **7. Anfitrión:** hace cambios como "cámbialo a las 6"
- [x] **8. Archivo de calendario y aviso de WhatsApp** (el calendario quedó en la página de Ian)
- [x] **9. Panel de Deska** (solo si a las 5 p.m. todo lo demás funciona)
- [x] **10. Convertir la nota de voz en texto** en la ruta de intake ([spec](specs/voz.md))

## Juntos

- [x] **Jueves:** probar el Extractor con la captura en cuanto funcione
- [x] **Jueves, medianoche:** subir un texto y obtener una página publicada (con una base simulada)
- [ ] **Viernes, 4 p.m.:** prueba completa en 2 celulares con 3 personas ajenas
- [ ] **Viernes, 5 p.m.:** se acaban las funciones nuevas
- [ ] **Viernes, 11 p.m.:** proyecto guardado en la página del Deskathon
- [ ] **Sábado, 10:30 a.m.:** entrega final (el límite es a las 12:00 p.m.)

## Ideas

Solo se hacen si todo lo de arriba ya funciona.

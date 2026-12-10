# Tareas

**Cómo se usa:** busca tu nombre y haz la primera tarea sin marcar. Cuando cumpla "Listo cuando", cambia `[ ]` por `[x]`, súbelo a GitHub y pasa a la siguiente. Si te atoras 30 minutos, pide ayuda.

## Los dos, antes de empezar

- [ ] Confirmar que ambos aparecen en https://deskathon.deska.dev/mi-equipo (jueves, antes de las 6 p.m.)
- [ ] Ian: reclamar el crédito de Claude y pasarle su llave a Ricardo en privado
- [ ] Cada quien: copiar `.env.example` como `.env.local` y poner sus llaves

## Ian: lo que se ve

Carpetas: páginas de `app` y `components`. Usa los datos de `lib/datos-falsos.ts` hasta que exista la API.

**Jueves**
- [ ] **1. Página del evento** (`/e/...`), estilo fiesta. Listo cuando: se ve bien en el celular con la carne asada falsa.
- [ ] **2. Pantalla para subir la captura o escribir texto.** Listo cuando: se puede elegir una imagen y ver cómo trabajan los agentes (con la bitácora falsa).
- [ ] **3. Pantalla de preguntas.** Listo cuando: se puede contestar la dirección y la hora.

**Viernes**
- [ ] **4. Botón y formulario para confirmar asistencia**
- [ ] **5. Panel del organizador:** quién va, bitácora y chat para pedir cambios
- [ ] **6. Estilos elegante y casual**
- [ ] **7. Mapa, botón de WhatsApp y calendario**
- [ ] **8. Video de 2 minutos** (guion en PLAN.md). Listo cuando: hay una versión completa el viernes a las 11 p.m.

## Ricardo: lo que piensa

Carpetas: `app/api`, `lib`, `supabase` y `deska-panel`.

**Jueves**
- [ ] **1. Extractor:** lee la captura y saca los datos. Listo cuando: con `pruebas/chat-carne-asada.png` acierta fecha, hora y las 6 personas, y deja la dirección vacía.
- [ ] **2. Verificador:** detecta lo que falta. Listo cuando: pregunta cuál parque es.
- [ ] **3. Supabase:** crear el proyecto y ejecutar `supabase/schema.sql` en el SQL Editor. Listo cuando: aparecen las 3 tablas.
- [ ] **4. Rutas de la API** para crear, llenar y publicar el evento. Listo cuando: las pantallas de Ian funcionan con datos reales.

**Viernes**
- [ ] **5. Diseñador:** elige estilo, colores y textos; el Verificador lo revisa
- [ ] **6. Ruta para confirmar asistencia**
- [ ] **7. Anfitrión:** hace cambios como "cámbialo a las 6"
- [ ] **8. Archivo de calendario y aviso de WhatsApp**
- [ ] **9. Panel de Deska** (solo si a las 5 p.m. todo lo demás funciona)

### Mensaje para la IA de Ricardo: tarea 1

```text
Lee AGENTS.md, PLAN.md y lib/schema.ts. Soy Ricardo y me toca el backend.

Construye solo el agente Extractor, en lib/agentes/extractor.ts:
- Recibe texto o una imagen y devuelve un Extraction de lib/schema.ts.
- Usa el AI SDK con Output.object y el modelo claude-opus-5-5. Si en
  .env.local solo hay llave de Gemini, usa gemini-3.8-flash.
- El nombre del modelo va en un solo archivo: lib/modelos.ts.
- No inventa nada: lo que no aparece en el chat es null.
- No calcula fechas: solo copia cómo se dijeron.

Crea también un comando "npm run probar:extractor" que lea .env.local,
procese pruebas/chat-carne-asada.png y compare el resultado con
extraccionEsperada de lib/datos-falsos.ts, mostrando qué coincide y qué no.

No hagas rutas de API, base de datos ni otros agentes. Trabaja en la rama
"extractor" y no toques las páginas ni components/.
```

## Juntos

- [ ] **Jueves:** probar el Extractor con la captura en cuanto funcione
- [ ] **Jueves, medianoche:** subir un texto y obtener una página publicada
- [ ] **Viernes, 4 p.m.:** prueba completa en 2 celulares con 3 personas ajenas
- [ ] **Viernes, 5 p.m.:** se acaban las funciones nuevas
- [ ] **Viernes, 11 p.m.:** proyecto guardado en la página del Deskathon
- [ ] **Sábado, 10:30 a.m.:** entrega final (el límite es a las 12:00 p.m.)

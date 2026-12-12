# EVENTO.AI

Para quien siempre termina organizando. Sube la captura del chat donde tus amigos planean la fiesta y recibe la página del evento, con la lista de quién ya dijo que va.

Proyecto de Ian y Ricardo para el Deskathon 2026.

<img src="pruebas/android-datos-reales.png" alt="EVENTO.AI en un celular Android" width="320">

**Pruébalo:** https://evento-ai-eight.vercel.app

**Video (2 min):** https://youtu.be/KQsgo8c98pY

## Cómo funciona

1. **Subes la captura** del chat, pegas el texto o grabas una nota de voz.
2. **La app lee el plan**: qué van a hacer, cuándo, dónde y quién ya dijo que va.
3. **Te pregunta solo lo que falta**, como la hora o la dirección. Nunca lo inventa.
4. **Publicas y compartes el enlace.** Tus invitados confirman desde su celular y tú ves la lista en tu panel.

## Los agentes

Seis agentes hacen el trabajo, cada uno con una sola tarea. Usan Claude Sonnet 5.5 y, si falla, Gemini de respaldo (`lib/modelos.ts`). La nota de voz la escucha Gemini, porque Claude no escucha audio. Cada paso queda anotado en una bitácora que se ve en la app.

| Agente | Qué hace |
|---|---|
| **Voz** | Pasa a texto la nota de voz que grabas en el inicio |
| **Extractor** | Lee la captura, el texto o la nota de voz y saca el plan y los nombres de quienes ya dijeron que van |
| **Verificador** | Revisa que no falte fecha, hora ni lugar y arma hasta 3 preguntas. También revisa el diseño |
| **Diseñador** | Elige colores, plantilla, textos y la escena 3D de la página (asada, cumpleaños, posada, peda, partido o gala). Devuelve datos, nunca HTML |
| **Anfitrión** | En el panel, entiende lo que pide quien organiza («Beto lleva el hielo», «cámbialo a las 8») y cambia el evento |
| **Asistente** | En el panel, contesta quién va, quién falta y cuántos son |

Así se pasan el trabajo:

```mermaid
flowchart TD
    A[Captura o texto] --> E[Extractor]
    N[Nota de voz] --> VZ[Voz] --> E
    E --> V[Verificador]
    V -->|falta algo| P[Pregunta a quien organiza]
    P --> D[Diseñador]
    V -->|todo completo| D
    D --> V2[Verificador revisa el diseño]
    V2 -->|no pasa: 1 regreso como máximo| D
    V2 -->|pasa| W[Página del evento]
    V2 -->|vuelve a fallar o la IA no contesta| R[Diseño de respaldo] --> W
    W --> PA[Panel del organizador]
    PA --> AN[Anfitrión: cambios y reparto]
    PA --> AS[Asistente: quién va]
```

Si la IA no contesta, el evento se publica igual con un diseño que ya estaba listo.

## Qué lo hace confiable

- **No inventa fecha, hora ni lugar.** Si faltan, pregunta.
- **Fechas de México.** «Hoy» se calcula con la hora de `America/Mexico_City`, aunque el servidor corra en otra zona. No acepta fechas que ya pasaron.
- **Topes.** Hasta 40 eventos nuevos por hora desde una misma conexión y 300 entre todos, y hasta 40 llamadas a la IA por evento. Textos de 20,000 caracteres como máximo, y capturas y notas de voz de 4 MB.
- **Llaves solo en el servidor.** La página del invitado solo recibe datos públicos.
- **Nombres con cuidado.** La invitación no enseña nombres de invitados. La única excepción: si quien organiza reparte qué lleva cada quien, se ve quién lleva qué.

## Privacidad

La app lo explica en «Cómo cuidamos tus datos», abajo de los botones del inicio:

- **Tu captura.** La leemos una vez y la descartamos. No se guarda.
- **Tu nota de voz.** Gemini la pasa a texto y no se guarda.
- **Lo que guardamos.** Los datos del evento y, de cada invitado, su nombre, su respuesta y cuántos van. No guardamos teléfonos.
- **Quién más lo ve.** Claude (Anthropic) y, si falla, Gemini (Google). Quien tenga tu enlace de panel ve la lista. La invitación pública no muestra nombres, salvo en «Quién lleva qué».
- **El clima.** La invitación le pregunta el pronóstico a Open-Meteo con el nombre de la ciudad, nunca con la calle.
- **Tú decides.** Sube chats de gente que no tenga problema con eso. Para borrar un evento, pídeselo a quien lo organizó.
- **Es un proyecto de hackathon.** Úsalo con datos de ejemplo.

## Cómo correrlo

Necesitas Node.js 22 o más nuevo.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abre http://localhost:3000.

En `.env.local` van estas variables:

| Variable | Para qué |
|---|---|
| `ANTHROPIC_API_KEY` | Claude, el modelo principal de los agentes |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini, el respaldo. También sirve `GEMINI_API_KEY` |
| `SUPABASE_URL` y `SUPABASE_SECRET_KEY` | La base de datos. La llave secreta nunca lleva `NEXT_PUBLIC_` |
| `ANTHROPIC_MODEL`, `GEMINI_MODEL` | Opcionales, para cambiar de modelo |

El repositorio es público: nunca subas `.env.local`.

## Pruebas

Antes de subir a `main`, las tres sin errores:

```bash
npm test
npm run lint
npm run build
```

## Panel de Deska

La carpeta `deska-panel` es un panel para usar EVENTO.AI dentro de Deska: muestra la app completa en el escritorio y la abre en el navegador con un botón. Nunca guarda ni muestra el enlace privado del panel.

1. Descarga este repositorio.
2. En Deska, abre la biblioteca de paneles con **Ctrl+Shift+E** (o **Marketplace**, arriba a la derecha) y entra a **Crear un panel** (en inglés: Yours > My panels > Create a panel > **Load a folder**).
3. Elige la carpeta `deska-panel`, no la carpeta completa del proyecto.
4. Revisa los permisos (solo pide abrir enlaces) y toca **Agregar al lienzo**.
5. En el panel: **Inicio** recarga la app y **Abrir en el navegador** la abre en tu navegador.

## Carpetas

| Carpeta | Qué contiene |
|---|---|
| `app` (páginas), `components` | Pantallas |
| `app/api`, `lib` | API y agentes (`lib/agentes`) |
| `supabase` | Base de datos |
| `deska-panel` | Panel para Deska |
| `specs` | Qué se construyó en cada tarea |

El plan completo está en [PLAN.md](PLAN.md) y las tareas en [TAREAS.md](TAREAS.md).

## Equipo

- **Ian**: pantallas y video.
- **Ricardo**: backend y agentes.

Con ayuda de Claude Code y Antigravity.

## Licencia

MIT. Copyright (c) 2026 Ian Ramón Ramírez Torres y Jose Ricardo Servin López. Ver [LICENSE](LICENSE).

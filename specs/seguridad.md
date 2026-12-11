# Seguridad para la demo

Resultado de la prueba del 10 de diciembre. Se hizo en una copia, porque las rutas y el panel todavía no existen. Los minutos son estimados.

## Ricardo

- [ ] **Solo datos públicos en la página del invitado** (15 min). `buscarEvento()` y `GET /api/events/{slug}` terminan con `PublicEvent.parse(...)`, nunca con la fila de la base. En el panel, `PanelResponse.parse(...)`. Con la fila completa, la llave del organizador sale en el código de la página y TypeScript no avisa. Un borrador responde igual que un evento que no existe.
- [ ] **Llaves al azar** (5 min). `admin_token` y `rsvp_token`: `randomBytes(16).toString("hex")`, cada uno distinto. Final del `slug`: `randomBytes(6).toString("hex")`, no 4 caracteres. No se imprimen ni se le pasan a la IA.
- [ ] **Topes a la IA** (25 min). Se cuentan antes de llamarla: 40 eventos nuevos por hora por persona, 300 entre todos y 20 respuestas por persona en cada evento y 40 filas `inicio` por evento en la última hora en `agent_log`. Al pasarse, 429 `demasiadas_solicitudes`. Texto de 20,000 caracteres como máximo, igual que la pantalla.
- [ ] **Cada llave sirve solo en su evento** (15 min). Toda consulta filtra por el evento que sale de la llave o del `slug`. Las herramientas del Anfitrión no reciben el evento del modelo. Los nombres se limpian de saltos de línea y caracteres ocultos, y al Anfitrión se le dice que son datos, no instrucciones. `Cache-Control: no-store` en la API del panel.
- [ ] **Cupo lleno** (tarea 6). Si ya no caben, el mensaje no dice si el nombre está en la lista.
- [ ] **Revisión el sábado antes de las 10:30.** En incógnito, el código de `/e/{slug}` no trae la llave. `/panel/cualquier-cosa` dice que no existe. Con la llave pública de Supabase no se lee `events` ni `guests`.

## Ian

- [ ] Panel: lo de [ian-5-panel.md](ian-5-panel.md).
- [ ] **Vercel** (10 min): Firewall, una regla para `POST` a `/api/`, 60 cada 10 minutos por IP. En la Console de Anthropic, límite de gasto puesto y recarga automática apagada.
- [ ] **Video:** usar un evento de prueba, sin enseñar la dirección del panel, y cambiar su llave al terminar.
- [ ] **README:** "Quien tenga el enlace del panel puede ver a los invitados y cambiar el evento".

## Se acepta en la demo

- Sin cuentas, cualquiera puede contestar con el nombre de otro invitado. Se corrige a mano en Supabase.
- Si varios confirman en el mismo instante, el cupo se puede pasar por unos lugares.

## Sin probar

Supabase, Vercel y Deska reales; si la IA obedece instrucciones escondidas en un nombre; el botón de copiar en un celular, y abrir el enlace desde WhatsApp.

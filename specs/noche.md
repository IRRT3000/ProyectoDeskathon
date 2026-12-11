# Noche del 10 al 11 de diciembre

**Estado:** Aprobada por Ian el jueves a las 10:30 p.m.
**Termina:** viernes 8:00 a.m. La última media hora es solo para comprobar.

## Acuerdo

- **Meta:** un MVP que funciona y está pulido, con el estilo de la mesa en 3D. Pensar siempre en el demo del sábado.
- **Solo frontend** (`app` menos `app/api`, `components`, `public`). Lo que falte del backend se deja como nota o spec para Ricardo.
- **Primero lo planeado:** terminar el panel (ian-5) y hacer ian-7 (mapa, WhatsApp, calendario). Después, pulir. Una función nueva solo entra si de verdad ayuda al demo.
- **Pulir sin rediseñar.** La mesa, los muñecos, los colores y el orden de las pantallas se quedan.
- **Todo cambio de diseño pasa primero por una mini demo en un artefacto privado.** Si queda como lo buscamos, se programa.
- **Specs:** mientras Ian duerme, las aprueba el revisor con Opus.
- **Ramas:** cada vuelta sale de la anterior (`ian-5-panel` → `noche-1-…` → `noche-2-…`). Se suben a GitHub. **Nada se une a `main`.**
- **API de Claude:** 1 dólar como máximo en toda la noche, y solo si hace falta.
- Nada de seguridad ni llaves en el repo, que es público.

## Cada vuelta

1. **Usuarios** (tres, con Sonnet, en el emulador de Android, sin ver el código):
   - **Lupita, la tía**, 52 años. Organiza todo y casi no usa apps.
   - **Memo, universitario.** Le mandan la invitación por WhatsApp.
   - **Jueza del Deskathon.** Tiene 3 minutos y ya vio veinte proyectos.

   Cada uno dice qué le gustó, qué no, qué falló, qué haría diferente y qué le ayudaría más.
2. **Revisor** (Opus): decide qué se hace, qué se descarta y qué es para Ricardo, y por qué.
3. **Spec** corta con `_plantilla.md`, y mini demo si cambia el diseño.
4. **Programar** en la rama de la vuelta.
5. **Revisar:** pruebas, lint, build, Android, 375 y 320 px, y otro par de ojos.
6. Los usuarios vuelven a probar y empieza la siguiente vuelta.

## Para la mañana

Una página privada con fotos de antes y después, lo que opinaron los usuarios, lo que se descartó, lo que Ian debe decidir y las notas para Ricardo.

## Bitácora

| Vuelta | Rama | Qué cambió | Estado |
|---|---|---|---|
| 0 | `ian-5-panel` | Panel del organizador con el recordatorio | Lista |
| 1 | `noche-1-pulido` | Mapa, calendario y WhatsApp; preguntas más claras; Atrás; mesa sin asador; 8 fallas de la revisión | Lista. Calificaciones: 7, 6.5 y 7.5 |
| 2 | `noche-2` | La invitación cambia sola; se ve el regreso del Verificador; el ejemplo respeta lo que se escribe; seguir donde ibas; 17 fallas de la revisión | Lista. Calificaciones: 7, 8 y 7 |
| 3 | `noche-3` | El panel dice qué hizo y qué no; el lugar no se repite; el regreso se ve con datos reales; Enter no publica; 16 fallas de la revisión | Lista. Calificaciones: 7, 8 y 7.5 |

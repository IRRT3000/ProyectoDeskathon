# Noche final: del viernes 11 al sábado 12 de diciembre

**Estado:** Aprobada por Ian el viernes 11 en la noche
**Responsable:** Ian (decide y aprueba), el orquestador (coordina), Ricardo (backend)

## Meta

1. **Primero, el video:** tener publicada en `main` la versión que se va a grabar (lo de Ricardo, la peda y el partido, revisados y probados) y avisarle a Ian en cuanto se pueda grabar.
2. **Después, toda la noche:** pulir con usuarios simulados, el tester y la revisión de código, sin romper lo que ya se grabó.

## Acuerdo

- **Una sola unión a `main` para el video**, con el «Sí, únela» de Ian: lo de Ricardo + la peda + el partido + los arreglos graves + los documentos. Si a la **1:00 a.m.** el partido no pasa sus pruebas, se une sin él.
- **Cada trabajo va en su rama** y en su propia copia del proyecto. Nadie trabaja en la carpeta de otro.
- **Ricardo:** `app/api`, `lib`, `supabase` y `deska-panel`. Ian (y sus sesiones): páginas de `app`, `components` y `public`. Lo de Ricardo se le pasa a Ian como lista corta.
- **Las preguntas para Ian** pasan por el orquestador, con opciones para elegir.
- **Pulir sin rediseñar.** Un cambio de diseño pasa antes por una mini demo.
- **Después de grabar,** lo que cambie algo que sale en el video se le avisa a la sesión del video antes de programarlo.
- **API de Claude:** como máximo 3 dólares por ronda de pruebas. Ricardo confirma cuánto saldo queda.

## Quién hace qué

| Spec | Qué | Quién | Rama |
|---|---|---|---|
| [viernes-7-partido](viernes-7-partido.md) | La escena del partido | Sesión «Conectar escenas 3D» + Ricardo (regla del Diseñador) | `viernes-7-partido` |
| [final-1](final-1-revision-codigo.md) | Revisión de código: qué puede fallar | Revisor (Opus) | Ninguna, solo lee |
| [final-2](final-2-tester-e-ia.md) | Tester que caza fallos y prueba la IA real | Tester (Opus) | `cazar-fallos` |
| [final-3](final-3-usuarios.md) | Ronda 7 de usuarios simulados | Sesión «funciones para Deskathon» | Su copia |
| — | README, guion, licencia MIT y TAREAS.md al día | Sesión «funciones para Deskathon» | `entrega-final` |
| [final-4](final-4-unir-y-publicar.md) | Unir todo, publicar y dar el aviso para grabar | Orquestador | `final` → `main` |
| — | Grabar y armar el video | Sesión «Video» | `D:\Deskathon-video` |
| [final-5](final-5-pulido-nocturno.md) | Rondas de pulido el resto de la noche | Orquestador | `noche-final-N` |

## Horario

| Hora | Pasa |
|---|---|
| 7:30-11:00 p.m. | Revisión de código, tester e IA, y ronda 7 sobre la peda. El partido avanza en su rama. Ricardo hace la regla del partido y los fallos de backend que salgan |
| Antes de las 11:00 p.m. | Ian o Ricardo guardan el proyecto en la página del Deskathon |
| 11:00 p.m.-1:00 a.m. | Arreglos graves. Ian decide qué mejoras de la ronda 7 entran. El partido termina |
| 1:00 a.m. | Corte del partido. Se arma la rama `final` y se prueba (final-4) |
| ~1:30 a.m. | «Sí, únela» de Ian → `main` → Vercel. **Aviso a Ian y al video: se puede grabar** |
| 1:30-3:00 a.m. | El video graba las tomas. La voz buena regresa ~2 a.m. |
| 2:00-7:00 a.m. | Pulido nocturno (final-5), en ramas que salen de `main`, sin unir |
| 7:00-8:00 a.m. | Página privada para Ian: antes y después, opiniones, decisiones y notas para Ricardo |
| Sábado, antes de las 10:30 a.m. | Ian revisa el video y el pulido, da el sí y se entrega |

## Puntos de decisión

| Hora | Si pasa esto | Se hace esto |
|---|---|---|
| 11:00 p.m. | Ricardo no ha hecho la regla del partido | Se le recuerda; si a la 1:00 a.m. no está, el partido se queda fuera |
| 1:00 a.m. | El partido no pasa sus pruebas | Se une sin él y el video se graba sin la toma del partido |
| 1:30 a.m. | Sale un fallo grave de backend y Ricardo no contesta | Se le pregunta a Ian si se arregla aquí o se graba sin esa parte |
| 2:30 a.m. | La voz buena no ha regresado | El video usa la de respaldo (Leda) |

## Bitácora

| Hora | Qué pasó |
|---|---|
| 7:30 p.m. | Arrancan la revisión de código y el tester sobre la peda (bbdc428). La ronda 7 queda en fila después de los documentos |

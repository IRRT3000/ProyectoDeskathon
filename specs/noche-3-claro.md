# noche-3: Nada se queda sin explicar

**Estado:** Aprobada por el revisor de la noche (ver [noche.md](noche.md))
**Responsable:** Ian

## Qué hace

Tercera prueba: Lupita 7, Memo 8, jueza 7.5. Lupita y la jueza usaron por primera vez la app con Claude de verdad. El recorrido funciona. Lo que falló fue no explicar: cambios hechos a medias, lugares repetidos y números que parecen contradecirse.

## Cambios

1. **El panel dice qué hizo el Anfitrión y qué no.** Su respuesta sale siempre, también cuando hay aviso para el grupo. Si cambia el lugar pero no la dirección, sale: "La dirección sigue siendo Calle Roble 45. Si también cambió, escríbela en el panel." Cuando solo contesta, el botón dice "Volver al panel". "9:00 PM" se ve y se manda como "9:00 p.m.". `components/panel`.
2. **El lugar no sale repetido.** Se compara sin acentos ni mayúsculas, y "Casa del organizador" se cambia por la dirección. Lo guardado y lo que se manda al mapa no cambian. `components/evento/formato.ts`.
3. **"Lo último que hicimos" enseña a los agentes trabajando juntos.** Se esconden los "Revisando…" que ya terminaron. Si hubo un regreso y todavía no hay cambios, la lista empieza ahí, con su flecha y cinco renglones como máximo. Nunca se inventa un regreso. No sale ningún código de color. `components/panel/bitacora.tsx`, `components/crear/pasos.ts`.
4. **Enter no regaña ni publica.** Al escribir el lugar, cierra el teclado y lleva a lo que falta, o al botón. Solo se publica con el botón. Además, si hay otra opción de hora, las de madrugada no salen, salvo la primera, que es la que se pregunta. `components/crear/preguntas.tsx`, `respuestas.ts`.
5. **"Lo dijeron en el chat. Falta que confirmen."** en lugar de "Nadie ha confirmado todavía", que parecía contradecir el "Van 7 personas". `components/panel/textos.ts`, `quienes.tsx`.

Lo que se descartó, y por qué, está en la página de la mañana. Lo del backend está en [notas-para-ricardo.md](notas-para-ricardo.md).

## Dibujo

Mini demo: [vuelta 3, nada sin explicar](https://claude.ai/artifact/9jgJmecJYmY7awACRVeQYp) (privada). La mesa, los colores y el orden no cambian.

## Listo cuando

- [x] **1.** Se leen la respuesta, el cambio y el aviso. Con lugar nuevo sin dirección sale el renglón; con las dos cosas, no. "Cámbialo a las 6" sigue enseñando la hora enorme y "Avisar por WhatsApp" sin deslizar. A 320 px los botones caben.
- [x] **2.** Pruebas con los casos reales. La invitación, el panel y WhatsApp dicen el mismo lugar.
- [x] **3.** Con la bitácora real de un evento con regreso se ve quién lo regresó y quién lo corrigió, sin tocar "Ver todo". Sin regreso salen los tres últimos resultados.
- [x] **4.** Enter en el lugar deja ver la hora sin nada en rojo. Con todo contestado no publica.
- [x] **5.** La frase cabe a 375 y 320 px y no se repite abajo.

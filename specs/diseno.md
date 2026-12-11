# Diseño de EVENTO.AI

**Estado:** Dirección aprobada por Ian: Mesa
**Responsable:** Ian

Manda sobre cómo se ve todo. Cada pantalla sigue teniendo su propia spec, que dice qué hace.

## Para quién y para qué

Para quien siempre termina organizando. Está en un grupo de WhatsApp, con el celular en la mano, y quiere dejar de repetir a qué hora es. Sus invitados abren un enlace, casi siempre en la calle, y quieren saber cuándo, dónde y quién va.

Lo que nadie más tiene y el diseño debe enseñar: **un chat desordenado se convierte en un evento, y las personas que ya dijeron que sí entran solas.**

## Cómo diseñamos

Ian escribe `/diseno` y lo que quiere diseñar. El equipo sigue siempre este orden:

1. **Referencias.** El agente `referencias` busca y mira productos y objetos reales.
2. **Grill-me.** Claude le hace preguntas a Ian, por rondas y con una recomendación en cada una.
3. **Plan.** Una página con lo que se decidió. Sin el "aprobado" de Ian no se dibuja.
4. **Dibujo.** El agente `disenador` lo hace en el lienzo, fuera del código y con `lib/datos-falsos.ts`.
5. **Crítica.** El agente `critico-diseno`, que no dibujó nada, busca defectos, y se corrigen.
6. **Aprobado.** Ian pide los cambios que quiera. Cuando aprueba, la spec enlaza el dibujo y se programa con `/tarea`.

Un cambio pequeño se hace directo en el dibujo, sin pasar por todo esto.

## Reglas contra el diseño genérico

Se revisan antes de enseñar cualquier dibujo. Si una falla, se corrige.

- [ ] **Una sola idea**, sacada del mundo de la fiesta o del chat. Si el diseño serviría igual para un banco, no sirve.
- [ ] **Sin adornos de IA:** degradados morados, vidrio borroso, brillos, destellos, sombras suaves en todo.
- [ ] **Sin tarjetas iguales apiladas.** Se agrupa con espacio y tamaño antes que con cajas.
- [ ] **Sin letreritos** encima de los títulos, en mayúsculas separadas o numerados 01, 02, 03.
- [ ] **Sin robots ni cerebros.** Los agentes se muestran por lo que hicieron, no con un dibujo de IA.
- [ ] **Un acento** para la acción principal, y una sola acción principal por pantalla.
- [ ] **Una regla de esquinas**, escrita en la dirección y respetada en todas las pantallas.
- [ ] **Dos familias de letra como máximo**, de Google Fonts y con todos los acentos y la Ñ.
- [ ] **Emoji solo como contenido** del evento o del chat, nunca como ícono de un botón.
- [ ] **Textos que dicen qué pasa:** "Subir captura", no "Comenzar". La misma acción se llama igual en todas partes.

## Mínimos

- [ ] Funciona a 375 px de ancho, sin desplazamiento horizontal.
- [ ] Contraste de 4.5:1 en texto normal y 3:1 en texto de 24 px o más.
- [ ] Botones y campos de 44 px de alto o más. Letra de 16 px en los campos.
- [ ] Están dibujados también los momentos feos: cargando, vacío, error y texto largo.
- [ ] La página del evento se lee igual de bien en los tres ambientes.
- [ ] Un momento animado por pantalla como máximo. Si el celular pide menos movimiento, aparece la escena final.

## En qué nos basamos

| Skill | Para qué la usamos |
|---|---|
| `ui-taste` | Proceso y lista contra lo genérico |
| `frontend-design` (Anthropic) | Dirección visual y tipografía |
| `better-typography`, `better-colors`, `better-writing` | Pulir letra, color y textos |
| `better-accessibility` | Contraste y botones antes de programar |

## Opciones

Están en el lienzo [Diseño de EVENTO.AI](https://claude.ai/artifact/CwnQf36HPbWTR5rdcE2pH2) (privado de Ian), con tres pantallas cada una.

| Dirección | Idea | Lo más difícil |
|---|---|---|
| **Mesa** | Cada persona que dijo que sí ya tiene su silla en la mesa | Que el dibujo sirva con 3, 8 o 20 personas y con fiestas sin carne asada |
| **Cartel** | El chat se convierte en un póster con letras enormes | Que los títulos largos quepan. Se programó y se quitó al elegir la mesa en 3D |
| **Globo** | El mensaje que cerró el plan crece hasta ser el evento | Que el globo crezca con textos de otro largo |

## Dirección elegida: Mesa

**Idea.** El evento es una mesa puesta, en 3D, vista desde arriba. Cada persona que dijo que sí está sentada y voltea a verte. Siempre queda una silla libre para quien abre el enlace: "Tu lugar". El detalle está en [mesa-3d.md](mesa-3d.md).

**Ambiente.** El tipo de fiesta cambia la luz, la comida y los colores de la página. La app, antes de que haya evento, usa el de día. Los colores están en [components/mesa/hoja.module.css](../components/mesa/hoja.module.css); no salen de `primary` ni `accent`.

| | Día | Noche | Velas |
|---|---|---|---|
| Hoja de texto | `#FFF8EA` | `#22184A` | `#FBF6EC` |
| Texto | `#2A1410` | `#FFF3DF` | `#33201A` |
| Botón principal | `#B3261E` | `#FFC145` | `#33201A` |

**Letra.** Alegreya Sans: 900 en títulos, 800 en fecha, nombres y botones, 400 y 500 en texto. En las fiestas elegantes el título va en Alegreya 700.

**Esquinas.** Lo que se toca, 12 px. Lo que solo se lee, como las fichas con nombres, 4 px. El botón principal tiene canto y se hunde al tocarlo.

**Cuántos caben.** Hasta 10 personas sentadas. Si van más, una ficha dice cuántas faltan ("y 4 más").

**Animación.** Un momento principal por pantalla, la respuesta de los botones y la luz, que se mueve muy despacio. Nada más.

**Piezas.** Las fotos están en `public/mesa` y se hacen con [arte/mesa-3d](../arte/mesa-3d). Las acomoda [components/mesa/escena.tsx](../components/mesa/escena.tsx).

También están aprobados el panel y las respuestas del invitado: [mesa-respuestas-y-panel.md](mesa-respuestas-y-panel.md).

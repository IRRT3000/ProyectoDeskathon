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
- [ ] La página del evento aguanta cualquier par de colores que mande el agente Diseñador (`primary`, `accent`).
- [ ] Una animación con propósito por pantalla como máximo, y ninguna si el celular pide menos movimiento.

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
| **Cartel** | El chat se convierte en un póster con letras enormes | Que los títulos largos quepan. Ya está programado para la página del evento |
| **Globo** | El mensaje que cerró el plan crece hasta ser el evento | Que el globo crezca con textos de otro largo |

## Dirección elegida: Mesa

**Idea.** El evento es una mesa con mantel de hule vista desde arriba. Cada persona que dijo que sí está sentada. Siempre queda una silla libre para quien abre el enlace: "Tu lugar".

| Color | Uso |
|---|---|
| `#9AD3C6` verde agua | Piso: fondo de la app y de la mesa |
| `#12332E` tinta | Texto, bordes de campos y opción elegida |
| `#FFFFFF` | Sillas, platos, orilla del mantel y hojas de texto |
| `#B8124F` rosa mexicano | Botón principal de la app |
| `#FFC72C` amarillo hule | Mantel mientras el evento no tiene colores propios |
| `primary` y `accent` del evento | Mantel y botón / flores. El texto del botón va en blanco o tinta, el que más contraste |

**Letra.** Alegreya Sans: 900 en títulos, 800 en fecha, nombres y botones, 400 y 500 en texto.

**Esquinas.** Lo que se toca es redondo como plato; lo que se lee o se escribe es cuadrado como mantel.

**Cuántos caben.** Se dibujan hasta 10 personas. Si van más, un plato dice cuántas faltan ("+4"). Si van pocas, la mesa se hace corta.

**Qué hay al centro.** Sale del `emoji` del evento: 🔥 asador, 🎂 pastel, cualquier otro botana. El contrato no cambia.

**Animación.** Solo una: al confirmar, la silla libre se acerca a la mesa.

**Cartel** se queda como el estilo "fiesta" de la página del evento, que ya está programado. Mesa es la app y el estilo "casual". La carne asada del video usa Mesa.

**Dibujos.** Todas las pantallas están en la página "Mesa (elegida)" del lienzo. Las piezas (silla, personas, mantel, centro de mesa) están en [components/mesa/kit.mjs](../components/mesa/kit.mjs).

También están aprobados el panel y las respuestas del invitado: [mesa-respuestas-y-panel.md](mesa-respuestas-y-panel.md).

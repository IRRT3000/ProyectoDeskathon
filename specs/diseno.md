# Diseño de EVENTO.AI

**Estado:** Por aprobar (falta elegir la dirección)
**Responsable:** Ian

Manda sobre cómo se ve todo. Cada pantalla sigue teniendo su propia spec, que dice qué hace.

## Para quién y para qué

Para quien siempre termina organizando. Está en un grupo de WhatsApp, con el celular en la mano, y quiere dejar de repetir a qué hora es. Sus invitados abren un enlace, casi siempre en la calle, y quieren saber cuándo, dónde y quién va.

Lo que nadie más tiene y el diseño debe enseñar: **un chat desordenado se convierte en un evento, y las personas que ya dijeron que sí entran solas.**

## Cómo diseñamos

1. **Dirección.** Se comparan opciones en el lienzo de Claude, fuera del código. Se elige una.
2. **Pantalla.** Cada pantalla nueva se dibuja ahí antes de programarse, con los datos de `lib/datos-falsos.ts`.
3. **Cambios.** Ian pide cambios sobre el dibujo las veces que haga falta. No se toca el código.
4. **Aprobado.** Con el "aprobado" de Ian, la spec de la tarea enlaza el dibujo y se programa igual.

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

En las tres falta: confirmar que las 5 son de la tarde, y dibujar cargando, error y título largo.

## Dirección elegida

Pendiente. Al elegirla se escriben aquí colores, letras, esquinas e idea, y se borra esta línea.

# mesa-3d: La mesa en 3D

**Estado:** Programada. Falta probarla en un celular real
**Responsable:** Ian

## Qué hace

Cambia la mesa dibujada por una mesa en 3D, con luz, sombras y materiales. La gente voltea a verte y hay una silla esperándote. El ambiente depende del tipo de fiesta que detectan los agentes:

| Lo que elige el Diseñador | Ambiente |
|---|---|
| `template: elegante` | Cena con velas: flores, copas y mantel claro |
| `emoji` de pastel o globos (🎂 🍰 🧁 🎈 🥳) | Cumpleaños de noche: pastel, focos y confeti |
| `template: casual`, o `emoji` 🔥 | Carne asada de día: asador, humo y sombra de hojas |
| Cualquier otra `fiesta` | La misma noche, con ponche en lugar de pastel |

Se revisa en ese orden.

Las imágenes se hacen una sola vez en Blender con nuestro propio código. En el celular solo se mueven imágenes: no carga nada en 3D ni usa piezas de otros.

Reemplaza a **ian-6** (estilos elegante y casual).

## Un momento por pantalla

- **Inicio:** los mensajes del chat vuelan y se convierten en personas sentadas.
- **Los agentes trabajando:** la misma escena, con los nombres reales.
- **Página del evento:** la cámara se aleja hasta tu silla vacía.
- **Al confirmar:** tu silla entra, te sientas, llega tu plato y la mesa brinca.

Los botones responden al toque y la luz se mueve despacio. Nada más.

## Listo cuando

- [x] La página del evento se ve como la muestra en los tres ambientes
- [x] Al confirmar pasa lo mismo que en la muestra, y "tal vez", "no puedo", lleno y cerrado siguen funcionando
- [x] El inicio muestra el chat que se vuelve mesa
- [x] Mientras trabajan los agentes, se sientan las personas que de verdad encontró el Extractor
- [x] Con 0, 1, 7, 10 y más de 10 personas se entiende quién va y cuántos son
- [x] Nombres largos y grupos no se enciman
- [x] Con "reducir movimiento" aparece la escena final, sin animación
- [x] A 375 px como la muestra; a 320 px sin desbordarse, con el botón siempre a la vista
- [x] Las imágenes de una página pesan menos de 600 KB
- [ ] Probado en un celular real

## Usa del contrato

`PublicEvent`, `design.template` y `design.emoji`. No cambia `lib/schema.ts`. Los colores de la página salen del ambiente, no de `design.primary`.

## Orden

1. Página del evento y confirmar (3 h)
2. Inicio (1.5 h)
3. Agentes trabajando (1 h)
4. Celular real y ajustes (0.5 h)

Si el viernes a las 2 p.m. no va en el paso 3, los agentes se quedan como están hoy.

## Nombres

El enlace público no enseña quién va, solo cuántos: `PublicEvent` no trae nombres. Los nombres se ven en el inicio, mientras trabajan los agentes y en el panel.

## No incluye

Cambiar los pasos para crear un evento, ni el panel (es ian-5, que después usará esta misma mesa). En la página del evento sí cambia algo, como en la muestra: el formulario se abre al tocar una respuesta.

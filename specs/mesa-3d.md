# mesa-3d: La mesa en 3D

**Estado:** Por aprobar
**Responsable:** Ian

## Qué hace

Cambia la mesa dibujada por una mesa en 3D, con luz, sombras y materiales. La gente voltea a verte y hay una silla esperándote. El ambiente depende del tipo de fiesta que detectan los agentes:

| Estilo que elige el Diseñador | Ambiente |
|---|---|
| `casual` | Carne asada de día: asador, humo y sombra de hojas |
| `fiesta` | Cumpleaños de noche: pastel, focos y confeti |
| `elegante` | Cena con velas: flores, copas y mantel claro |

Las imágenes se hacen una sola vez en Blender con nuestro propio código. En el celular solo se mueven imágenes: no carga nada en 3D ni usa piezas de otros.

Reemplaza a **ian-6** (estilos elegante y casual).

## Un momento por pantalla

- **Inicio:** los mensajes del chat vuelan y se convierten en personas sentadas.
- **Los agentes trabajando:** la misma escena, con los nombres reales.
- **Página del evento:** la cámara se aleja hasta tu silla vacía.
- **Al confirmar:** tu silla entra, te sientas, llega tu plato y la mesa brinca.

Los botones responden al toque y la luz se mueve despacio. Nada más.

## Listo cuando

- [ ] La página del evento se ve como la muestra en los tres ambientes
- [ ] Al confirmar pasa lo mismo que en la muestra, y "tal vez", "no puedo", lleno y cerrado siguen funcionando
- [ ] El inicio muestra el chat que se vuelve mesa
- [ ] Mientras trabajan los agentes, se sientan las personas que de verdad encontró el Extractor
- [ ] Con 0, 1, 7, 10 y más de 10 personas se entiende quién va y cuántos son
- [ ] Nombres largos y grupos no se enciman
- [ ] Con "reducir movimiento" aparece la escena final, sin animación
- [ ] A 375 px como la muestra; a 320 px sin desbordarse, con el botón siempre a la vista
- [ ] Las imágenes de una página pesan menos de 600 KB
- [ ] Probado en un celular real

## Usa del contrato

`PublicEvent` y `design.template`. No cambia `lib/schema.ts`. Los colores de la página salen del ambiente, no de `design.primary`.

## Orden

1. Página del evento y confirmar (3 h)
2. Inicio (1.5 h)
3. Agentes trabajando (1 h)
4. Celular real y ajustes (0.5 h)

Si el viernes a las 2 p.m. no va en el paso 3, los agentes se quedan como están hoy.

## No incluye

Cambiar textos o pasos de la app, ni el panel (es ian-5, que después usará esta misma mesa).

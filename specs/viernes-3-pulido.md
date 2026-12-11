# viernes-3-pulido: lo importante se ve sin bajar

**Estado:** Aprobada por Ian el viernes 11 a las 2:00 p.m.
**Responsable:** Ian
**Rama:** `viernes-3-pulido`, que sale de `viernes-2-datos-reales`.
**Mini demo aprobada:** https://claude.ai/artifact/9ZpcMGwpbkPmojYgRRGEFo (privada).

## Qué hace

Dos cambios de diseño que salieron de la ronda 5 de pruebas.

1. **Invitación.** Quien abre el enlace ve el título, la fecha, el lugar y cuántos van sin bajar. La barra de abajo ya no tapa nada. «Tal vez» y «No puedo» dejan de ser botones con borde y se vuelven un renglón discreto debajo de «Apartar mi lugar».
2. **Panel.** Cuando el organizador pregunta algo («¿cuántos van?»), la respuesta sale en letra normal y no parece regaño. La pregunta aparece citada en chico y el cuadro queda vacío. Debajo del cuadro hay dos ejemplos que se pueden tocar: «Cámbialo a las 7» y «Agrega dónde estacionarse». Al tocar uno se escribe en el cuadro.

Es pulido, no rediseño: la mesa en 3D, los muñecos, los colores, las letras y el orden de las pantallas se quedan.

## Listo cuando

**Invitación** (`components/evento/pagina-mesa.tsx`, `pagina-mesa.module.css` y, si hace falta, `components/mesa/hoja.module.css`)
- [ ] A 375 × 690 y a 375 × 667, el título, la fecha, el lugar y el conteo se ven enteros arriba de la barra en carne asada, boda, cumpleaños de noche y un título de unas 60 letras.
- [ ] Lo primero que cede es la escena, hasta un mínimo de unos 150 px. Si con eso no alcanza, el título baja de tamaño.
- [ ] La escena nunca corta personas: si se ven 8 en el conteo, se ven 8 en la mesa. «Tu lugar» queda arriba del borde de la hoja.
- [ ] «Tal vez» y «No puedo» van en un renglón dentro de la barra, con el estilo de enlace que ya existe, sin punto entre los dos y con al menos 44 px de alto para tocar.
- [ ] En lugar de la raya, la hoja se desvanece detrás de la barra, también en los ambientes noche y gala.
- [ ] La barra deja espacio para la rayita del iPhone: `padding-bottom: max(0.75rem, env(safe-area-inset-bottom))`.
- [ ] A 320 px de ancho nada se corta ni se encima.

**Panel** (`components/panel/cambio.tsx`, `panel.tsx` y `panel.module.css`)
- [ ] La respuesta a una pregunta va en letra de unos 1.25 rem y peso 500, como párrafo y con `role="status"`, no como título.
- [ ] Arriba va la pregunta citada en chico y con color suave.
- [ ] Después de preguntar, el cuadro queda vacío.
- [ ] Los ejemplos se esconden mientras hay texto en el cuadro y vuelven si queda vacío.
- [ ] Los dos ejemplos caben completos en una fila a 375 px y miden al menos 44 px de alto. Se ven en reposo y después de una respuesta.
- [ ] Al tocar un ejemplo se escribe en el cuadro y el cursor queda listo; no se envía solo.
- [ ] Con los ejemplos, la hoja del panel en reposo deja abajo el espacio de la barra: «Compartir por WhatsApp» y «Ver la invitación» se ven completos.

**Para los dos**
- [ ] `npm test`, `npm run lint` y `npm run build` sin errores.
- [ ] Revisado en el Android emulado y a 375, 320 y 667 px, comparado con la mini demo.
- [ ] Un revisor que no programó el cambio lo compara con la demo y sus defectos «debe» se arreglan.

## Usa del contrato

Nada nuevo. `PublicEvent` y `ChatResponse` de `lib/schema.ts` tal como están.

## No incluye

- Cambios en `lib`, `app/api`, `supabase` o `deska-panel`.
- Que «¿quién va?» mencione a los de «tal vez» y «no puede»: es de Ricardo y está en sus notas.
- Mover la mesa de la boda antes de publicar, apuntarse en «Qué llevar» y otras funciones nuevas.

## Dudas

Ninguna. Ian decidió:
- Los ejemplos del panel se esconden mientras escribes y vuelven si el cuadro queda vacío.
- Entra aunque se termine después de las 5:00 p.m., porque es pulido de algo que ya existe.

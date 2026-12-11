# Notas para Ricardo

Pendientes del backend que salieron de probar las pantallas. Los escribe el equipo de Ian; tú decides cómo hacerlos. La lista grande que ya te mandó Ian en privado sigue vigente.

## Buenas noticias

- El jueves en la noche unimos tu rama `extractor` con las pantallas en una copia de prueba (rama `prueba-api`), con Claude Sonnet 5.5 y una base simulada. **Funcionó de principio a fin:** captura, preguntas, publicar, panel y "cámbialo a las 6". Leer la captura tardó 9 segundos.
- **Ya no hagas el calendario.** `GET /api/events/{slug}/ics` sobra: la página arma el archivo en `/e/{slug}/calendario`.

## Para conectar

1. Las pantallas ya hablan con tus rutas. En desarrollo usan datos de ejemplo; con `NEXT_PUBLIC_DATOS=reales` en `.env.local` usan las tuyas. En Vercel usan las tuyas siempre.
2. En `app/e/[slug]/datos.ts`, `buscarEvento` debe llamar a tu `obtenerEventoPorSlug`. El cambio ya está hecho en la rama `prueba-api`.
3. En Vercel: `maxDuration` de al menos 120 segundos en `intake`, `publish` y `chat`. La pantalla espera 120.

## Vistos con datos reales

| Qué pasó | Qué conviene |
|---|---|
| La carne asada salió con plantilla `fiesta` y sin 🔥 | `casual` y 🔥 para carne asada. La pantalla ya lo cubre por el nombre del evento |
| Al pedir "cámbialo a las 6", `changes` trajo también "Diseño: fiesta → fiesta" | Solo mandar lo que de verdad cambió. La pantalla ya lo esconde |
| La descripción decía "a las 5:00 p.m." y se quedó así después del cambio | Que ni la descripción ni los textos del Diseñador repitan fecha, hora ni lugar: la página ya los muestra |
| La bitácora dice "Actualicé tu evento (time, bring_items, design)" y "colores #B3261E y #F2A900" | Frases normales: "Cambié la hora a las 6:00 p.m." |
| El Verificador escribe "Faltan 2 datos por confirmar" y enseguida "Revisé el borrador y dejé preguntas" | Basta con la primera |
| `place_name` fue "El parque" aunque la dirección ya decía cuál | Dejarlo en `null` cuando es un nombre genérico. La pantalla ya no lo repite |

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

## De la primera prueba con usuarios

- La frase con la que el Extractor termina debería contar igual que la pantalla. "6 personas que ya contestaron" incluye a quien dijo tal vez o no, y junto a "Ya van 7" confunde. Mejor: "Encontré una carne asada: van 7, 1 tal vez y 1 no puede".
- Cuando la hora es dudosa, la segunda opción puede salir como "No, 5:00 a.m.". Para una fiesta casi nunca tiene sentido, y la pantalla ya ofrece "Elegir otra hora". Conviene mandar solo "Sí, 5:00 p.m." cuando la otra hora cae de madrugada.
- Que el texto del Diseñador siempre hable del evento real: una boda no puede decir "Se prende el carbón". Eso se vio solo en los ejemplos, pero vale la pena probar una boda y un cumpleaños con datos reales.
- Guardar el lugar tal como lo escribe el organizador, sin agregarle ciudad ni estado. Hoy ya es así: solo hay que conservarlo.

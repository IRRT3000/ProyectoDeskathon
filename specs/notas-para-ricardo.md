# Notas para Ricardo

Pendientes del backend que salieron de probar las pantallas. Los escribe el equipo de Ian; tú decides cómo hacerlos. La lista grande que ya te mandó Ian en privado sigue vigente.

## Lo más importante: regresa a Sonnet 5.5

Tu subida de las 11:43 p.m. (3b92ea1) también ya está unida en `prueba-api`: 86 pruebas en verde y todo funciona. Pero ahí el modelo principal pasó a Sonnet 4.6, que es anterior y cuesta más. Comparamos los dos con tu código, el viernes en la madrugada:

| | Sonnet 4.6 | Sonnet 5.5 |
|---|---|---|
| Leer la captura | 8.7 s | **4.5 s** |
| Publicar | 9.2 s | **7.7 s** |
| "Cámbialo a las 6" | 8.2 s | **3.1 s** |
| Precio por millón de tokens (entra / sale) | 3 / 15 dólares | **2 / 10 dólares** |

Los dos acertaron igual: fecha, hora, 6 personas y la dirección vacía. Es una sola corrida de cada uno, pero los tres pasos salieron más rápidos. No hay que tocar código: basta con `ANTHROPIC_MODEL=claude-sonnet-5-5` en `.env.local` y en Vercel. Mejor todavía, cambia el valor de fábrica en `lib/modelos.ts`, para que no dependa de acordarse.

Si lo cambiaste porque 5.5 te dio error, avísanos con el mensaje: con la llave de Ian funcionó sin fallas.

## Buenas noticias

- **Tu subida 8be0254 quedó muy bien.** El jueves a las 11:45 p.m. la unimos con las pantallas en la rama `prueba-api`: sin conflictos, 86 pruebas en verde y el recorrido completo con Claude Sonnet 5.5 y una base simulada. Leer la captura tarda 3.3 segundos (antes 9), publicar 2.9 y "cámbialo a las 6" 4.6.
- Ya se arregló: los cambios repetidos en `changes`, el estilo de la carne asada (`casual`), la descripción sin hora, el doble mensaje del Verificador y el lugar genérico.
- **Ya no hagas el calendario.** `GET /api/events/{slug}/ics` sobra: la página arma el archivo en `/e/{slug}/calendario`.

## Para conectar

1. Las pantallas ya hablan con tus rutas. En desarrollo usan datos de ejemplo; con `NEXT_PUBLIC_DATOS=reales` en `.env.local` usan las tuyas. En Vercel usan las tuyas siempre.
2. En `app/e/[slug]/datos.ts`, `buscarEvento` debe llamar a tu `obtenerEventoPorSlug`. El cambio ya está hecho en la rama `prueba-api`.
3. En Vercel: `maxDuration` de al menos 120 segundos en `intake`, `publish` y `chat`. La pantalla espera 120.

## Lo que falta pulir (visto con tu última versión)

| Qué se ve | Qué conviene |
|---|---|
| El enlace sale como `/e/evento-672da133398d`, y eso es lo que ve la gente en WhatsApp | Ponerle el nombre al publicar: `/e/carne-asada-k7m2`. La pantalla usa el `slug` que devuelve `publish`, así que puede cambiar ahí sin tocar nada más |
| El Diseñador dice "Estilo casual con colores #B33A1B y #FFD166" | Con palabras: "Estilo casual, en rojo carbón y amarillo". Sale en grande mientras se publica y en el video |
| El Anfitrión dice "Cambié Hora: 6:00 p.m., Qué llevar: Una silla, Un refresco" | "Cambié la hora a las 6:00 p.m. y qué llevar" |
| El mensaje para el grupo dice "6:00 PM" | "6:00 p.m.", como en el resto de la app |

## De la primera prueba con usuarios

- La frase con la que el Extractor termina debería contar igual que la pantalla. "6 personas que ya contestaron" incluye a quien dijo tal vez o no, y junto a "Ya van 7" confunde. Mejor: "Encontré una carne asada: van 7, 1 tal vez y 1 no puede".
- Cuando la hora es dudosa, la segunda opción puede salir como "No, 5:00 a.m.". Para una fiesta casi nunca tiene sentido, y la pantalla ya ofrece "Elegir otra hora". Conviene mandar solo "Sí, 5:00 p.m." cuando la otra hora cae de madrugada.
- Que el texto del Diseñador siempre hable del evento real: una boda no puede decir "Se prende el carbón". Eso se vio solo en los ejemplos, pero vale la pena probar una boda y un cumpleaños con datos reales.
- Guardar el lugar tal como lo escribe el organizador, sin agregarle ciudad ni estado. Hoy ya es así: solo hay que conservarlo.

## De la segunda prueba con usuarios

- **La invitación abierta ahora pregunta cada 5 segundos** a `GET /api/events/{slug}`, solo mientras está a la vista. Así la hora cambia sola en el celular del invitado cuando pides "cámbialo a las 6". Ya funciona con tu ruta tal como está; solo conviene que siga siendo ligera, sin caché y sin tope por IP, porque el día del demo varios celulares pueden salir con la misma.
- **El regreso del Verificador ahora se ve mucho más:** una flecha roja hacia el Diseñador durante 2.5 segundos. Que la frase tenga 70 letras como máximo.
- **Cuando el Diseñador corrige, que diga qué:** "Quité «esta noche»: es a las 5 de la tarde", en lugar de "Corregí el texto".
- Que la descripción no agregue nada que no se dijo en el chat, como "parrilla encendida" o un cupo.

## De la tercera prueba, ya con Claude de verdad

1. **Lo más importante: si cambia el lugar, la dirección de antes no se puede quedar.** Quedó "Terraza de Pau" con "Casa de Ian, Calle Roble 45": el mapa manda a la gente al lugar equivocado. Si no dan la dirección nueva, guarda el nombre nuevo también como dirección y pídela en `reply`. La pantalla ya avisa mientras tanto.
2. **Si piden varias cosas y una no se puede, que `reply` lo diga:** "Cambié la hora a las 9:00 p.m. No pude quitar a Memo: eso lo cambia él desde la invitación." Ahora esa frase sale siempre.
3. Si contestan la pregunta del lugar, el nombre genérico ya no sirve: "Casa del organizador" más "Casa de Ian, Calle Roble 45" salía repetido. Que el Extractor copie "mi casa" como lo dijeron.
4. Si el lugar ya tiene nombre propio, preguntar "¿Cuál es la dirección de Salón Los Arcos?" en vez de "¿En cuál?".
5. "Qué llevar" es solo para cosas. "Vestir de negro" y "No decirle nada a mamá" van en la descripción.
6. Las respuestas a preguntas, cortas y sin felicitar: "Faltan Dani y Pau. Memo dijo que tal vez. Para los 4 que van necesitas 4 sillas."
7. El Anfitrión no recuerda el mensaje anterior. Si necesita una aclaración, que pida el cambio completo: "Escríbelo así: pásalo al domingo 20 a las 5".
8. El aviso y la descripción, como si los escribiera alguien del grupo: "en mi casa", no "en casa del anfitrión"; "mi mamá", no "mamá del organizador".
9. La frase del regreso, con 70 letras como máximo, "texto" en lugar de "tagline" y un solo punto: sale en el video.
10. La pantalla ya tapa tres cosas, pero conviene quitarlas de origen: "No, 5:00 a.m." para una carne asada, los colores con código y "9:00 PM" o "20:00".

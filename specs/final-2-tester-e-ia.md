# final-2: tester que caza fallos y prueba la IA real

**Estado:** En curso. Ian la pidió el viernes a las 7:30 p.m.; falta que apruebe esta hoja
**Responsable:** Orquestador (tester Opus), en la rama `cazar-fallos`, que sale de bbdc428

## Qué hace

Un tester usa la app como lo haría alguien que quiere romperla, a 375 y 320 px, y corre los agentes con la API real en ocho chats distintos. Arregla los fallos claros de las pantallas y deja anotados los del backend para Ricardo.

## Listo cuando

**IA** (tope de 3 dólares)
- [ ] La captura de la carne asada acierta fecha, hora y las 6 personas, y pregunta cuál parque
- [ ] Peda, cumpleaños, posada y boda salen con su escena, y la bitácora dice «Elegí la escena de …»
- [ ] Una reta de fútbol no truena (hoy sale con la mesa de tacos; con el partido saldrá la cancha)
- [ ] Un chat sin fecha ni hora pregunta y no inventa; uno con dos horas distintas lo nota
- [ ] En el panel funcionan «cámbialo a las 6», «Beto lleva el hielo y Karla las tortillas» y «¿quién va?»

**Pantallas**
- [ ] Voy, Tal vez, No puedo, cambiar respuesta, lleno, cerrado y fiesta pasada funcionan
- [ ] Doble toque, recargar a la mitad, Atrás, un enlace que no existe, un título de 60 letras, emojis y un nombre vacío no rompen nada
- [ ] WhatsApp, calendario, mapa, clima, cuenta regresiva y la peda con 0, 1, 6 y 10 personas se ven bien
- [ ] Sin errores en la consola del navegador ni del servidor

**Para cerrar**
- [ ] Cada arreglo va en un commit chico, con prueba si se puede; `npm test`, `npm run lint` y `npm run build` sin errores; la rama está en GitHub
- [ ] Informe: tabla de la IA, fallos arreglados, fallos para Ricardo, ideas de mejora (sin programar) e ids de los eventos de prueba

## Usa del contrato

Nada nuevo. `lib/schema.ts` tal como está.

## No incluye

- Tocar `app/api`, `lib`, `supabase` o `deska-panel` (es de Ricardo).
- Rediseñar o meter funciones nuevas: las ideas van a la lista para que Ian decida.
- Cambiar `components/mesa/*` más de lo mínimo, porque ahí entra el partido.

## Dudas

Ninguna.

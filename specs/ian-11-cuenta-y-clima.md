# ian-11: Cuenta regresiva y clima del día

**Estado:** Cuenta regresiva hecha en la rama `ian-11-cuenta` (sin unir a main). Clima: falta la opinión de Ricardo.
**Responsable:** Ian. No toca el servidor ni `lib/schema.ts`.

## Qué hace

En la página del evento (`/e/...`), junto a la fecha, el invitado ve cuánto falta: "Faltan 3 días", "Es mañana", "¡Es hoy! a las 6:00 p.m.". Si la fiesta es en los próximos 16 días, también ve el clima de ese día: "Sábado 19: 24° y soleado". Si puede llover, la página le avisa: "Puede llover (60 %). Si es al aire libre, piensen en un toldo."

## Listo cuando

**Cuenta regresiva** (unos 20 minutos):
- [x] Usa el día de hoy en `America/Mexico_City`, nunca el del servidor
- [x] Dice "Faltan N días", "Es mañana", "¡Es hoy! a las …", "Ya empezó" o "Esta fiesta ya pasó", según la fecha y la hora
- [x] Si alguien deja la página abierta, cambia sola al pasar la medianoche y la hora de inicio
- [x] Se lee bien a 375 px y a 320 px

**Clima** (como 1 hora):
- [ ] Solo sale si faltan 16 días o menos y la fiesta todavía no pasa
- [ ] De la dirección toma solo la ciudad (por ejemplo "Zapopan" de "Parque Metropolitano, Zapopan, Jalisco"), la busca en Open-Meteo dentro de México y pide el pronóstico de ese día. No manda la calle ni el número
- [ ] Muestra la temperatura máxima, el cielo en palabras ("soleado", "nublado", "lluvia") y un dibujo sencillo
- [ ] Si la probabilidad de lluvia es de 40 % o más, sale el aviso de lluvia
- [ ] Si no encuentra la ciudad, no hay internet o el servicio falla, no aparece nada (sin errores en pantalla)
- [ ] Mientras carga no empuja el resto de la página
- [ ] La hoja "Cómo cuidamos tus datos" dice que el nombre de la ciudad se consulta en Open-Meteo

## Usa del contrato

`PublicEvent.date`, `time`, `end_time`, `address` y `ZONA_HORARIA`. Sin cambios en `lib/schema.ts`.

Open-Meteo es gratis, no pide llave y permite el uso no comercial. Se llama desde el celular del invitado: el servidor no cambia.

## No incluye

Clima en el panel del organizador, que la mesa 3D cambie si llueve, ni pronóstico por hora.

## Dudas

1. **Opinión de Ricardo** (ver el mensaje de abajo).
2. **Dibujo:** antes de programar, Ian ve una mini demo de la fecha con la cuenta y la tarjeta del clima.
3. **Hora:** el plan cerraba funciones nuevas a las 5 p.m. y el video va primero. La cuenta regresiva primero; el clima solo si sobra tiempo.

## Mensaje para Ricardo

> Ricardo, queremos agregar dos cosas solo en la página del evento, sin tocar tu backend: 1) cuenta regresiva ("Faltan 3 días", "¡Es hoy!"); 2) el clima del día con Open-Meteo (gratis, sin llave), que se consulta desde el celular del invitado y solo manda el nombre de la ciudad, no la calle. Preguntas: a) ¿Te parece bien o ves algún riesgo para la entrega? b) ¿El Extractor deja la ciudad al final de la dirección (por ejemplo "…, Zapopan, Jalisco")? Si casi nunca la deja, el clima casi nunca va a salir. c) ¿Prefieres que la búsqueda de la ciudad la haga el servidor al publicar? Eso cambiaría `lib/schema.ts` y te tocaría a ti, así que yo diría que no.

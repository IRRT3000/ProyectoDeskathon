# ian-11: Cuenta regresiva y clima del día

**Estado:** Hecha en la rama `ian-11-cuenta`, sin unir a main. Ricardo dio el visto bueno (solo frontend; esqueleto mientras carga; si falla, no se muestra nada).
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
- [x] Solo sale si faltan 16 días o menos y la fiesta todavía no pasa
- [x] De la dirección toma solo la ciudad (por ejemplo "Zapopan" de "Parque Metropolitano, Zapopan, Jalisco"), la busca en Open-Meteo dentro de México y pide el pronóstico de ese día. No manda la calle ni el número
- [x] Muestra la temperatura máxima, el cielo en palabras ("soleado", "nublado", "lluvia") y un dibujo sencillo
- [x] Si la probabilidad de lluvia es de 40 % o más, o el cielo dice lluvia, sale el aviso de lluvia
- [x] Si no encuentra la ciudad, no hay internet o el servicio falla, no aparece nada (sin errores en pantalla)
- [x] Mientras carga no empuja el resto de la página
- [x] La hoja "Cómo cuidamos tus datos" dice que el nombre de la ciudad se consulta en Open-Meteo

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

> Comprobado el 11 dic en el navegador de Claude a 375 y 320 px con el evento de ejemplo (Zapopan, 19 dic): salió "Faltan 8 días" y el clima real de Open-Meteo ("22° y con lluvia") con el aviso del toldo. Las fallas (sin internet, error 500, ciudad no encontrada, dirección sin coma) están probadas en `clima.test.ts`. "¡Es hoy!" y "ya pasó" se probaron con pruebas y viendo sus colores.

> Ronda de usuarios simulados (11 dic, noche): invitada mayor, organizador y diseñadora, con un filtro final. Se arreglaron 14 problemas reales: ciudades con acento (Mérida, Querétaro), homónimos (se usa la ciudad grande y el estado de la dirección), "Monterrey, N.L.", calles sin número, hora de la fiesta en vez de la máxima del día ("despejado" de noche), llovizna, día del pronóstico en la ficha ("Sáb · 24°"), aviso distinto para invitado (paraguas) y organizador (toldo), "¡Es hoy!" más discreto, sin hora de fin se supone que sigue hasta las 5 a.m., y al pasar la fiesta ya no salen los botones para apartar lugar.

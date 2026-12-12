# viernes-7-partido: la reta en la cancha, sin mesa

**Estado:** Aprobada por Ian el viernes 11 en la noche, después de la revisión del equipo de diseño
**Responsable:** Ian (todo lo de pantallas, en esta sesión) y Ricardo (el Diseñador)

## Qué hace

Si el chat es para jugar fútbol («la reta del sábado», «una cascarita», «fut 7»), la página del evento sale en una cancha de barrio al atardecer, no en una mesa. Quienes ya dijeron que sí están jugando: uno patea el balón, el portero espera y otros corren. Antes de que confirmes, un balón te espera en la orilla con la ficha «Tu lugar». Al apartar tu lugar, el balón rueda hasta tus pies, apareces saludando y todos brincan una vez.

Parte de la mini demo aprobada (`arte/mesa-3d/demo-partido`), pero con un **acercamiento** a media cancha, porque la página solo enseña la franja de la mesa.

## Cómo se ve

- **Encuadre:** la misma cámara y el mismo recorte que las mesas. Lo importante (los 10 lugares con su ficha, la portería, la hielera y el perro) va en la franja que siempre se ve: x de −1.0 a 1.2 e y de 0.02 a 2.66. Abajo, de y −0.31 a 0.02, solo van el balón que te espera y tú. La gente sale **del mismo tamaño que en las mesas**: se ven las caras. De pie, la cabeza queda 1 m arriba de los pies.
- **Lo que dice «cancha»:** una portería chica con red al fondo, rayas de cal gastadas en el pasto y tierra donde más se juega.
- **Lo que dice «convivio»:** la hielera roja con caguamas y el garrafón, abajo a la derecha, y un **perro callejero** color canela echado en la orilla.
- **10 lugares en orden de llegada.** Con poca gente ya se entiende que es un partido: el 1.º patea el balón al centro, el 2.º es el portero y el 3.º corre hacia el balón. La izquierda es el equipo de petos naranjas y la derecha, el de playeras de colores. Los de abajo voltean a verte, como en las mesas.
- **Tú:** abajo al centro, de espaldas y saludando, con la playera de rayas de las mesas y el balón quieto a tus pies.
- **Animación:** la de las mesas. La cámara se aleja al abrir desde el balón del centro. Al confirmar, el balón rueda (la tira de 12 cuadros que hoy usa la silla), entras tú y todos brincan una vez. Nadie se mueve en bucle. Si el celular pide menos movimiento, aparece la escena final.
- **Colores de la hoja:** hoja `#13301D`, texto `#F4F1E8`, texto suave `#BFD6B6`, botón `#FF6A1F` con canto `#B3430C` y letra `#1A1206`, línea `#2A5134`, borde `#7FA383`, aviso `#FFB3C1`, piso del verde del pasto y modo oscuro. La orilla de la hoja y de «Cómo llegar» es una raya de cal, no las ondas del mantel. El mapa, la lluvia y el aviso usan los arreglos de noche, y la ficha «Hoy» va en `#FF8A4C`. Todos pasan 4.5:1. La letra es la de la app.
- **Panel del organizador:** quien lo dijo en el chat pero no ha confirmado sale a media opacidad, con su ficha «sin confirmar». Cuando confirma, se ve completo y todos brincan. No hay platos.
- **Más de 10:** la ficha dice «y N más en la banca».
- **Foto del enlace** (WhatsApp): la cancha vista desde la banda, 1200 × 630.

### Textos

| Dónde | Texto |
|---|---|
| Escena, te espera | «Una cancha con N personas jugando y un balón que te espera: tu lugar» |
| Escena, vacía | «Una cancha vacía y un balón que te espera: tu lugar» |
| Escena, tal vez | «Una cancha con N personas jugando y tu balón, en tal vez» |
| Escena, confirmaste | «Una cancha con N personas jugando y tú, saludando» |
| Escena, sin lugar | «Una cancha con N personas jugando» |
| Panel | «Jugando, porque ya confirmaron: …», «Transparentes, porque están sin confirmar: …», «La cancha, sin nadie» y «Cada persona que diga que sí entra a la cancha.» |
| Foto del enlace | «Una cancha de barrio con gente jugando y un balón para ti» |

Los botones no cambian: «Apartar mi lugar», «Tal vez», «No puedo» y «Cambiar mi respuesta».

## Cada estado en la cancha

- **Apartar mi lugar:** el balón rueda a tus pies, apareces con la ficha «Tú» y todos brincan.
- **Tal vez:** el balón sigue esperando, con la ficha «Tal vez».
- **No puedo, lleno y cerrado:** no hay balón ni ficha, y se ven enteros la hielera y el perro.
- **20 confirmados:** 10 en la cancha y «y 10 más en la banca» se lee completo a 320 px.
- **Título de 60 letras a 375 × 667:** se ven la portería, el balón que te espera y el botón.
- **Cargando con señal lenta:** la escena es verde pasto mientras llega la foto.

## Listo cuando

- [ ] Un chat de «reta del sábado» da la escena de partido, elegida por el Diseñador, y se lee en la bitácora
- [ ] Con 0, 1, 3, 8, 10 y 20 confirmados se entiende que es un partido, a 375 × 667 y a 320 × 568, con el botón a la vista
- [ ] Los estados de arriba funcionan en la cancha
- [ ] El panel enseña a quien falta confirmar, y las fichas con nombre no se enciman
- [ ] El enlace por WhatsApp llega con la foto de la cancha
- [ ] Día, noche, gala, la peda, la portada y «trabajando» se ven idénticos a antes (fotos a 375 px antes y después)
- [ ] Una página con 10 personas pesa menos de 600 KB
- [ ] `npm test`, `npm run lint` y `npm run build` sin errores en cada paso. Probado en el Android

## Para Ricardo (unos 30 min)

En el Diseñador y el Verificador, «partido» es jugar: reta, cascarita, cancha, fut 7, futbolito, fut rápido, torneo y jugar fútbol. Si hablan de otro juego (básquet, FIFA, dominó, pádel), no es partido. Ver la final o el clásico en la tele ya no da la cancha: sale peda si hay cheves, o la mesa de día. Una «reta con caguamas» sigue siendo partido. Respaldo: título «Se arma la reta» y frase «Aparta tu lugar y nos vemos en la cancha.» Se cambian las pruebas de `disenador.test.ts`.

## Orden y tiempos

El partido va en su propia rama, que sale de la de la peda. La peda se publica primero y el partido no la frena.

1. **Blender (2.5 h):** `partido.py` con la cámara de las mesas a 400 px por metro. Deja en `sal/partido` el fondo, los 130 recortes (13 personas × 10 lugares), la tira del balón, «tú», la foto del enlace y las medidas con el formato que espera `empacar.py`. Antes de sacar todo, se revisa una sola imagen.
2. **Código, al mismo tiempo (2 h):** la escena y el panel aceptan, solo si la escena lo trae, una imagen por lugar, sin platos, el orden por altura y las fichas en sus propios puntos. Colores, textos y las caras del panel (copiadas de día). Las pruebas revisan que existan las 130 imágenes.
3. **Empacar y conectar (0.5 h):** se empaca el partido y, en un solo cambio, «partido» entra al código. Antes de eso, el partido sigue saliendo con la mesa de tacos.
4. **Pruebas (1 h):** a 375 y 320 px, todos los estados y en el Android.

**Hora límite: 1:00 a.m.** (decisión de Ian). A esa hora se arma la rama `final` con lo que esté listo. Si el partido no pasa todas sus pruebas, se queda fuera y sale con la mesa de tacos, como hoy. No se une a main desde aquí: se sube `viernes-7-partido` y el orquestador la une después del «Sí, únela» de Ian.

## No incluye

- Una escena aparte para ver la final en la tele.
- Animaciones en bucle (correr en su lugar, el perro moviendo la cola).
- La toma del video.

## Dudas

Ninguna. Ian ya decidió el encuadre (acercamiento), qué es «partido» (jugar la reta), qué pasa al confirmar (el balón rueda) y el detalle extra (el perro).

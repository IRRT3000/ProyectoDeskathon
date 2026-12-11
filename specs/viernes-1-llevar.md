# viernes-1: «Te toca llevar» y cinco arreglos

**Estado:** Aprobada. Ian eligió la función el viernes a las 11:50 a.m., después de ver la lista de los tres usuarios
**Responsable:** Ian. Si a las 4:00 p.m. la función no sale bien, se unen solo los arreglos.

## Qué hace

Quien organiza escribe «Beto lleva el hielo y Karla las tortillas». El Anfitrión lo guarda, el panel enseña quién lleva qué y, en su celular, Karla ve «Te toca llevar: tortillas». Además se arreglan cinco cosas que encontraron los usuarios.

## Listo cuando

**Te toca llevar**
- [x] El panel tiene «Quién lleva qué» con cada cosa y su nombre. Lo que no tiene nombre dice «Todos»
- [x] «Repartir» abre la barra de siempre, con un ejemplo hecho con sus invitados
- [x] Quien confirmó o dijo tal vez ve su tarjeta en la invitación. Si ya la tenía abierta, aparece sola
- [x] «karla» y «Karla Pérez» reciben lo de «Karla». «Ana» no recibe lo de «Mariana»
- [x] «Refresco (2 litros)» no se confunde con una persona
- [x] El aviso para WhatsApp dice quién lleva qué
- [ ] Con el Anfitrión real sale bien 3 de 3 veces (cuando Ricardo conecte su parte)

**Arreglos**
- [x] «Recordarles» se ve sin deslizar y baja al mensaje. También sale después de preguntar quién falta
- [x] Si cambia el lugar y no la dirección, un botón deja escribirla ahí mismo
- [x] Al apartar lugar, el contador de personas se ve completo a 375 x 690
- [x] Pasar de «Voy» a «No puedo» y regresar conserva los acompañantes
- [x] Quien dijo «Tal vez» sigue viendo cómo llegar y qué llevar

## Usa del contrato

`bring_items`, sin cambiarlo: el nombre va al final, entre paréntesis. «Hielo (Beto)».

## Decidido

- En la invitación se ve el nombre de quien lleva algo. Es la única excepción a «la página pública no enseña nombres» y solo pasa si quien organiza lo reparte. Aprobado por Ian.
- La app sabe quién es cada quien por el nombre que escribe al confirmar. Si se pone otro («Roberto» en lugar de «Beto»), no ve su tarjeta, pero sí la lista completa con nombres.
- Diseño aprobado por Ian en la mini demo: https://claude.ai/artifact/XFZ3FavWe3nj2f9T7w7PBt

## No incluye

Que el invitado elija su cosa: la confirmación no tiene dónde guardarlo. Recordatorios automáticos.

## Para Ricardo

Una línea en las instrucciones del Anfitrión, donde habla de `bring_items`: «Si dicen quién lleva algo, escribe el nombre al final entre paréntesis: "Hielo (Beto)". Si lo llevan varios: "Hielo (Beto y Karla)". Si esa cosa ya estaba en la lista, cámbiala en lugar de repetirla. Entre paréntesis solo van nombres de personas, escritos como en la lista de invitados; los detalles van sin paréntesis».

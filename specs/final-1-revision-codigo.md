# final-1: revisión de código, qué puede fallar

**Estado:** En curso. Ian la pidió el viernes a las 7:30 p.m.; falta que apruebe esta hoja
**Responsable:** Orquestador (revisor Opus que no programó nada de esto)

## Qué hace

Un revisor lee lo nuevo que va a entrar a `main` (lo de Ricardo con `escena`, la peda y, cuando esté, el partido) y los caminos clave de la app. Busca lo que puede romper el demo o la prueba del jurado, no gustos ni estilo. No edita nada: entrega una lista.

## Listo cuando

- [ ] Hay una lista de máximo 15 hallazgos, de más a menos grave, cada uno con archivo y línea, cómo se reproduce, qué tan grave es, de quién es (Ian o Ricardo) y el arreglo sugerido
- [ ] Cada hallazgo está comprobado en el código real; lo que no se pudo comprobar dice «posible»
- [ ] Revisó: eventos sin `escena` o con una escena sin dibujo, imágenes que falten, que el Verificador no deje el evento en bucle o a medias, qué pasa si Claude falla o tarda, validaciones, fechas en America/Mexico_City, cupo lleno y doble toque, y que el token del panel nunca salga en la invitación
- [ ] Los hallazgos graves de Ian pasan al tester (final-2) y los de Ricardo, a la lista para Ian
- [ ] Cuando el partido esté listo, se revisa también su cambio, antes de final-4

## Usa del contrato

`lib/schema.ts` tal como está en bbdc428 (`Design.escena` opcional).

## No incluye

- Arreglar: eso lo hacen el tester (lo de Ian) y Ricardo (lo suyo).
- Estilo, nombres o código que funciona pero se podría escribir mejor.

## Dudas

Ninguna.

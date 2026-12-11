# ian-9: Conectar las pantallas con la API

**Estado:** Aprobada por el revisor de la noche (ver [noche.md](noche.md))
**Responsable:** Ian. Las rutas son de Ricardo y no se tocan aquí.

## Qué hace

Las pantallas dejan de usar datos de ejemplo y hablan con las rutas de Ricardo. Queda listo antes de que él termine, para que el viernes solo haya que unir y probar.

## Listo cuando

- [ ] La versión publicada usa datos reales. Los de ejemplo no viajan al celular de nadie, salvo que se pida con `NEXT_PUBLIC_DATOS=ejemplos` (plan B para el demo)
- [ ] En la computadora de cada quien se siguen viendo los de ejemplo, y con `NEXT_PUBLIC_DATOS=reales` en `.env.local` se prueban los reales
- [ ] Al leer el plan y al publicar, los pasos de los agentes salen en vivo y de uno en uno, aunque lleguen juntos. Un regreso del Verificador siempre se alcanza a ver
- [ ] Los invitados se sientan hasta que el Extractor termina
- [ ] Los errores de la API se muestran con su frase. Sin conexión o si tarda demasiado, se puede intentar otra vez
- [ ] Cancelar detiene las consultas
- [ ] Probado de principio a fin con las rutas de Ricardo y una base simulada

## Usa del contrato

Todas las rutas de la tabla "Contrato compartido" de [PLAN.md](../PLAN.md), menos `ics`, que ya hace la página ([ian-7](ian-7-mapa-whatsapp-calendario.md)).

## Para probarlo el viernes

1. Unir la rama de Ricardo.
2. En `.env.local`: las llaves que ya están en `.env.example` y `NEXT_PUBLIC_DATOS=reales`.
3. Crear un evento con `pruebas/chat-carne-asada.png`, contestar, publicar, confirmar desde otro celular y pedir un cambio en el panel.

## No incluye

Cambios a las rutas, a la base ni a `lib/schema.ts`.

## Dudas

Ninguna.

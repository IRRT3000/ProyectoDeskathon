# final-5: pulido el resto de la noche

**Estado:** Aprobada por Ian el viernes 11 en la noche
**Responsable:** Orquestador, de las 2:00 a las 8:00 a.m.

## Qué hace

Cuando el video ya tiene lo que necesita, se siguen haciendo rondas cortas como las de la noche anterior: usuarios → revisor → spec chica → programar → revisar. Así llega a la mañana una versión más pulida, lista para que Ian la vea y decida si entra antes de la entrega.

## Cada ronda

1. **Usuarios:** Lupita, Memo y la jueza, en el Android y con la IA real, ya con el partido si entró.
2. **Tester y revisión de código** sobre lo que cambió en la ronda.
3. **Revisor Opus:** qué se hace, qué se descarta y qué es para Ricardo.
4. **Spec chica** con `_plantilla.md`, y mini demo si cambia el diseño. Mientras Ian duerme, la aprueba el revisor Opus. Lo que sea una decisión de Ian se queda para la mañana.
5. **Programar** en `noche-final-1`, `noche-final-2`, …, cada una saliendo de la anterior y la primera de `main`. Se suben a GitHub.
6. **Revisar:** pruebas, lint, build, Android, 375 y 320 px, y otro par de ojos.

## Listo cuando

- [ ] Cada ronda deja su rama en GitHub, con pruebas, lint y build sin errores
- [ ] Nada se une a `main` sin el sí de Ian
- [ ] Lo que cambie algo que sale en el video se le avisó a la sesión del video antes de programarlo
- [ ] A las 8:00 a.m. hay una página privada con antes y después, lo que opinaron los usuarios, lo que se descartó, lo que Ian debe decidir y las notas para Ricardo
- [ ] Gasto de API de 3 dólares por ronda o menos

## Usa del contrato

Nada nuevo. Un cambio a `lib/schema.ts` no entra esta noche.

## No incluye

- Funciones nuevas grandes o rediseños.
- Tocar `app/api`, `lib`, `supabase` o `deska-panel`: va como nota para Ricardo.

## Dudas

Ninguna.

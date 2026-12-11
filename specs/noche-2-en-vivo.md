# noche-2: La invitación cambia sola y los agentes se ven trabajar juntos

**Estado:** Aprobada por el revisor de la noche (ver [noche.md](noche.md))
**Responsable:** Ian

## Qué hace

Segunda prueba en Android: Lupita 7, Memo 8, jueza 7. Ya nadie se atoró. Esto refuerza los dos momentos del video que se sentían flojos y quita dudas.

## Cambios

1. **Se ve cuando el Verificador regresa el trabajo.** Al publicar, una flecha roja va del Verificador al Diseñador, el Diseñador pierde su palomita y ese paso dura 2.5 segundos. Cuando corrige, la flecha se va. Solo se enseña lo que trae la bitácora; si no hubo regreso, todo sigue igual. `components/crear/pasos.ts`, `trabajando.tsx`, `seguir.ts`.
2. **La invitación abierta se actualiza sola** (la única función nueva). Mientras está a la vista pregunta cada 5 segundos a `GET /api/events/{slug}`. Si cambió la hora, la fecha o el lugar, lo anterior se tacha y entra lo nuevo, marcado en amarillo. También cambian la cuenta y la mesa. `components/evento`.
   - En pausa con el formulario abierto o la pestaña oculta. Si se va la señal, se queda lo que había.
   - No se usa `router.refresh()`: sin señal, Next cambia la página por la de error del navegador.
3. **Del panel a la invitación.** Enlace "Ver la invitación" en el panel y al terminar un cambio, donde también dice "Ya cambió en la invitación. Falta avisarle al grupo."
4. **El ejemplo se porta como la app de verdad.** Respeta el lugar y la hora que se escriben, empieza con las 7 personas del chat y recuerda los cambios. Solo en modo ejemplo. `components/ejemplo.ts` y los `falsos.ts`.
5. **El formulario dice lo que haces:** "Cambia tu respuesta" / "Guardar mi respuesta"; "Confirma tu lugar" / "Confirmar mi lugar"; bajo el nombre, "Ponlo como sales en el grupo."; y para quien organiza, "Yo también voy".
6. **"Seguir con Carne asada de fin de año".** Si se toca Atrás en las preguntas, el inicio deja continuar sin volver a leer el chat. Solo en esa visita.
7. **Sin franja blanca** al cerrar el teclado en el panel.

## Dibujo

Mini demo: [vuelta 2, en vivo](https://claude.ai/artifact/4HnCPGps5VNDwfZkvQspXX) (privada). La mesa, los colores y el orden no cambian.

## Listo cuando

- [x] **1.** Se lee completo a 375 x 690 y 320 px, en los dos órdenes posibles de los agentes, y con "reducir movimiento". Hay pruebas con y sin regreso.
- [x] **2.** Con datos reales y dos ventanas, la hora cambia sola en menos de 6 segundos, también si ya se había apartado lugar. Con el formulario abierto no se pierde nada. Sin señal no pasa nada raro.
- [x] **3.** Un toque abre la invitación y Atrás regresa al panel. No sale si no hubo cambio o no está publicado. Nunca lleva la llave.
- [x] **4.** Publicar con "Parque Revolución" enseña ese lugar en la invitación, el panel y WhatsApp. "Cámbialo a las 7" se queda aunque se recargue. Publicar otra vez empieza limpio.
- [x] **5.** Cada entrada muestra su título y su botón, también al cambiar entre Voy, Tal vez y No puedo.
- [x] **6.** Regresa con las respuestas puestas. Publicar lo quita.
- [x] **7.** En Android, abrir y cerrar el teclado tres veces no enseña blanco.

## No incluye

Cambiar los nombres de los agentes (lo decide Ian), avisos del sistema, sonidos, deshacer cambios, elegir quién lleva qué, recordatorios automáticos ni mesas para cada tipo de plan.

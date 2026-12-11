import assert from "node:assert/strict";
import { test } from "node:test";
import { eventoFalso } from "../datos-falsos";
import { esSolicitudResumen, formatearCambiosEvento } from "./anfitrion";

test("esSolicitudResumen distingue peticiones de resumen vs cambios", () => {
  assert.equal(esSolicitudResumen("¿Cómo va la asistencia?"), true);
  assert.equal(esSolicitudResumen("Dame un resumen de invitados"), true);
  assert.equal(esSolicitudResumen("¿Quién va a la carne asada?"), true);
  assert.equal(esSolicitudResumen("Cambia la hora a las 8 PM"), false);
  assert.equal(
    esSolicitudResumen("Agrega refresco a lo que hay que llevar"),
    false,
  );
  assert.equal(esSolicitudResumen("Cierra las confirmaciones"), false);
});

test("formatearCambiosEvento formatea hora 12h, lista y confirmaciones", () => {
  const changes = formatearCambiosEvento(eventoFalso, {
    time: "20:00",
    bring_items: ["Una silla", "Un refresco"],
    rsvp_open: false,
  });

  assert.deepEqual(changes, [
    { label: "Hora", before: "5:00 p.m.", after: "8:00 p.m." },
    {
      label: "Qué llevar",
      before: "Una silla",
      after: "Una silla, Un refresco",
    },
    { label: "Confirmaciones", before: "Abiertas", after: "Cerradas" },
  ]);
});

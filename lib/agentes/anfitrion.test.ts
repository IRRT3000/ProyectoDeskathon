import assert from "node:assert/strict";
import { test } from "node:test";
import { eventoFalso } from "../datos-falsos";
import { DecisionAnfitrionSchema, formatearCambiosEvento } from "./anfitrion";

test("DecisionAnfitrionSchema valida tanto cambio como resumen en el mismo JSON", () => {
  const resumen = DecisionAnfitrionSchema.parse({
    accion: "resumen",
    cambios: null,
    reply: null,
    whatsapp_text: null,
  });
  assert.equal(resumen.accion, "resumen");

  const cambio = DecisionAnfitrionSchema.parse({
    accion: "cambio",
    cambios: { time: "20:00" },
    reply: "Listo, lo moví a las 8:00 p.m.",
    whatsapp_text: "¡Cambio de hora! Ahora es a las 8:00 p.m.",
  });
  assert.equal(cambio.accion, "cambio");
  assert.deepEqual(cambio.cambios, { time: "20:00" });
});

test("formatearCambiosEvento formatea fecha humana, hora 12h, lista y confirmaciones", () => {
  const changes = formatearCambiosEvento(eventoFalso, {
    date: "2026-12-20",
    time: "20:00",
    bring_items: ["Una silla", "Un refresco"],
    rsvp_open: false,
  });

  assert.deepEqual(changes, [
    {
      label: "Fecha",
      before: "sábado 19 de diciembre",
      after: "domingo 20 de diciembre",
    },
    { label: "Hora", before: "5:00 p.m.", after: "8:00 p.m." },
    {
      label: "Qué llevar",
      before: "Una silla",
      after: "Una silla, Un refresco",
    },
    { label: "Confirmaciones", before: "Abiertas", after: "Cerradas" },
  ]);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { disenoFalso, eventoFalso } from "../datos-falsos";
import { aplicarReglasPlantilla, crearDisenoSeguro } from "./disenador";

test("aplicarReglasPlantilla asegura casual + 🔥 para carne asada y fiesta + 🎂 para cumpleaños", () => {
  const carne = aplicarReglasPlantilla(
    { title: "Carne asada de fin de año", description: null },
    { ...disenoFalso, template: "fiesta", emoji: "🥩" },
  );
  assert.equal(carne.template, "casual");
  assert.equal(carne.emoji, "🔥");

  const cumple = aplicarReglasPlantilla(
    { title: "Cumpleaños de Sofi", description: null },
    { ...disenoFalso, template: "casual", emoji: "🎈" },
  );
  assert.equal(cumple.template, "fiesta");
  assert.equal(cumple.emoji, "🎂");
});

test("crearDisenoSeguro devuelve diseño válido con reglas de plantilla y datos reales", () => {
  const seguroCarne = crearDisenoSeguro(eventoFalso);
  assert.equal(seguroCarne.template, "casual");
  assert.equal(seguroCarne.emoji, "🔥");
  assert.equal(seguroCarne.headline, eventoFalso.title);

  const seguroCumple = crearDisenoSeguro({
    title: "Cumple de Luis",
    description: null,
  });
  assert.equal(seguroCumple.template, "fiesta");
  assert.equal(seguroCumple.emoji, "🎂");
});

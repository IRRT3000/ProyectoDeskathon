import assert from "node:assert/strict";
import { test } from "node:test";
import { contraste, tintas } from "./colores";
import { enlaceMapa, fechaLarga, horaCorta, lugar } from "./formato";
import { enLineas, unaLinea } from "./letrero";

test("la fecha no cambia de día en ninguna zona horaria", () => {
  const original = process.env.TZ;
  for (const zona of ["America/Mexico_City", "UTC", "Pacific/Kiritimati", "Pacific/Pago_Pago"]) {
    process.env.TZ = zona;
    assert.equal(fechaLarga("2026-12-19"), "sábado 19 de diciembre", zona);
  }
  process.env.TZ = original;
});

test("la hora se lee en formato de 12 horas", () => {
  assert.equal(horaCorta("17:00"), "5:00 p.m.");
  assert.equal(horaCorta("00:30"), "12:30 a.m.");
  assert.equal(horaCorta("12:05"), "12:05 p.m.");
});

test("el lugar no repite el nombre en la dirección", () => {
  const parque = { nombre: "Parque Metropolitano", detalle: "Zapopan, Jalisco" };
  assert.deepEqual(lugar("Parque Metropolitano", "Parque Metropolitano, Zapopan, Jalisco"), parque);
  assert.deepEqual(lugar(null, "Parque Metropolitano, Zapopan, Jalisco"), parque);
  assert.match(enlaceMapa("Río #5 & Mar"), /query=R%C3%ADo%20%235%20%26%20Mar$/);
});

test("el texto se lee con cualquier par de colores", () => {
  const tonos = ["00", "40", "80", "c0", "ff"];
  const colores = tonos.flatMap((r) => tonos.flatMap((g) => tonos.map((b) => `#${r}${g}${b}`)));
  for (const primary of colores) {
    for (const accent of colores) {
      const t = tintas(primary, accent);
      assert.ok(contraste(primary, t.sobrePrimary) >= 4.5, `${primary} texto`);
      assert.ok(contraste(accent, t.sobreAccent) >= 4.5, `${accent} texto`);
      assert.ok(contraste("#ffffff", t.tinta) >= 7, `${primary} tinta`);
      // El título es muy grande: WCAG pide 3.
      assert.ok(contraste(primary, t.titulo) >= 3, `${primary} ${accent} título`);
    }
  }
});

test("el título usa todas las palabras y no deja nexos sueltos", () => {
  for (const titulo of [
    "Carne asada de fin de año",
    "Posada",
    "XV años de Ximena",
    "Fiesta sorpresa de cumpleaños número treinta de Maximiliano",
  ]) {
    const lineas = enLineas(titulo);
    assert.equal(lineas.map((l) => l.texto).join(" "), titulo);
    for (const l of lineas) {
      assert.ok(!/^(de|del|la|el|y)$/i.test(l.texto), l.texto);
      assert.ok(l.cqw > 0 && l.cqw <= 34);
    }
  }
  assert.ok(unaLinea("AÑO").acento);
  assert.ok(!unaLinea("ANO").acento);
});

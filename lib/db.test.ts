import assert from "node:assert/strict";
import { test } from "node:test";
import { CambiosEvento, generarSlug } from "./db";

test("generarSlug limpia acentos y agrega sufijo corto de 4 caracteres", () => {
  const slug = generarSlug("Carne Asada del Sábado");
  assert.match(slug, /^carne-asada-del-sabado-[0-9a-f]{4}$/);
});

test("generarSlug usa respaldo cuando el título es null o vacío", () => {
  assert.match(generarSlug(null), /^evento-[0-9a-f]{4}$/);
  assert.match(generarSlug("!!!"), /^evento-[0-9a-f]{4}$/);
});

test("CambiosEvento valida horas y rechaza formatos inválidos", () => {
  assert.deepEqual(CambiosEvento.parse({ time: "20:00" }), { time: "20:00" });
  assert.ok(!CambiosEvento.safeParse({ time: "8 PM" }).success);
});

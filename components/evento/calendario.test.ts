import assert from "node:assert/strict";
import test from "node:test";
import { eventoPublicoFalso } from "@/lib/datos-falsos";
import { archivoCalendario, enlaceCalendario } from "./calendario";

const ENLACE = "https://ejemplo.mx/e/carne-asada-k7m2";
const ics = (cambios = {}) => archivoCalendario({ ...eventoPublicoFalso, ...cambios }, ENLACE);

test("el archivo lleva la hora del lugar, sin importar la zona del celular", () => {
  const texto = ics();
  assert.match(texto, /\r\nDTSTART:20261219T230000Z\r\n/);
  assert.doesNotMatch(texto, /DTEND/);
  assert.match(texto, /\r\nSUMMARY:Carne asada de fin de año\r\n/);
  assert.match(texto, /LOCATION:Parque Metropolitano\\, Zapopan\\, Jalisco/);
  assert.ok(texto.startsWith("BEGIN:VCALENDAR\r\n") && texto.endsWith("END:VCALENDAR\r\n"));
});

test("si termina después de medianoche, acaba al día siguiente", () => {
  const cambios = { date: "2026-12-31", time: "21:00", end_time: "02:00" };
  assert.match(ics(cambios), /DTSTART:20270101T030000Z\r\nDTEND:20270101T080000Z/);
  const enlace = new URL(enlaceCalendario({ ...eventoPublicoFalso, ...cambios }, ENLACE));
  assert.equal(enlace.searchParams.get("dates"), "20261231T210000/20270101T020000");
  assert.equal(enlace.searchParams.get("ctz"), "America/Mexico_City");
});

test("en un lugar con horario de verano también sale bien", () => {
  const cambios = { date: "2026-07-04", time: "17:00", timezone: "America/Tijuana" };
  assert.match(ics(cambios), /DTSTART:20260705T000000Z/);
});

test("un nombre raro o larguísimo no rompe el archivo", () => {
  const texto = ics({ title: `Fiesta; "doble", con\nsalto ${"ñ🎂".repeat(20)}` });
  assert.ok(texto.includes(String.raw`SUMMARY:Fiesta\; "doble"\, con\nsalto`));
  // Si la diagonal no se escapa, el calendario lee "\\n" como otro renglón.
  assert.ok(ics({ title: String.raw`Fiesta \nueva` }).includes(String.raw`SUMMARY:Fiesta \\nueva`));
  for (const renglon of texto.split("\r\n")) {
    assert.ok(new TextEncoder().encode(renglon).length <= 75, renglon);
  }
  assert.ok(texto.replaceAll("\r\n ", "").includes("ñ🎂".repeat(20)));
});

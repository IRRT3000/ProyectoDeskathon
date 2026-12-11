import assert from "node:assert/strict";
import { test } from "node:test";
import { esLaMisma, leerCosa, leToca, seQuitaron } from "./reparto";

const cosas = ["Una silla", "Hielo (Beto)", "Tortillas de maíz (Karla)", "Refresco (2 litros)", "Carbón (Beto y Mariana)"];

test("cada quien ve lo que le toca", () => {
  assert.deepEqual(leToca(cosas, "Karla"), ["Tortillas de maíz"]);
  assert.deepEqual(leToca(cosas, "  karla "), ["Tortillas de maíz"]);
  assert.deepEqual(leToca(cosas, "Karla Pérez"), ["Tortillas de maíz"]);
  assert.deepEqual(leToca(cosas, "Beto"), ["Hielo", "Carbón"]);
  assert.deepEqual(leToca(cosas, "Mariana"), ["Carbón"]);
  for (const nadie of ["Ana", "Sofi", "", " "]) assert.deepEqual(leToca(cosas, nadie), [], nadie);
});

test("una pareja ve lo de los dos, aunque los nombres vengan en minúsculas", () => {
  assert.deepEqual(leToca(["Hielo (beto y karla)"], "Beto"), ["Hielo"]);
  assert.deepEqual(leToca(["Hielo (beto y karla)"], "Karla"), ["Hielo"]);
  assert.deepEqual(leToca(cosas, "Beto y Karla"), ["Hielo", "Tortillas de maíz", "Carbón"]);
});

test("no confunde a una persona con otra", () => {
  assert.ok(esLaMisma("José Luis", "jose luis"));
  assert.ok(!esLaMisma("Ana", "Mariana"));
  assert.ok(!esLaMisma("Sofi", "Papá de Sofi"));
  assert.ok(!esLaMisma("Karla Pérez", "Karla Ruiz"));
});

test("un detalle entre paréntesis no es una persona", () => {
  assert.deepEqual(leerCosa("Refresco (2 litros)"), { cosa: "Refresco (2 litros)", de: [] });
  assert.deepEqual(leerCosa("Carne (para asar)"), { cosa: "Carne (para asar)", de: [] });
  assert.deepEqual(leerCosa("Una silla"), { cosa: "Una silla", de: [] });
  assert.deepEqual(leerCosa("Hielo (beto)"), { cosa: "Hielo (beto)", de: [] });
  assert.deepEqual(leerCosa("Hielo (beto)", ["Beto"]), { cosa: "Hielo", de: ["beto"] });
  assert.deepEqual(leerCosa("Pan (Beto, Karla y Memo)").de, ["Beto", "Karla", "Memo"]);
});

test("en «Qué llevar» solo se tacha lo que de verdad se quitó", () => {
  assert.deepEqual(seQuitaron("Una silla", "Una silla, Hielo (Beto), Tortillas (Karla)"), []);
  assert.deepEqual(seQuitaron("Una silla, Hielo", "Una silla, Hielo (Beto)"), []);
  assert.deepEqual(seQuitaron("Una silla, Hielo, Carbón", "Hielo (Beto)"), ["Una silla", "Carbón"]);
  assert.deepEqual(seQuitaron("Pan (Beto, Karla), Hielo", "Hielo"), ["Pan (Beto, Karla)"]);
  assert.deepEqual(seQuitaron("una silla", "Una silla"), []);
});

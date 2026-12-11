import assert from "node:assert/strict";
import { test } from "node:test";
import { eventoFalso } from "../datos-falsos";
import {
  editarEventoConLenguajeNatural,
  fechaHoyMexico,
  filtrarCambiosReales,
} from "./editor";

test("editarEventoConLenguajeNatural rechaza texto vacío", async () => {
  await assert.rejects(
    () => editarEventoConLenguajeNatural("   ", eventoFalso),
    /no puede estar vacía/i,
  );
});

test("filtrarCambiosReales descarta undefined y valores idénticos al evento actual", () => {
  const cambios = filtrarCambiosReales(eventoFalso, {
    title: eventoFalso.title,
    time: "21:00",
    bring_items: [...eventoFalso.bring_items],
    address: undefined,
  });

  assert.deepEqual(cambios, { time: "21:00" });
});

test("filtrarCambiosReales conserva cambios en listas y valores null explícitos", () => {
  const cambios = filtrarCambiosReales(eventoFalso, {
    bring_items: ["Una silla", "Refresco"],
    capacity: null,
  });

  assert.deepEqual(cambios, {
    bring_items: ["Una silla", "Refresco"],
    capacity: null,
  });
});

test("fechaHoyMexico devuelve fecha YYYY-MM-DD en America/Mexico_City", () => {
  // 2026-12-11T02:00:00Z son las 20:00 del 2026-12-10 en America/Mexico_City (UTC-6)
  const { fecha, diaSemana } = fechaHoyMexico(new Date("2026-12-11T02:00:00Z"));
  assert.equal(fecha, "2026-12-10");
  assert.equal(diaSemana, "jueves");
});

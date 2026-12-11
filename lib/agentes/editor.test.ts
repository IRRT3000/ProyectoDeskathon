import assert from "node:assert/strict";
import { test } from "node:test";
import { borradorFalso, eventoFalso } from "../datos-falsos";
import { ErrorDb } from "../db";
import {
  CambiosEditables,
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

test("CambiosEditables omite state, timezone y design", () => {
  const parsed = CambiosEditables.parse({
    time: "21:00",
    state: "borrador",
    timezone: "UTC",
    design: null,
  } as Record<string, unknown>);

  assert.deepEqual(parsed, { time: "21:00" });
});

test("filtrarCambiosReales bloquea null en title/date/time/address si el evento está publicado", () => {
  const cambios = filtrarCambiosReales(eventoFalso, {
    title: null,
    date: null,
    time: null,
    address: null,
    capacity: null,
  });

  // capacity sí es opcional y se puede quitar; los 4 obligatorios de publicado NO
  assert.deepEqual(cambios, { capacity: null });
});

test("filtrarCambiosReales permite limpiar campos en borrador y conserva cambios en listas", () => {
  const cambios = filtrarCambiosReales(borradorFalso, {
    bring_items: ["Una silla", "Refresco"],
    time: "20:00",
  });

  assert.deepEqual(cambios, {
    bring_items: ["Una silla", "Refresco"],
    time: "20:00",
  });
});

test("filtrarCambiosReales sanitiza título y rechaza si queda vacío", () => {
  const limpio = filtrarCambiosReales(eventoFalso, {
    title: "Cena\n\u200Bnavideña",
  });
  assert.deepEqual(limpio, { title: "Cena navideña" });

  assert.throws(
    () => filtrarCambiosReales(eventoFalso, { title: "\u200B\n\r" }),
    (err: unknown) => err instanceof ErrorDb && err.code === "datos_invalidos",
  );
});

test("fechaHoyMexico devuelve fecha YYYY-MM-DD en America/Mexico_City", () => {
  // 2026-12-11T02:00:00Z son las 20:00 del 2026-12-10 en America/Mexico_City (UTC-6)
  const { fecha, diaSemana } = fechaHoyMexico(
    new Date("2026-12-11T02:00:00Z"),
  );
  assert.equal(fecha, "2026-12-10");
  assert.equal(diaSemana, "jueves");
});

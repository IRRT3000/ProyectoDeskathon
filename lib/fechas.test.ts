import assert from "node:assert/strict";
import { test } from "node:test";
import { extraccionEsperada } from "./datos-falsos";
import { resolverFecha } from "./fechas";

test("resolverFecha convierte 'el sábado 19' desde el 10 dic 2026 a 2026-12-19", () => {
  const ahora = new Date("2026-12-10T20:00:00-06:00");
  assert.deepEqual(resolverFecha(extraccionEsperada.when, ahora), {
    date: "2026-12-19",
    yaPaso: false,
  });
});

test("resolverFecha usa America/Mexico_City aunque el servidor esté en UTC al día siguiente", () => {
  // 2026-12-11T02:00:00Z todavía es jueves 10 dic 2026 en México
  const ahora = new Date("2026-12-11T02:00:00Z");
  assert.deepEqual(
    resolverFecha(
      {
        literal: "mañana",
        weekday: null,
        next_week: false,
        days_from_today: 1,
        day: null,
        month: null,
        year: null,
        time: null,
        end_time: null,
        time_assumed: false,
      },
      ahora,
    ),
    { date: "2026-12-11", yaPaso: false },
  );
});

test("resolverFecha resuelve 'el sábado' y 'el próximo sábado'", () => {
  const jueves = new Date("2026-12-10T18:00:00-06:00");
  assert.equal(
    resolverFecha(
      {
        literal: "el sábado",
        weekday: "sabado",
        next_week: false,
        days_from_today: null,
        day: null,
        month: null,
        year: null,
        time: null,
        end_time: null,
        time_assumed: false,
      },
      jueves,
    ).date,
    "2026-12-12",
  );
  assert.equal(
    resolverFecha(
      {
        literal: "el próximo sábado",
        weekday: "sabado",
        next_week: true,
        days_from_today: null,
        day: null,
        month: null,
        year: null,
        time: null,
        end_time: null,
        time_assumed: false,
      },
      jueves,
    ).date,
    "2026-12-19",
  );
});

test("resolverFecha devuelve null si no hay pistas de fecha", () => {
  assert.deepEqual(resolverFecha(null), { date: null, yaPaso: false });
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { extraccionEsperada } from "./datos-falsos";
import { formatearFechaUsuario, resolverFecha } from "./fechas";

test("resolverFecha convierte 'el sábado 19' desde el 10 dic 2026 a 2026-12-19", () => {
  const ahora = new Date("2026-12-10T20:00:00-06:00");
  assert.deepEqual(resolverFecha(extraccionEsperada.when, ahora), {
    date: "2026-12-19",
    yaPaso: false,
    noCuadra: false,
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
    { date: "2026-12-11", yaPaso: false, noCuadra: false },
  );
});

test("resolverFecha calcula bien 'el lunes de la próxima semana' y 'el próximo sábado'", () => {
  // Jueves 10 dic 2026 (hoyIso = 4)
  const jueves = new Date("2026-12-10T18:00:00-06:00");

  // "el lunes de la próxima semana": diff = (8 - 4) + (1 - 1) = 4 -> 2026-12-14
  assert.deepEqual(
    resolverFecha(
      {
        literal: "el lunes de la próxima semana",
        weekday: "lunes",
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
    ),
    { date: "2026-12-14", yaPaso: false, noCuadra: false },
  );

  // "el sábado" (esta semana): 2026-12-12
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

  // "el próximo sábado": diff = (8 - 4) + (6 - 1) = 9 -> 2026-12-19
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

test("resolverFecha no aplica fecha si no cuadra día y número ('viernes 19' cuando 19 es sábado)", () => {
  const jueves = new Date("2026-12-10T18:00:00-06:00");
  assert.deepEqual(
    resolverFecha(
      {
        literal: "viernes 19",
        weekday: "viernes",
        next_week: false,
        days_from_today: null,
        day: 19,
        month: null,
        year: null,
        time: null,
        end_time: null,
        time_assumed: false,
      },
      jueves,
    ),
    { date: null, yaPaso: false, noCuadra: true },
  );
});

test("resolverFecha no aplica fecha si ya pasó", () => {
  const jueves = new Date("2026-12-10T18:00:00-06:00");
  assert.deepEqual(
    resolverFecha(
      {
        literal: "5 de diciembre de 2025",
        weekday: null,
        next_week: false,
        days_from_today: null,
        day: 5,
        month: 12,
        year: 2025,
        time: null,
        end_time: null,
        time_assumed: false,
      },
      jueves,
    ),
    { date: null, yaPaso: true, noCuadra: false },
  );
});

test("resolverFecha devuelve null si no hay pistas de fecha", () => {
  assert.deepEqual(resolverFecha(null), {
    date: null,
    yaPaso: false,
    noCuadra: false,
  });
});

test("formatearFechaUsuario formatea '2026-12-20' como 'domingo 20 de diciembre'", () => {
  assert.equal(formatearFechaUsuario("2026-12-20"), "domingo 20 de diciembre");
  assert.equal(formatearFechaUsuario("2026-12-19"), "sábado 19 de diciembre");
  assert.equal(formatearFechaUsuario(null), null);
});

test("resolverFecha pregunta si dicen solo el día de la semana y es el mismo de hoy", () => {
  const sabado = new Date("2026-12-12T10:00:00-06:00");
  const when = {
    literal: "el sábado a las 5",
    weekday: "sabado" as const,
    next_week: false,
    days_from_today: null,
    day: null,
    month: null,
    year: null,
    time: "17:00",
    end_time: null,
    time_assumed: true,
  };
  assert.deepEqual(resolverFecha(when, sabado), {
    date: null,
    yaPaso: false,
    noCuadra: false,
    esHoyDudoso: true,
  });
  // Con más pistas no hay duda.
  assert.equal(resolverFecha({ ...when, literal: "hoy sábado" }, sabado).date, "2026-12-12");
  assert.equal(resolverFecha({ ...when, days_from_today: 0 }, sabado).date, "2026-12-12");
  assert.equal(resolverFecha({ ...when, day: 12 }, sabado).date, "2026-12-12");
  assert.equal(resolverFecha({ ...when, next_week: true }, sabado).date, "2026-12-19");
  assert.equal(resolverFecha({ ...when, weekday: "domingo" }, sabado).date, "2026-12-13");
});

test("resolverFecha sin año: si acaba de pasar pregunta; si fue hace meses, es el próximo año", () => {
  const viernes = new Date("2026-12-11T10:00:00-06:00");
  const dia = (day: number, month: number) =>
    resolverFecha(
      {
        literal: `${day}/${month}`,
        weekday: null,
        next_week: false,
        days_from_today: null,
        day,
        month,
        year: null,
        time: null,
        end_time: null,
        time_assumed: false,
      },
      viernes,
    );
  assert.deepEqual(dia(10, 12), { date: null, yaPaso: true, noCuadra: false });
  assert.equal(dia(2, 1).date, "2027-01-02");
  assert.equal(dia(15, 6).date, "2027-06-15");
  assert.equal(dia(11, 12).date, "2026-12-11");
});

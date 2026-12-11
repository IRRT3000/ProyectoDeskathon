import assert from "node:assert/strict";
import { test } from "node:test";
import { ahoraEn, cuantoFalta } from "./faltan";

const a = (fecha: string, hora: string) => ({ fecha, hora });

test("cuenta los días que faltan", () => {
  assert.equal(
    cuantoFalta("2026-12-19", "17:00", null, a("2026-12-11", "17:05")).texto,
    "Faltan 8 días",
  );
  assert.equal(
    cuantoFalta("2027-01-02", "17:00", null, a("2026-12-31", "23:59")).texto,
    "Faltan 2 días",
  );
  assert.equal(
    cuantoFalta("2026-12-19", "17:00", null, a("2026-12-18", "09:00")).texto,
    "Es mañana",
  );
});

test("el mismo día: antes, durante y después", () => {
  assert.equal(
    cuantoFalta("2026-12-19", "17:00", "22:00", a("2026-12-19", "16:59")).texto,
    "¡Es hoy!",
  );
  assert.equal(
    cuantoFalta("2026-12-19", "17:00", "22:00", a("2026-12-19", "17:00")).texto,
    "Ya empezó",
  );
  assert.equal(
    cuantoFalta("2026-12-19", "17:00", "22:00", a("2026-12-19", "22:00")).texto,
    "Esta fiesta ya pasó",
  );
  assert.equal(
    cuantoFalta("2026-12-19", "17:00", null, a("2026-12-19", "23:30")).texto,
    "Ya empezó",
  );
});

test("una fiesta que termina en la madrugada", () => {
  assert.equal(
    cuantoFalta("2026-12-19", "21:00", "02:00", a("2026-12-20", "01:30")).texto,
    "Ya empezó",
  );
  assert.equal(
    cuantoFalta("2026-12-19", "21:00", "02:00", a("2026-12-20", "02:00")).texto,
    "Esta fiesta ya pasó",
  );
  assert.equal(
    cuantoFalta("2026-12-19", "21:00", null, a("2026-12-20", "01:00")).texto,
    "Ya empezó",
  );
  assert.equal(
    cuantoFalta("2026-12-19", "23:00", null, a("2026-12-20", "04:59")).texto,
    "Ya empezó",
  );
  assert.equal(
    cuantoFalta("2026-12-19", "17:00", null, a("2026-12-20", "06:00")).texto,
    "Esta fiesta ya pasó",
  );
  assert.equal(
    cuantoFalta("2026-12-19", "17:00", "22:00", a("2026-12-19", "22:30")).texto,
    "Esta fiesta ya pasó",
  );
});

test("usa la hora de México, no la del servidor", () => {
  // 11 dic 2026, 01:30 en UTC = 10 dic, 7:30 p.m. en la Ciudad de México.
  assert.deepEqual(ahoraEn("America/Mexico_City", new Date(Date.UTC(2026, 11, 11, 1, 30))), {
    fecha: "2026-12-10",
    hora: "19:30",
  });
});

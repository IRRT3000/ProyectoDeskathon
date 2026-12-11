import assert from "node:assert/strict";
import { test } from "node:test";
import { eventoPublicoFalso } from "@/lib/datos-falsos";
import { comparar } from "./al-dia";

const base = comparar(null, eventoPublicoFalso, false);

test("cada dato guarda su propia marca, aunque cambien en momentos distintos", () => {
  const alas6 = { ...eventoPublicoFalso, time: "18:00" };
  const primero = comparar(base, alas6, true);
  assert.deepEqual(primero.hora, { ahora: "6:00 p.m.", antes: "5:00 p.m.", quieto: false });
  assert.equal(primero.fecha, base.fecha);
  const segundo = comparar(primero, { ...alas6, end_time: "22:00" }, true);
  assert.equal(segundo.hora, primero.hora);
  assert.deepEqual(segundo.fin, { ahora: "a 10:00 p.m.", antes: "", quieto: false });
});

test("lo que se acomoda al abrir la página no es un cambio", () => {
  const otro = comparar(base, { ...eventoPublicoFalso, time: "19:00" }, false);
  assert.deepEqual(otro.hora, { ahora: "7:00 p.m." });
});

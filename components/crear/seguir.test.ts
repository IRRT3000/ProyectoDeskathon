import assert from "node:assert/strict";
import test from "node:test";
import { bitacoraFalsa, invitadosFalsos } from "@/lib/datos-falsos";
import { esperar, seguir } from "./seguir";

const guests = invitadosFalsos;
const rapido = { cada: 4, ritmo: 2 };
const nunca = new AbortController().signal;

test("los pasos salen de uno en uno aunque lleguen juntos, y no se pierde ninguno", async () => {
  const cuantos: number[] = [];
  const resultado = await seguir({
    ...rapido,
    trabajo: esperar(10, nunca).then(() => "listo"),
    consultar: async () => ({ logs: bitacoraFalsa, guests }),
    signal: nunca,
    alAvanzar: ({ logs }) => cuantos.push(logs.length),
  });
  assert.equal(resultado, "listo");
  assert.deepEqual(cuantos, bitacoraFalsa.map((_, i) => i + 1));
});

test("al publicar solo cuenta lo nuevo, y una consulta perdida no estorba", async () => {
  const desde = bitacoraFalsa[3].id;
  let veces = 0;
  const vistos: number[] = [];
  await seguir({
    ...rapido,
    desde,
    trabajo: esperar(15, nunca),
    consultar: async () => {
      if (veces++ % 2 === 0) throw new Error("sin señal");
      return { logs: bitacoraFalsa.slice(0, 4 + veces), guests };
    },
    signal: nunca,
    alAvanzar: ({ logs }) => vistos.push(logs[0].id),
  });
  assert.ok(vistos.length > 0 && vistos.every((id) => id === bitacoraFalsa[4].id));
});

test("si el trabajo falla se sabe de inmediato, y cancelar lo detiene todo", async () => {
  let consultas = 0;
  const opciones = {
    ...rapido,
    consultar: async () => (consultas++, { logs: bitacoraFalsa, guests }),
    alAvanzar: () => {},
  };
  await assert.rejects(
    seguir({ ...opciones, trabajo: Promise.reject(new Error("falló")), signal: nunca }),
    /falló/,
  );
  const control = new AbortController();
  const cancelado = seguir({ ...opciones, trabajo: esperar(500, control.signal), signal: control.signal });
  setTimeout(() => control.abort(new Error("cancelado")), 8);
  await assert.rejects(cancelado, /cancelado/);
  await esperar(20, nunca);
  const despues = consultas;
  await esperar(20, nunca);
  assert.equal(consultas, despues);
});

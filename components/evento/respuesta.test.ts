import assert from "node:assert/strict";
import { test } from "node:test";
import { nombrar } from "./respuesta";

test("con una persona, el botón dice lo de siempre", () => {
  assert.deepEqual(nombrar("nuevo", "si"), { titulo: "Aparta tu lugar", boton: "Apartar mi lugar" });
  assert.deepEqual(nombrar("nuevo", "si", 1), { titulo: "Aparta tu lugar", boton: "Apartar mi lugar" });
  assert.deepEqual(nombrar("confirmar", "si", 1), { titulo: "Confirma tu lugar", boton: "Confirmar mi lugar" });
  assert.deepEqual(nombrar("cambiar", "si", 1), { titulo: "Cambia tu respuesta", boton: "Guardar mi respuesta" });
});

test("si van varios, el botón dice cuántos lugares", () => {
  assert.equal(nombrar("nuevo", "si", 2).boton, "Apartar 2 lugares");
  assert.equal(nombrar("confirmar", "si", 3).boton, "Confirmar 3 lugares");
  assert.equal(nombrar("cambiar", "si", 20).boton, "Guardar: 20 lugares");
  assert.equal(nombrar("nuevo", "si", 2).titulo, "Aparta tu lugar");
});

test("quien no va no aparta lugares, aunque el contador diga más", () => {
  assert.deepEqual(nombrar("nuevo", "talvez", 4), { titulo: "Tal vez vas", boton: "Avisar que tal vez" });
  assert.deepEqual(nombrar("nuevo", "no", 4), { titulo: "No puedes ir", boton: "Avisar que no puedo" });
  assert.deepEqual(nombrar("confirmar", "no", 4), { titulo: "No puedes ir", boton: "Avisar que no puedo" });
  assert.deepEqual(nombrar("cambiar", "talvez", 4), { titulo: "Cambia tu respuesta", boton: "Guardar mi respuesta" });
});

test("el botón más largo cabe en un celular de 320 px", () => {
  for (const motivo of ["nuevo", "confirmar", "cambiar"] as const) {
    assert.ok(nombrar(motivo, "si", 20).boton.length <= 20, motivo);
  }
});

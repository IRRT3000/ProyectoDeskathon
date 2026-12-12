import assert from "node:assert/strict";
import { test } from "node:test";
import { lugarDe } from "./lugar";
import medidas from "./medidas.json";

test("las escenas con mesa usan los lugares de la mesa larga", () => {
  for (const ambiente of ["dia", "noche", "gala"]) {
    const lugar = lugarDe(ambiente);
    assert.deepEqual(lugar.sitios, medidas.sitios);
    assert.deepEqual(lugar.tu, medidas.tu);
  }
});

test("cada escena trae 5 lugares por lado, con su plato", () => {
  const propias = Object.keys((medidas as { lugares?: object }).lugares ?? {});
  for (const ambiente of ["dia", ...propias]) {
    const { sitios, platos, tu, platoTu, centro } = lugarDe(ambiente);
    for (const lado of ["izq", "der"] as const) {
      assert.equal(sitios[lado].length, 5, `${ambiente} ${lado}`);
      assert.equal(platos[lado].length, 5, `${ambiente} ${lado}`);
    }
    for (const punto of [tu, platoTu, centro]) assert.ok(punto.length >= 2, ambiente);
  }
});

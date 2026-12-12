import assert from "node:assert/strict";
import { test } from "node:test";
import { capaDe, esperaDe, fichaDe, fichaTuDe, fotoDe, lugarDe, type Lugar } from "./lugar";
import medidas from "./medidas.json";

const propias = Object.keys((medidas as { lugares?: object }).lugares ?? {});

test("las escenas con mesa usan los lugares de la mesa larga", () => {
  for (const ambiente of ["dia", "noche", "gala"]) {
    const lugar = lugarDe(ambiente);
    assert.deepEqual(lugar.sitios, medidas.sitios);
    assert.deepEqual(lugar.tu, medidas.tu);
  }
});

test("cada escena trae 5 lugares por lado; con plato, si la escena tiene platos", () => {
  for (const ambiente of ["dia", ...propias]) {
    const { sitios, platos, tu, platoTu, centro } = lugarDe(ambiente);
    for (const lado of ["izq", "der"] as const) {
      assert.equal(sitios[lado].length, 5, `${ambiente} ${lado}`);
      if (platos) assert.equal(platos[lado].length, 5, `${ambiente} ${lado}`);
    }
    assert.equal(platos === null, platoTu === null, `${ambiente}: platos y tu plato van juntos`);
    for (const punto of [tu, centro, ...(platoTu ? [platoTu] : [])]) assert.ok(punto.length >= 2, ambiente);
  }
});

test("en la mesa todo queda donde estaba", () => {
  const mesa = lugarDe("dia");
  const [x, y] = mesa.sitios.izq[2];
  assert.deepEqual(fichaDe(mesa, "izq", 2), [x + 0.02, y + 0.47]);
  assert.deepEqual(esperaDe(mesa), [0.2, -0.16]);
  assert.deepEqual(fichaTuDe(mesa), [mesa.tu[0], mesa.tu[1] + 0.36]);
  assert.equal(capaDe(mesa, "der", 3), 17);
  assert.equal(fotoDe(medidas.piezas.dia, "afro", "izq", 3), "p-afro-izq");
});

/**
 * Los nombres propios solo salen en el panel. Con su k más chica (68 px/m) una ficha mide hasta
 * 1.28 m de ancho y, con «sin confirmar» y la palomita encima, 0.5 m de alto.
 */
function seEnciman(a: readonly number[], b: readonly number[]) {
  return Math.abs(a[0] - b[0]) < 1.28 && Math.abs(a[1] - b[1]) < 0.495;
}

test("en las escenas con nombres propios, ningún nombre tapa a otro y todos caben a 320 px", () => {
  for (const ambiente of propias) {
    const lugar: Lugar = lugarDe(ambiente);
    if (!lugar.fichas) continue;
    const todas = (["izq", "der"] as const).flatMap((lado) => [0, 1, 2, 3, 4].map((f) => fichaDe(lugar, lado, f)));
    for (const [i, a] of todas.entries()) {
      assert.ok(a[0] >= -0.65 && a[0] <= 0.85, `${ambiente}: la ficha ${i} se sale a lo ancho`);
      for (const b of todas.slice(i + 1)) assert.ok(!seEnciman(a, b), `${ambiente}: ${a} y ${b} se enciman`);
    }
    // Hasta 8 personas (filas 0 a 3) la escena llega a 2.66; con 9 y 10, a 3.12.
    for (const lado of ["izq", "der"] as const)
      for (const f of [0, 1, 2, 3, 4]) assert.ok(fichaDe(lugar, lado, f)[1] < (f < 4 ? 2.56 : 3.0), `${ambiente} ${lado}${f}`);
  }
});

test("en la cancha, quien pisa más al fondo queda detrás", () => {
  const cancha: Lugar = {
    ...lugarDe("dia"),
    platos: null,
    platoTu: null,
    sitios: { izq: [[0, 0.2], [0, 1.6], [0, 0], [0, 0], [0, 0]], der: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 9]] },
  };
  assert.ok(capaDe(cancha, "izq", 0) > capaDe(cancha, "izq", 1));
  assert.equal(capaDe(cancha, "der", 4), 1);
  assert.ok(capaDe(cancha, "izq", 2) <= 20);
  assert.equal(fotoDe({ "p-afro-izq3": [0] }, "afro", "izq", 3), "p-afro-izq3");
});

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { acomodar, ambienteDe, fiestaPrevia, MAXIMO, type Familia } from "./acomodo";
import medidas from "./medidas.json";
import type { Escena } from "@/lib/schema";

const de = (...cuantos: number[]): Familia[] =>
  cuantos.map((n, i) => ({ nombre: `Familia${i}`, cuantos: n }));

test("el ambiente sale del tipo de fiesta", () => {
  const ver = (template: "fiesta" | "elegante" | "casual", emoji: string, titulo = "Fiesta") => {
    const { ambiente, comida } = ambienteDe({ template, emoji }, titulo);
    return ambiente + comida;
  };
  assert.equal(ver("fiesta", "🔥"), "dia");
  assert.equal(ver("casual", "⚽"), "dia-tacos");
  assert.equal(ver("fiesta", "🎂"), "noche");
  assert.equal(ver("casual", "🎂"), "noche");
  assert.equal(ver("fiesta", "⭐"), "noche-posada");
  assert.equal(ver("elegante", "🎂"), "gala");
  assert.equal(ver("fiesta", "🎉", "Carne asada de fin de año"), "dia");
  assert.equal(ver("fiesta", "🎉", "Cumpleaños de Dani"), "noche");
});

test("si el Diseñador eligió escena, esa manda", () => {
  const ver = (escena: Escena | undefined, template: "fiesta" | "elegante" | "casual", emoji: string, titulo = "Fiesta") => {
    const { ambiente, comida } = ambienteDe({ template, emoji, escena }, titulo);
    return ambiente + comida;
  };
  // Aunque el emoji o el nombre digan otra cosa.
  assert.equal(ver("asada", "casual", "🎉", "Reunión del sábado"), "dia");
  assert.equal(ver("cumple", "casual", "🎉", "Reunión del sábado"), "noche");
  assert.equal(ver("posada", "casual", "🎉", "Cumpleaños de Dani"), "noche-posada");
  assert.equal(ver("gala", "fiesta", "🎂"), "gala");
  assert.equal(ver("asada", "elegante", "💍"), "dia");
  // Sin escena (eventos viejos): la regla de antes.
  assert.equal(ver(undefined, "fiesta", "🎂"), "noche");
  // La peda tiene su cochera y el partido, su cancha, con cualquier plantilla.
  assert.equal(ver("peda", "casual", "🍻", "Unas cheves"), "peda");
  for (const plantilla of ["fiesta", "casual", "elegante"] as const) {
    assert.equal(ver("partido", plantilla, "⚽", "La reta del sábado"), "partido");
  }
  // Sin escena, un ⚽ sigue con la regla de antes.
  assert.equal(ver(undefined, "casual", "⚽", "La final"), "dia-tacos");
});

test("nadie comparte silla, nadie se repite y no se pierde a nadie", () => {
  const casos: Familia[][] = [
    [],
    [{ cuantos: 0 }],
    [{ cuantos: 1 }],
    [{ cuantos: 14 }],
    de(1, 2, 1, 3),
    de(4, 3, 3),
    de(20),
    de(15, 2),
    de(4, 4, 4),
    de(3, 3, 3, 3),
    de(1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1),
  ];
  for (const familias of casos) {
    const { asientos, fichas, resto, filas } = acomodar(familias);
    const total = familias.reduce((n, f) => n + f.cuantos, 0);
    assert.equal(asientos.length, Math.min(total, MAXIMO));
    // Lo que dice la mesa suma justo a todos: las fichas si hay nombres, la gente si no.
    const dice = fichas.length ? fichas.reduce((n, f) => n + f.cuantos, 0) : asientos.length;
    assert.equal(dice + resto, total);
    assert.equal(new Set(asientos.map((a) => `${a.lado}${a.fila}`)).size, asientos.length);
    assert.equal(new Set(asientos.map((a) => a.personaje)).size, asientos.length);
    assert.ok(filas <= MAXIMO / 2);
  }
});

test("cada familia queda junta cuando cabe, y la mesa no se alarga de más", () => {
  const { asientos, fichas, filas } = acomodar(de(1, 2, 1, 3));
  assert.equal(filas, 4);
  for (const i of [0, 1, 2, 3]) {
    assert.equal(new Set(asientos.filter((a) => a.familia === i).map((a) => a.lado)).size, 1);
  }
  assert.deepEqual(
    fichas.map((f) => [f.nombre, f.cuantos]),
    [
      ["Familia0", 1],
      ["Familia1", 2],
      ["Familia2", 1],
      ["Familia3", 3],
    ],
  );
});

test("la ficha dice solo el primer nombre, si no se confunde con otro", () => {
  const nombres = (...n: string[]) =>
    acomodar(n.map((nombre) => ({ nombre, cuantos: 1 }))).fichas.map((f) => f.nombre);
  assert.deepEqual(nombres("María  Fernanda", "Beto López"), ["María", "Beto"]);
  assert.deepEqual(nombres("Ana Ruiz", "Ana López"), ["Ana Ruiz", "Ana López"]);
  assert.deepEqual(nombres("Tía Lupita", "Don Beto Ruiz", "El Güero", "La prima de Luis", "Mi"), [
    "Tía Lupita",
    "Don Beto",
    "El Güero",
    "La prima de Luis",
    "Mi",
  ]);
});

test("en el panel nadie cambia de silla ni de cara cuando llega o se va alguien", () => {
  const con = (...f: [string, number][]): Familia[] =>
    f.map(([nombre, cuantos]) => ({ nombre, cuantos, clave: nombre }));
  const pasos = [
    con(["Beto", 1], ["Mariana", 2], ["Chuy", 1], ["Karla", 3]),
    con(["Pepe", 2], ["Beto", 1], ["Mariana", 2], ["Chuy", 1], ["Karla", 3]),
    con(["Pepe", 2], ["Beto", 1], ["Mariana", 2], ["Karla", 3]),
    con(["Pepe", 2], ["Beto", 1], ["Mariana", 2], ["Karla", 4], ["Rosa", 5]),
    con(["Pepe", 2], ["Beto", 1], ["Mariana", 1], ["Karla", 2], ["Rosa", 5]),
  ];
  let { asientos } = acomodar(pasos[0]);
  for (const familias of pasos.slice(1)) {
    const ahora = acomodar(familias, asientos);
    const total = familias.reduce((n, f) => n + f.cuantos, 0);
    assert.equal(ahora.asientos.length, Math.min(total, MAXIMO));
    assert.equal(new Set(ahora.asientos.map((a) => `${a.lado}${a.fila}`)).size, ahora.asientos.length);
    assert.equal(new Set(ahora.asientos.map((a) => a.personaje)).size, ahora.asientos.length);
    for (const { clave, cuantos } of familias) {
      const ver = (lista: typeof asientos) =>
        lista.filter((a) => a.clave === clave).map((a) => `${a.lado}${a.fila} ${a.personaje}`);
      const antes = ver(asientos).slice(0, cuantos);
      assert.deepEqual(ver(ahora.asientos).slice(0, antes.length), antes);
    }
    asientos = ahora.asientos;
  }
});

test("si al final vienen menos, quien lleva el nombre no cambia de silla ni de cara", () => {
  const familia = (cuantos: number): Familia[] => [{ nombre: "Karla", cuantos, clave: "karla" }];
  for (const cuantos of [2, 3, 4, 5, 6, 9]) {
    const antes = acomodar(familia(cuantos)).asientos;
    const { asientos } = acomodar(familia(1), antes);
    const quien = ({ lado, fila, personaje }: (typeof antes)[0]) => `${lado}${fila} ${personaje}`;
    assert.deepEqual(asientos.map(quien), antes.filter((a) => a.ancla).map(quien));
  }
});

test("existe la foto de cada pieza que se puede pedir", () => {
  const { asientos } = acomodar([{ cuantos: MAXIMO }]);
  assert.equal(asientos.length, MAXIMO);
  for (const [ambiente, piezas] of Object.entries(medidas.piezas)) {
    for (const pieza of [...Object.keys(piezas), "fondo", "silla-giro"]) {
      assert.ok(existsSync(`public/mesa/${ambiente}/${pieza}.webp`), `${ambiente}/${pieza}`);
    }
    // En la cancha cada lugar tiene su pose: una foto por persona y por lugar.
    const porLugar = Object.keys(piezas).some((p) => /-(izq|der)\d$/.test(p));
    for (const personaje of ["nino", "colitas", ...asientos.map((a) => a.personaje)]) {
      for (const lado of ["izq", "der"]) {
        const fotos = porLugar ? [0, 1, 2, 3, 4].map((f) => `p-${personaje}-${lado}${f}`) : [`p-${personaje}-${lado}`];
        for (const foto of fotos) assert.ok(foto in piezas, `${ambiente}/${foto}`);
      }
      assert.ok(existsSync(`public/mesa/${ambiente}/caras/${personaje}.webp`));
    }
    for (const pieza of ["silla", "tu"]) assert.ok(pieza in piezas, `${ambiente}/${pieza}`);
    assert.ok(existsSync(`public/mesa/${ambiente}/vista.jpg`), `${ambiente}/vista.jpg`);
  }
  for (const [ambiente, comida] of [["noche", "-posada"], ["dia", "-tacos"]]) {
    for (const foto of [`fondo${comida}.webp`, `vista${comida}.jpg`, `plato-izq${comida}.webp`, `plato-der${comida}.webp`, `plato-tu${comida}.webp`]) {
      assert.ok(existsSync(`public/mesa/${ambiente}/${foto}`), `falta ${ambiente}/${foto}`);
    }
  }
});

test("antes de publicar, la vista previa adivina la escena con la regla del Verificador", () => {
  assert.deepEqual(fiestaPrevia("Cheves"), { ambiente: "peda", comida: "" });
  assert.deepEqual(fiestaPrevia(null, "¿Unas cheves el viernes en mi cochera?"), { ambiente: "peda", comida: "" });
  assert.deepEqual(fiestaPrevia("Reta de fut 7", null), { ambiente: "partido", comida: "" });
  assert.deepEqual(fiestaPrevia("Carne asada"), { ambiente: "dia", comida: "" });
  // Si no se sabe qué es, la mesa de día de siempre.
  assert.deepEqual(fiestaPrevia("Comida con la familia"), { ambiente: "dia", comida: "-tacos" });
  assert.deepEqual(fiestaPrevia(null), { ambiente: "dia", comida: "-tacos" });
});

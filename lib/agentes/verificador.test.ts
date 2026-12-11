import assert from "node:assert/strict";
import { test } from "node:test";
import {
  borradorFalso,
  disenoFalso,
  eventoFalso,
  extraccionEsperada,
} from "../datos-falsos";
import {
  evaluarPreguntasFaltantes,
  generarPreguntasFaltantes,
  revisarContrasteYCoherencia,
} from "./verificador";

test("generarPreguntasFaltantes detecta dirección faltante y hora supuesta", () => {
  const preguntas = generarPreguntasFaltantes(
    borradorFalso,
    extraccionEsperada.when,
    { desdeExtractor: true },
  );

  assert.equal(preguntas.length, 2);
  assert.equal(preguntas[0].field, "address");
  assert.match(preguntas[0].text, /El parque/);
  assert.equal(preguntas[1].field, "time");
  assert.equal(preguntas[1].suggestions[0]?.value, "17:00");
});

test("evaluarPreguntasFaltantes marca limpiarHoraSupuesta si la hora supuesta no cabe en las 3 preguntas", () => {
  const res = evaluarPreguntasFaltantes(
    {
      title: null,
      date: null,
      time: "17:00",
      place_name: "El parque",
      address: null,
    },
    {
      desdeExtractor: true,
      when: extraccionEsperada.when,
    },
  );

  assert.equal(res.questions.length, 3);
  assert.ok(!res.questions.some((q) => q.field === "time"));
  assert.equal(res.limpiarHoraSupuesta, true);
});

test("bucle de pregunta: acepta 'Mi casa' y 'Casa' cuando ya respondió el usuario, pero la cuestiona si vino del Extractor", () => {
  const borradorMiCasa = {
    ...eventoFalso,
    address: "Mi casa",
  };

  const desdeExtractor = generarPreguntasFaltantes(borradorMiCasa, null, {
    desdeExtractor: true,
  });
  assert.equal(desdeExtractor.length, 1);
  assert.equal(desdeExtractor[0].field, "address");

  const desdeUsuario = generarPreguntasFaltantes(borradorMiCasa, null, {
    desdeExtractor: false,
  });
  assert.deepEqual(desdeUsuario, []);

  const casaSimple = generarPreguntasFaltantes(
    { ...eventoFalso, address: "Casa" },
    null,
    { desdeExtractor: false },
  );
  assert.deepEqual(casaSimple, []);
});

test("revisarContrasteYCoherencia rechaza colores iguales, horario contradictorio y fecha/hora/lugar en headline", () => {
  assert.equal(
    revisarContrasteYCoherencia(eventoFalso, {
      ...disenoFalso,
      primary: "#123456",
      accent: "#123456",
    }).aprobado,
    false,
  );

  assert.equal(
    revisarContrasteYCoherencia(eventoFalso, {
      ...disenoFalso,
      headline: "Nos vemos esta noche",
    }).aprobado,
    false,
  );

  assert.equal(
    revisarContrasteYCoherencia(eventoFalso, {
      ...disenoFalso,
      tagline: "Te esperamos el 19 de diciembre a las 5 pm",
    }).aprobado,
    false,
  );

  assert.equal(
    revisarContrasteYCoherencia(eventoFalso, disenoFalso).aprobado,
    true,
  );
});

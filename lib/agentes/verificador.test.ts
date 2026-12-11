import assert from "node:assert/strict";
import { test } from "node:test";
import { borradorFalso, disenoFalso, eventoFalso, extraccionEsperada } from "../datos-falsos";
import {
  generarPreguntasFaltantes,
  revisarContrasteYCoherencia,
} from "./verificador";

test("generarPreguntasFaltantes detecta dirección faltante y hora supuesta", () => {
  const preguntas = generarPreguntasFaltantes(
    borradorFalso,
    extraccionEsperada.when,
  );

  assert.equal(preguntas.length, 2);
  assert.equal(preguntas[0].field, "address");
  assert.match(preguntas[0].text, /El parque/);
  assert.equal(preguntas[1].field, "time");
  assert.equal(preguntas[1].suggestions[0]?.value, "17:00");
});

test("generarPreguntasFaltantes limita a máximo 3 preguntas cuando falta todo", () => {
  const preguntas = generarPreguntasFaltantes({
    title: null,
    date: null,
    time: null,
    place_name: null,
    address: null,
  });

  assert.equal(preguntas.length, 3);
});

test("generarPreguntasFaltantes devuelve vacío cuando el evento está completo", () => {
  const preguntas = generarPreguntasFaltantes(eventoFalso);
  assert.deepEqual(preguntas, []);
});

test("revisarContrasteYCoherencia rechaza colores iguales o contradicción de horario", () => {
  const mismoColor = revisarContrasteYCoherencia(eventoFalso, {
    ...disenoFalso,
    primary: "#123456",
    accent: "#123456",
  });
  assert.equal(mismoColor.aprobado, false);

  const contradiccion = revisarContrasteYCoherencia(eventoFalso, {
    ...disenoFalso,
    headline: "Nos vemos esta noche",
  });
  assert.equal(contradiccion.aprobado, false);

  const correcto = revisarContrasteYCoherencia(eventoFalso, disenoFalso);
  assert.equal(correcto.aprobado, true);
});

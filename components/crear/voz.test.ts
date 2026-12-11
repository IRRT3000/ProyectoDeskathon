import assert from "node:assert/strict";
import { test } from "node:test";
import { formatoDeGrabacion, juntarDictado, leerResultados, reloj } from "./voz";

const dicho = (texto: string, isFinal: boolean) => ({
  isFinal,
  0: { transcript: texto },
});

test("lo dictado se junta sin espacios de más", () => {
  assert.equal(juntarDictado("Carne asada ", "", " el sábado"), "Carne asada el sábado");
  assert.equal(juntarDictado("", "  "), "");
});

test("separa lo ya seguro de lo que va a medias", () => {
  assert.deepEqual(
    leerResultados([dicho("Carne asada el sábado", true), dicho(" a las cinco", false)]),
    { seguro: "Carne asada el sábado", aMedias: "a las cinco" },
  );
});

test("el reloj de la grabación", () => {
  assert.equal(reloj(0), "0:00");
  assert.equal(reloj(7.9), "0:07");
  assert.equal(reloj(60), "1:00");
});

test("graba en un formato que entiende Gemini", () => {
  assert.equal(
    formatoDeGrabacion((t) => t === "audio/mp4"),
    "audio/mp4",
  );
  assert.equal(
    formatoDeGrabacion(() => true),
    "audio/webm;codecs=opus",
  );
  assert.equal(
    formatoDeGrabacion(() => false),
    "",
  );
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { invitadosDelChat } from "../datos-falsos";
import {
  armarPromptAsistente,
  MENSAJE_SIN_INVITADOS,
  prepararDatosResumen,
  resumirAsistencia,
} from "./asistente";

test("resumirAsistencia devuelve mensaje por defecto si no hay invitados", async () => {
  const resultado = await resumirAsistencia([]);
  assert.equal(resultado, MENSAJE_SIN_INVITADOS);
});

test("prepararDatosResumen calcula totales y casos con acompañantes", () => {
  const { totales, conAcompanantes } = prepararDatosResumen(invitadosDelChat);

  assert.equal(totales.attending, 7);
  assert.equal(totales.maybe, 1);
  assert.equal(totales.declined, 1);
  assert.deepEqual(conAcompanantes, [
    { name: "Mariana", party_size: 2 },
    { name: "Karla", party_size: 3 },
  ]);
});

test("prepararDatosResumen acepta campos en español (nombre, estado, party_size)", () => {
  const { totales, conAcompanantes } = prepararDatosResumen([
    { nombre: "Karla", estado: "si", party_size: 3 },
    { nombre: "Sofi", estado: "talvez", party_size: 1 },
    { nombre: "Luis", estado: "no", party_size: 1 },
  ]);

  assert.equal(totales.attending, 3);
  assert.equal(totales.maybe, 1);
  assert.equal(totales.declined, 1);
  assert.deepEqual(conAcompanantes, [{ name: "Karla", party_size: 3 }]);
});

test("el Asistente recibe la pregunta como dato, con los totales y sin ids", () => {
  const prompt = armarPromptAsistente(invitadosDelChat, '¿va "Beto"?');
  assert.ok(prompt.includes(JSON.stringify('¿va "Beto"?')));
  assert.ok(prompt.includes('"personas_que_van": 7'));
  for (const g of invitadosDelChat) assert.ok(!prompt.includes(g.id));
  assert.ok(!armarPromptAsistente(invitadosDelChat).includes("Pregunta"));
});

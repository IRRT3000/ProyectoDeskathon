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

test("el Asistente recibe la pregunta como dato, con los totales, los 3 grupos y sin ids", () => {
  const { grupos } = prepararDatosResumen(invitadosDelChat);
  assert.deepEqual(grupos, {
    van: ["Beto", "Mariana y 1 más", "Chuy", "Karla y 2 más"],
    tal_vez: ["Sofi"],
    no_pueden: ["Luis"],
  });

  const prompt = armarPromptAsistente(invitadosDelChat, '¿va "Beto"?');
  assert.ok(prompt.includes(JSON.stringify('¿va "Beto"?')));
  assert.ok(prompt.includes('"personas_que_van": 7'));
  assert.ok(prompt.includes("Karla y 2 más"));
  assert.ok(prompt.includes('"tal_vez": [\n    "Sofi"\n  ]'));
  assert.ok(prompt.includes('"no_pueden": [\n    "Luis"\n  ]'));
  for (const g of invitadosDelChat) assert.ok(!prompt.includes(g.id));
  assert.ok(!armarPromptAsistente(invitadosDelChat).includes("Pregunta"));
});

test("armarPromptAsistente omite tal_vez y no_pueden cuando todos los invitados dijeron que sí", () => {
  const soloSi = [
    { name: "Beto", status: "si" as const, party_size: 1 },
    { name: "Karla", status: "si" as const, party_size: 3 },
  ];
  const prompt = armarPromptAsistente(soloSi, "¿quién va?");

  assert.ok(prompt.includes('"van"'));
  assert.ok(prompt.includes("Karla y 2 más"));
  assert.ok(!prompt.includes("tal_vez"));
  assert.ok(!prompt.includes("no_pueden"));
});

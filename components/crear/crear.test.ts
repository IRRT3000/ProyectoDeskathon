import assert from "node:assert/strict";
import { test } from "node:test";
import { bitacoraFalsa, intakeFalso, invitadosDelChat } from "@/lib/datos-falsos";
import { countGuests } from "@/lib/schema";
import { sentados } from "@/components/mesa/gente";
import { mesa } from "@/components/mesa/kit.mjs";
import { leerPlan, type Avance } from "./api";
import { medidas } from "./imagen";
import { pasos } from "./pasos";
import { avisoDeFalta, juntar, OTRA, revisar } from "./respuestas";

test("cada agente sale una vez, con lo último que hizo", () => {
  assert.deepEqual(pasos(bitacoraFalsa.slice(0, 3)), [
    {
      agente: "Extractor",
      detalle: "Encontré una carne asada y 6 personas que ya contestaron",
      listo: true,
    },
    { agente: "Verificador", detalle: "Revisando que no falte nada", listo: false },
  ]);
  // Un regreso significa que todavía falta trabajo.
  assert.equal(pasos(bitacoraFalsa.slice(0, 7)).at(1)?.listo, false);
  assert.equal(pasos([...bitacoraFalsa].reverse()).every((p) => p.listo), true);
});

test("se sientan los que dijeron que sí, con sus acompañantes", () => {
  const gente = sentados(invitadosDelChat);
  assert.equal(gente.length, countGuests(invitadosDelChat).attending);
  assert.ok(!gente.some((p) => p.nombre === "Sofi" || p.nombre === "Luis"));
});

test("un nombre con código no entra crudo al dibujo", () => {
  const svg = mesa({
    personas: sentados([{ name: "<img src=x onerror=alert(1)>", status: "si", party_size: 1 }]),
  });
  assert.ok(!svg.includes("<img"));
});

test("la imagen se reduce sin deformarse y nunca se agranda", () => {
  assert.deepEqual(medidas(1080, 2400), { ancho: 720, alto: 1600 });
  assert.deepEqual(medidas(300, 400), { ancho: 300, alto: 400 });
  assert.deepEqual(medidas(10, 20000), { ancho: 1, alto: 1600 });
});

test("nadie se sienta antes de que el Extractor termine, y cancelar lo detiene", async () => {
  const avances: Avance[] = [];
  const control = new AbortController();
  const lectura = leerPlan(
    { tipo: "texto", texto: "carne asada" },
    { signal: control.signal, alAvanzar: (a) => avances.push(a) },
  );
  assert.equal(avances[0].invitados.length, 0);
  control.abort();
  await assert.rejects(lectura);
  assert.equal(avances.length, 1);
  assert.equal(intakeFalso.questions.length, 2);
});

test("solo se envía lo contestado, y se dice lo que falta", () => {
  const { questions } = intakeFalso;
  assert.deepEqual(revisar(questions, {}), { respuestas: [], faltan: ["address", "time"] });
  assert.equal(avisoDeFalta(["address", "time"]), "Falta contestar el lugar y la hora.");
  // Elegir "otra hora" sin poner cuál, o escribir solo espacios, no cuenta.
  assert.equal(
    revisar(questions, {
      time: { opcion: OTRA, escrito: "" },
      address: { opcion: null, escrito: "   " },
    }).faltan.length,
    2,
  );
  assert.deepEqual(
    revisar(questions, {
      time: { opcion: "17:00", escrito: "" },
      address: { opcion: null, escrito: " Parque Metropolitano " },
    }).respuestas,
    [
      { field: "address", value: "Parque Metropolitano" },
      { field: "time", value: "17:00" },
    ],
  );
  assert.deepEqual(
    revisar(questions.slice(1), { time: { opcion: OTRA, escrito: "18:30" } }).respuestas,
    [{ field: "time", value: "18:30" }],
  );
});

test("si la API pide un dato otra vez, no se pierde lo contestado", () => {
  const { questions } = intakeFalso;
  const otraVez = { ...questions[0], text: "No encontramos ese parque. ¿Cuál es?" };
  const fecha = { field: "date" as const, text: "¿Qué día es?", suggestions: [] };
  const juntas = juntar(questions, [otraVez, fecha]);
  assert.deepEqual(juntas.map((q) => q.field), ["address", "time", "date"]);
  assert.equal(juntas[0].text, otraVez.text);
});

test("una opción elegida no cuenta si la pregunta vuelve con otras sugerencias", () => {
  const pregunta = (value: string) => ({
    field: "date" as const,
    text: "¿Qué día?",
    suggestions: [{ label: value, value }],
  });
  const contestado = { date: { opcion: "2026-12-12", escrito: "" } };
  assert.deepEqual(revisar([pregunta("2026-12-12")], contestado).faltan, []);
  assert.deepEqual(revisar([pregunta("2026-12-19")], contestado).faltan, ["date"]);
});

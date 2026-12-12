import assert from "node:assert/strict";
import { test } from "node:test";
import { bitacoraFalsa, intakeFalso, invitadosDelChat } from "@/lib/datos-falsos";
import { countGuests, type AgentLog } from "@/lib/schema";
import { enPalabras, sentados } from "@/components/mesa/gente";
import { leerPlan, type Avance } from "./api";
import { medidas } from "./imagen";
import { claro, loUltimo, pasos, resultados } from "./pasos";
import { avisoDeFalta, juntar, opcionesDe, OTRA, revisar } from "./respuestas";

test("cada agente sale una vez, con lo último que hizo", () => {
  assert.deepEqual(pasos(bitacoraFalsa.slice(0, 3)), [
    {
      agente: "Extractor",
      detalle: "Encontré «Carne asada de fin de año»: van 7, 1 tal vez y 1 no puede",
      listo: true,
    },
    { agente: "Verificador", detalle: "Revisando que no falte nada", listo: false },
  ]);
  assert.equal(pasos([...bitacoraFalsa].reverse()).every((p) => p.listo), true);
});

test("mientras el Verificador regresa el trabajo, se ve quién lo manda y quién lo corrige", () => {
  const regresos = (logs: typeof bitacoraFalsa) =>
    pasos(logs).map((p) => [p.agente, p.regreso, p.listo]);
  const alPublicar = bitacoraFalsa.slice(4);
  assert.deepEqual(regresos(alPublicar.slice(0, 3)), [
    ["Diseñador", "recibe", false],
    ["Verificador", "manda", false],
  ]);
  // En cuanto corrige, vuelve su palomita y la flecha se va.
  assert.deepEqual(regresos(alPublicar.slice(0, 4)), [
    ["Diseñador", undefined, true],
    ["Verificador", undefined, false],
  ]);
  // Con la API, el Verificador revisa los datos antes de que empiece el Diseñador.
  const antes = { ...bitacoraFalsa[2], id: 4.5 };
  assert.deepEqual(regresos([antes, ...alPublicar.slice(0, 3)])[0], ["Verificador", "manda", false]);
  // Sin regreso no cambia nada.
  const sin = alPublicar.filter((l) => l.action !== "regreso");
  assert.ok(pasos(sin).every((p) => !p.regreso && p.listo));
});

test("se sientan los que dijeron que sí, con sus acompañantes", () => {
  const familias = sentados(invitadosDelChat);
  assert.equal(
    familias.reduce((n, f) => n + f.cuantos, 0),
    countGuests(invitadosDelChat).attending,
  );
  assert.ok(!familias.some((f) => f.nombre === "Sofi" || f.nombre === "Luis"));
  assert.match(enPalabras(familias), /^Beto; Mariana, 2 personas;/);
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

/** Copiada de una corrida de verdad, donde el Verificador sí regresó el trabajo. */
const deVerdad = (
  [
    ["extractor", "inicio", "Leyendo tu mensaje"],
    ["extractor", "fin", "Encontré «Carne asada de fin de año»"],
    ["verificador", "inicio", "Revisando que no falte nada"],
    ["verificador", "fin", "Todo listo"],
    ["disenador", "inicio", "Eligiendo estilo, colores y textos"],
    ["disenador", "fin", "Estilo casual con colores #7A1F0E y #FFB703"],
    ["verificador", "inicio", "Revisando que el diseño coincida con los datos"],
    ["verificador", "regreso", "Quita la música.. Se lo regresé al Diseñador"],
    ["disenador", "inicio", "Corrigiendo el diseño"],
    ["disenador", "fin", "Corregí el diseño"],
    ["verificador", "inicio", "Revisando que el diseño coincida con los datos"],
    ["verificador", "fin", "Todo coincide. Diseño aprobado"],
    ["verificador", "fin", "Todo coincide. Tu página está publicada"],
  ] as const
).map(([agent, action, detail], i) => ({ ...bitacoraFalsa[0], id: i + 1, agent, action, detail }));

test("el panel recién abierto enseña quién regresó el trabajo y quién lo corrigió", () => {
  const dicen = (logs: typeof deVerdad) => loUltimo(resultados(logs)).map((l) => `${l.agent} ${l.action}`);
  assert.deepEqual(dicen(deVerdad), [
    "disenador fin",
    "verificador regreso",
    "disenador fin",
    "verificador fin",
    "verificador fin",
  ]);
  // Sin regreso, o cuando ya hubo cambios, los tres últimos.
  const sin = deVerdad.filter((l) => l.action !== "regreso");
  assert.equal(dicen(sin).length, 3);
  const cambio = { ...deVerdad[0], id: 20, agent: "anfitrion" as const, action: "cambio" as const };
  assert.deepEqual(dicen([...deVerdad, cambio] as typeof deVerdad), ["verificador fin", "verificador fin", "anfitrion cambio"]);
  // Una pregunta no es un cambio.
  const pregunta = { ...cambio, action: "fin" as const };
  assert.equal(dicen([...deVerdad, pregunta] as typeof deVerdad).length, 5);
  // Falló la corrección y se publicó al segundo intento: lo último es lo último.
  const otraVez: AgentLog[] = [
    ...deVerdad.slice(4, 8),
    { ...deVerdad[9], id: 30, action: "error" },
    ...deVerdad.slice(3, 6).concat(deVerdad.slice(11)).map((l) => ({ ...l, id: l.id + 40 })),
  ];
  assert.equal(loUltimo(resultados(otraVez)).at(-1)?.detail, "Todo coincide. Tu página está publicada");
  // Quien sigue trabajando, o falló, se queda a la vista.
  assert.equal(resultados(deVerdad.slice(0, 5)).at(-1)?.action, "inicio");
});

test("«Todo listo» no se lee dos veces seguidas aunque se haya guardado dos veces", () => {
  const listo = { ...deVerdad[0], agent: "verificador" as const, action: "fin" as const, detail: "Todo listo, ya están todos los datos para diseñar tu página" };
  const logs: AgentLog[] = [
    { ...listo, id: 1 },
    { ...listo, id: 2, action: "inicio", detail: "Revisando que no falte nada" },
    { ...listo, id: 3 },
    { ...listo, id: 4, agent: "disenador", detail: "Estilo casual" },
  ];
  assert.deepEqual(
    resultados(logs).map((l) => l.id),
    [1, 4],
  );
});

test("en la bitácora no salen códigos de color ni puntos de más", () => {
  assert.equal(claro("Estilo casual con colores #7A1F0E y #FFB703"), "Estilo casual");
  assert.equal(claro("El acento (#FFB703) no se lee"), "El acento no se lee");
  assert.equal(claro("No se lee sobre #7A1F0E"), "No se lee sobre ese color");
  assert.equal(claro("Quita la música.. Se lo regresé"), "Quita la música. Se lo regresé");
  assert.equal(claro("de fin de año.+. Se lo regresé"), "de fin de año. Se lo regresé");
  assert.equal(claro("Es a las 6:00 p.m. Estilo casual con rojo y amarillo"), "Es a las 6:00 p.m. Estilo casual con rojo y amarillo");
});

test("las horas de madrugada solo salen si no hay otra", () => {
  const hora = (...value: string[]) => ({
    field: "time" as const,
    text: "¿A qué hora?",
    suggestions: value.map((v) => ({ label: v, value: v })),
  });
  assert.deepEqual(opcionesDe(hora("17:00", "05:00")).map((s) => s.value), ["17:00"]);
  // La primera es la que se pregunta: "¿Es a las 12:00 a.m.?" necesita su "Sí".
  assert.deepEqual(opcionesDe(hora("00:00", "12:00")).map((s) => s.value), ["00:00", "12:00"]);
});

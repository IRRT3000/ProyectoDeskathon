import assert from "node:assert/strict";
import { test } from "node:test";
import { cambiar } from "./ejemplo";

const evento = { time: "17:00", end_time: null, place_name: null, address: "Parque Metropolitano, Zapopan", bring_items: ["Una silla"] };
const pedir = (pedido: string) => cambiar(evento, pedido);

test("el ejemplo respeta la hora que se pide", () => {
  assert.equal(pedir("cámbialo a las 6").event.time, "18:00");
  assert.equal(pedir("mejor a las 7:30").event.time, "19:30");
  assert.equal(pedir("a las 8 y media").event.time, "20:30");
  assert.equal(pedir("a las 11 de la mañana").event.time, "11:00");
  assert.deepEqual(pedir("que termine a las 10").event, { end_time: "22:00" });
  assert.deepEqual(pedir("cámbialo a las 7").chat.changes, [
    { label: "Hora", before: "5:00 p.m.", after: "7:00 p.m." },
  ]);
});

test("solo agrega a la lista lo que se menciona", () => {
  const { event, chat } = pedir("cámbialo a las 6 y que cada quien lleve refresco");
  assert.deepEqual(event, { time: "18:00", bring_items: ["Una silla", "Un refresco"] });
  assert.match(chat.whatsapp_text!, /6:00 p\.m\. Y cada quien lleve un refresco, porfa 🔥$/);
  assert.equal(pedir("que traigan hielo").event.bring_items?.at(-1), "Hielo");
});

test("si no hay nada que cambiar, no inventa un cambio", () => {
  assert.equal(pedir("cámbialo a las 5").chat.whatsapp_text, null);
  assert.deepEqual(pedir("hazlo más divertido").chat.changes, []);
});

test("frases que se entendían al revés", () => {
  assert.equal(pedir("cámbialo a las 7 a mi casa").event.time, "19:00");
  assert.equal(pedir("cámbialo para las 7").event.time, "19:00");
  assert.deepEqual(pedir("ya no lleven silla").event, { bring_items: [] });
  assert.deepEqual(pedir("cámbialo a las 7:75").chat.changes, []);
  const largo = pedir(`que lleven ${"algo rico ".repeat(20)}`).event.bring_items!.at(-1)!;
  assert.ok(largo.length <= 80);
});

test("el ejemplo también enseña un cambio a medias y un lugar sin dirección", () => {
  const { event, chat } = pedir("que sea en la terraza de Pau a las 9 y quita a Beto");
  assert.equal(event.place_name, "La terraza de Pau");
  assert.equal(event.time, "21:00");
  assert.match(chat.reply, /No pude quitar a Beto/);
  assert.ok(!chat.changes.some((c) => c.label === "Dirección"));
});

test("el ejemplo no confunde un momento con un lugar, ni un pedido con otro", () => {
  for (const no of ["mejor que sea en la noche", "que sea en domingo", "que no sea en la terraza"]) {
    assert.deepEqual(pedir(no).chat.changes, [], no);
  }
  const { event } = pedir("que lleven hielo y que sea en la terraza de Pau");
  assert.deepEqual(event, { bring_items: ["Una silla", "Hielo"], place_name: "La terraza de Pau" });
});

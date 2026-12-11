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

test("el ejemplo reparte quién lleva qué", () => {
  const { event, chat } = pedir("Beto lleva el hielo y Karla las tortillas");
  assert.deepEqual(event.bring_items, ["Una silla", "Hielo (Beto)", "Tortillas (Karla)"]);
  assert.equal(chat.whatsapp_text, "Quedamos así: Beto lleva hielo; Karla lleva tortillas.");
  assert.deepEqual(pedir("que Beto lleve el hielo").event.bring_items, ["Una silla", "Hielo (Beto)"]);
  assert.deepEqual(pedir("Karla lleva la silla").event.bring_items, ["Silla (Karla)"]);
  assert.deepEqual(pedir("Beto lleva hielo, carbón y Tía Lupita el pan").event.bring_items, [
    "Una silla",
    "Hielo (Beto)",
    "Carbón (Beto)",
    "Pan (Tía Lupita)",
  ]);
  const ya = { ...evento, bring_items: ["Hielo (Beto)"] };
  assert.deepEqual(cambiar(ya, "mejor Karla lleva el hielo").event.bring_items, ["Hielo (Karla)"]);
  const dos = pedir("Beto lleva el hielo y cámbialo a las 6").event;
  assert.deepEqual(dos, { time: "18:00", bring_items: ["Una silla", "Hielo (Beto)"] });
  // Sin nombre sigue siendo para todos.
  assert.equal(pedir("Que cada quien lleve refresco").event.bring_items?.at(-1), "Un refresco");
});

test("el ejemplo entiende la dirección que falta", () => {
  const { event, chat } = pedir("La dirección es Calle Roble 45, Centro");
  assert.deepEqual(event, { address: "Calle Roble 45, Centro" });
  assert.equal(chat.changes[0].label, "Dirección");
  assert.match(chat.whatsapp_text!, /Calle Roble 45, Centro/);
});

test("el ejemplo entiende las formas normales de repartir", () => {
  const conocidos = ["Beto", "Karla", "Sofi"];
  const lista = (pedido: string) => cambiar({ ...evento, bring_items: [] }, pedido, conocidos).event.bring_items;
  const casos: [string, string[]][] = [
    ["Beto lleva el hielo, porfa", ["Hielo (Beto)"]],
    ["Que Beto lleve hielo. Gracias", ["Hielo (Beto)"]],
    ["Beto lleva 2.5 litros de refresco", ["2.5 litros de refresco (Beto)"]],
    ["Beto lleva hielo y ponlo a las 6", ["Hielo (Beto)"]],
    ["Beto lleva hielo y mejor a las 6", ["Hielo (Beto)"]],
    ["Beto lleva hielo y empieza a las 6", ["Hielo (Beto)"]],
    ["Cámbialo a las 6 y que Beto lleve hielo", ["Hielo (Beto)"]],
    ["Beto lleva hielo y Karla también", ["Hielo (Beto y Karla)"]],
    ["Beto lleva hielo y Coca Cola", ["Hielo (Beto)", "Coca Cola (Beto)"]],
    ["Mejor Beto lleva el hielo", ["Hielo (Beto)"]],
    ["Ahora Karla lleva el hielo", ["Hielo (Karla)"]],
    ["beto lleva el hielo y karla las tortillas", ["Hielo (Beto)", "Tortillas (Karla)"]],
    ["Papá de Sofi lleva el pan", ["Pan (Papá de Sofi)"]],
    ["Karla P. lleva las tortillas", ["Tortillas (Karla P.)"]],
    ["Beto y Karla llevan el hielo", ["Hielo (Beto y Karla)"]],
    ["Que Pepe y Toño lleven carbón", ["Carbón (Pepe y Toño)"]],
    ["Todos traigan hielo", ["Hielo"]],
  ];
  for (const [pedido, quedan] of casos) assert.deepEqual(lista(pedido), quedan, pedido);
  assert.deepEqual(pedir("Beto lleva hielo y ya no lleven silla").event.bring_items, ["Hielo (Beto)"]);
});

test("lo que no cabe en la lista no se anuncia, y nadie pierde su nombre", () => {
  const llena = { ...evento, bring_items: Array.from({ length: 12 }, (_, i) => `Cosa ${i}`) };
  const { event, chat } = cambiar(llena, "Beto lleva hielo y Karla la cosa 1");
  assert.equal(event.bring_items?.[1], "Cosa 1 (Karla)");
  assert.doesNotMatch(chat.whatsapp_text!, /hielo/);
  assert.match(chat.reply, /no caben/);
  const largo = pedir(`Karla lleva ${"platos hondos ".repeat(10)}`).event.bring_items!.at(-1)!;
  assert.ok(largo.length <= 80 && largo.endsWith("(Karla)"), largo);
});

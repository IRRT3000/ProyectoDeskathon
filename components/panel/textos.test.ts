import assert from "node:assert/strict";
import { test } from "node:test";
import { invitadosFalsos, panelFalso } from "@/lib/datos-falsos";
import { comoVan, invitacion, losDemas, porWhatsApp, recordatorio, titular } from "./textos";

const { event } = panelFalso;
const renglones = (g: typeof invitadosFalsos) =>
  recordatorio(event, g).map(({ a, texto }) => (a ? `${a}: ${texto}` : texto));
const cambiar = (cambio: Partial<(typeof invitadosFalsos)[0]>, ...nombres: string[]) =>
  invitadosFalsos.map((g) => (nombres.includes(g.name) ? { ...g, ...cambio } : g));
const todosDijeron = invitadosFalsos.map((g) => ({ ...g, source: "web" as const }));

test("el panel dice cuántos van, quién ya confirmó y quién falta", () => {
  assert.equal(titular(invitadosFalsos), "Van 8 personas");
  assert.equal(comoVan(invitadosFalsos), "3 ya confirmaron y 5 sin confirmar");
  assert.equal(losDemas(invitadosFalsos), "Sofi dijo que tal vez. Luis no puede ir.");
  assert.equal(comoVan(todosDijeron), "Ya confirmaron los 8");
  assert.equal(comoVan(cambiar({ source: "chat" }, "Mariana", "Diana")), "Nadie ha confirmado todavía");
  assert.equal(titular([]), "Todavía no contesta nadie");
  assert.equal(comoVan([]), null);
  assert.equal(titular(cambiar({ status: "no" }, "Beto", "Mariana", "Chuy", "Karla", "Diana")), "Todavía no va nadie");
});

test("el recordatorio solo nombra a quien falta", () => {
  assert.deepEqual(renglones(invitadosFalsos).slice(0, 2), [
    "Beto, Chuy y Karla: ¿confirman que van?",
    "Sofi: ¿ya sabes si vas?",
  ]);
  assert.equal(renglones(cambiar({ source: "web" }, "Beto", "Chuy"))[0], "Karla: ¿confirmas que vas?");
  assert.equal(renglones(todosDijeron)[0], "Sofi: ¿ya sabes si vas?");
  assert.deepEqual(renglones(todosDijeron.filter((g) => g.status !== "talvez")), []);
});

test("los mensajes llevan el enlace público completo", () => {
  const url = new URL(porWhatsApp(invitacion(event), "https://x.mx/e/carne"));
  assert.equal(url.hostname, "wa.me");
  const texto = url.searchParams.get("text")!;
  assert.match(texto, /Carne asada de fin de año\nsábado 19 de diciembre, 5:00 p\.m\., /);
  assert.ok(texto.endsWith("\nhttps://x.mx/e/carne"));
});

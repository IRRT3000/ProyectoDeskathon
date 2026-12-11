import assert from "node:assert/strict";
import { test } from "node:test";
import { invitadosFalsos, panelFalso } from "@/lib/datos-falsos";
import { interpretarUltimo } from "./llave";
import { comoVan, invitacion, losDemas, noticia, porWhatsApp, recordatorio, titular } from "./textos";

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
  assert.equal(renglones(cambiar({ source: "web" }, "Beto", "Chuy"))[0], "Karla: ¿confirmas que van?");
  assert.equal(renglones(todosDijeron)[0], "Sofi: ¿ya sabes si vas?");
  assert.deepEqual(renglones(todosDijeron.filter((g) => g.status !== "talvez")), []);
});

test("la noticia dice quién acaba de confirmar", () => {
  const con = (...n: string[]) => cambiar({ status: "si", source: "web" }, ...n);
  assert.equal(noticia(invitadosFalsos, invitadosFalsos, false), null);
  assert.equal(noticia(invitadosFalsos, con("Karla"), false), "Karla confirmó con 2 más");
  assert.equal(noticia(invitadosFalsos, con("Sofi"), false), "Sofi confirmó");
  assert.equal(noticia(invitadosFalsos, con("Beto", "Karla"), false), "Confirmaron Beto y Karla");
  assert.equal(noticia(invitadosFalsos, con("Beto", "Karla"), true), "Mientras no estabas: Beto y Karla");
  assert.equal(noticia(invitadosFalsos, con("Beto", "Karla", "Chuy", "Sofi"), false), "Confirmaron Beto, Chuy y 2 más");
});

test("los mensajes llevan el enlace público completo", () => {
  const url = new URL(porWhatsApp(invitacion(event), "https://x.mx/e/carne"));
  assert.equal(url.hostname, "wa.me");
  const texto = url.searchParams.get("text")!;
  assert.match(texto, /Carne asada de fin de año\nsábado 19 de diciembre, 5:00 p\.m\., Parque Metropolitano\nConfirma aquí:/);
  assert.ok(texto.endsWith("\nhttps://x.mx/e/carne"));
});

test("el inicio solo ofrece un panel si lo guardado está completo", () => {
  const bueno = { slug: "carne-asada-k7m2", titulo: "Carne asada" };
  assert.deepEqual(interpretarUltimo(JSON.stringify(bueno)), bueno);
  for (const malo of [null, "", "{}", "no es json", '{"slug":"","titulo":"x"}', '{"slug":"a"}']) {
    assert.equal(interpretarUltimo(malo), null);
  }
});

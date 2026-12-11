import assert from "node:assert/strict";
import { test } from "node:test";
import { invitadosFalsos, panelFalso } from "@/lib/datos-falsos";
import { interpretarUltimo } from "./llave";
import { comoVan, direccionDeAntes, EJEMPLOS, ejemplosPara, horasClaras, invitacion, losDemas, noticia, porWhatsApp, recordatorio, titular, verEjemplos } from "./textos";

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
  assert.equal(comoVan(cambiar({ source: "chat" }, "Mariana", "Diana")), "Lo dijeron en el chat. Falta que confirmen.");
  const solo = invitadosFalsos.filter((g) => g.name === "Karla");
  assert.equal(comoVan(solo), "Lo dijo en el chat. Falta que confirme.");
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
  const dice = (ahora: typeof invitadosFalsos, ausente = false) =>
    noticia(invitadosFalsos, ahora, ausente)?.replaceAll("\u00a0", " ");
  assert.equal(dice(con("Karla")), "Karla confirmó con 2 más. Ya son 6 de 8.");
  assert.equal(dice(con("Sofi")), "Sofi confirmó. Ya son 4 de 9.");
  assert.equal(dice(con("Beto", "Karla")), "Confirmaron Beto y Karla. Ya son 7 de 8.");
  assert.equal(dice(con("Beto", "Karla"), true), "Mientras no estabas: Beto y Karla. Ya son 7 de 8.");
  assert.equal(dice(con("Beto", "Karla", "Chuy", "Sofi")), "Confirmaron Beto, Chuy y 2 más. Ya son los 9.");
  // Con Sofi en "tal vez" no se dice "todos": a ella todavía se le pregunta.
  const casi = cambiar({ source: "web" }, "Beto", "Chuy");
  const listos = cambiar({ source: "web" }, "Beto", "Chuy", "Karla");
  assert.equal(noticia(casi, listos, false)!.replaceAll("\u00a0", " "), "Karla confirmó con 2 más. Ya son los 8.");
  const solo = [{ ...invitadosFalsos[0], status: "si" as const, party_size: 1 }];
  assert.equal(noticia([], solo.map((g) => ({ ...g, source: "web" as const })), false), `${solo[0].name} confirmó.`);
  // El nombre se recorta; la cuenta, nunca.
  const largo = con("Beto").map((g) => (g.name === "Beto" ? { ...g, name: "Maximilianoguadalupehernandez" } : g));
  assert.match(dice(largo)!, /^Maximilianoguadalupeh… confirmó\. Ya son 4 de 8\.$/);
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

test("las horas se leen igual en toda la página y en WhatsApp", () => {
  assert.equal(horasClaras("Ahora es a las 9:00 PM."), "Ahora es a las 9:00 p.m.");
  assert.equal(horasClaras("A las 9 pm, no a las 10:30 a. m."), "A las 9 p.m., no a las 10:30 a.m.");
  assert.equal(horasClaras("Moví la hora a las 20:00. Antes, 7:00 PM (19:00)"), "Moví la hora a las 8:00 p.m. Antes, 7:00 p.m.");
  assert.equal(horasClaras("A las 21:00 horas."), "A las 9:00 p.m.");
  assert.equal(horasClaras("7:00 PM (19:00 hrs) y termina 00:30"), "7:00 p.m. y termina 12:30 a.m.");
  assert.equal(horasClaras("de 12:00 a 17:00 o de 17:00 a 21:00"), "de 12:00 p.m. a 5:00 p.m. o de 5:00 p.m. a 9:00 p.m.");
  assert.equal(horasClaras("a las 20:00 a más tardar"), "a las 8:00 p.m. a más tardar");
  assert.equal(horasClaras("A las 6:00 p.m. en Parque 5 amigos"), "A las 6:00 p.m. en Parque 5 amigos");
});

test("si cambia el lugar y no la dirección, se avisa", () => {
  const a = (after: string, reply = "Listo.", otro?: string) =>
    direccionDeAntes(
      {
        changes: [{ label: "Lugar", before: null, after }, ...(otro ? [{ label: otro, before: null, after: "x" }] : [])],
        reply,
      },
      { address: "Parque Metropolitano, Zapopan" },
    );
  const avisa = { direccion: "Parque Metropolitano, Zapopan", yaLoDijo: false };
  assert.deepEqual(a("Terraza de Pau"), avisa);
  assert.deepEqual(a("Casa del organizador"), avisa);
  // Decir que cambió la dirección no la cambia.
  assert.deepEqual(a("Casa de Pau", "Listo, cambié la dirección a Casa de Pau."), avisa);
  assert.equal(a("Terraza de Pau", "Listo. La dirección sigue igual; pásamela.")?.yaLoDijo, true);
  assert.equal(a("Terraza de Pau", "Listo.", "Dirección"), null);
  assert.equal(a("El parque"), null);
});

test("si el lugar nuevo quedó como dirección, sale el botón sin la frase del mapa", () => {
  const changes = [{ label: "Lugar", before: "Parque Metropolitano", after: "Terraza de Pau" }];
  const reply = "Listo, ahora es en la Terraza de Pau. ¿Cuál es la dirección nueva?";
  const a = (address: string) => direccionDeAntes({ changes, reply }, { address });
  assert.deepEqual(a("Terraza de Pau"), { direccion: "Terraza de Pau", yaLoDijo: true });
  // Mientras la pantalla todavía tiene el evento de antes.
  assert.equal(a("Parque Metropolitano, Zapopan")?.yaLoDijo, true);
  assert.equal(a("Terraza de Pau, Calle Roble 45"), null);
});

test("los ejemplos se esconden mientras hay texto y vuelven si el cuadro queda vacío", () => {
  assert.equal(verEjemplos(""), true);
  assert.equal(verEjemplos("   \n"), true);
  assert.equal(verEjemplos("Cámbialo"), false);
  assert.equal(verEjemplos(EJEMPLOS[0]), false);
  // Al repartir o al dar la dirección que falta no sirven.
  assert.equal(verEjemplos("", { repartir: true }), false);
  assert.equal(verEjemplos("", { pendiente: true }), false);
  // Junto a la respuesta a una pregunta tampoco.
  assert.equal(verEjemplos("", { respuesta: true }), false);
  // Caben en una fila a 375 px: que no crezcan sin querer.
  assert.ok(EJEMPLOS.join("").length <= 41);
});

test("la hora del ejemplo nunca es la que ya tiene el evento", () => {
  assert.deepEqual(ejemplosPara(null), EJEMPLOS);
  assert.deepEqual(ejemplosPara("18:00"), EJEMPLOS);
  assert.deepEqual(ejemplosPara("19:30"), EJEMPLOS);
  assert.deepEqual(ejemplosPara("19:00"), ["Cámbialo a las 8", EJEMPLOS[1]]);
  assert.deepEqual(ejemplosPara("07:00:00"), ["Cámbialo a las 8", EJEMPLOS[1]]);
  assert.ok(ejemplosPara("19:00").join("").length <= 41);
});

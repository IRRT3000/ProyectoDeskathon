import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { disenoFalso, eventoFalso } from "../datos-falsos";
import { ErrorDb } from "../db";
import {
  aplicarReglasPlantilla,
  crearDisenoSeguro,
  detectarEscenaEvento,
  disenarYVerificar,
  fraseDiseno,
  fraseEscena,
  nombreColor,
} from "./disenador";

test("aplicarReglasPlantilla asegura casual + 🔥 para carne asada y fiesta + 🎂 para cumpleaños", () => {
  const carne = aplicarReglasPlantilla(
    { title: "Carne asada de fin de año", description: null },
    { ...disenoFalso, template: "fiesta", emoji: "🥩" },
  );
  assert.equal(carne.template, "casual");
  assert.equal(carne.emoji, "🔥");

  const cumple = aplicarReglasPlantilla(
    { title: "Cumpleaños de Sofi", description: null },
    { ...disenoFalso, template: "casual", emoji: "🎈" },
  );
  assert.equal(cumple.template, "fiesta");
  assert.equal(cumple.emoji, "🎂");
});

test("crearDisenoSeguro devuelve diseño válido con reglas de plantilla y datos reales", () => {
  const seguroCarne = crearDisenoSeguro(eventoFalso);
  assert.equal(seguroCarne.template, "casual");
  assert.equal(seguroCarne.emoji, "🔥");
  // La página ya muestra el título arriba: aquí no se repite.
  assert.equal(seguroCarne.headline, "Se prende el carbón");

  const seguroCumple = crearDisenoSeguro({
    title: "Cumple de Luis",
    description: null,
  });
  assert.equal(seguroCumple.template, "fiesta");
  assert.equal(seguroCumple.emoji, "🎂");
});

test("el título decide el estilo: una boda con carne asada sigue siendo boda", () => {
  const boda = { title: "Boda de Ana y Luis", description: "Habrá carne asada" };
  const elegido = { ...disenoFalso, template: "elegante" as const, emoji: "💍" };
  assert.deepEqual(aplicarReglasPlantilla(boda, elegido), elegido);
  assert.equal(crearDisenoSeguro(boda).template, "elegante");

  const cumple = { title: "Cumple de Sofi", description: "Va a haber parrillada" };
  assert.equal(aplicarReglasPlantilla(cumple, disenoFalso).emoji, "🎂");
});

test("la bitácora dice los colores con palabras", () => {
  const nombres = ["#B3261E", "#FFC247", "#1D4ED8", "#7C2D92", "#111111", "#1E3A34", "#D4AF37"];
  assert.deepEqual(nombres.map(nombreColor), [
    "rojo",
    "amarillo",
    "azul",
    "morado",
    "negro",
    "verde",
    "dorado",
  ]);
  assert.equal(
    fraseDiseno(eventoFalso, { ...disenoFalso, template: "casual" }),
    "Estilo casual, en rojo carbón y amarillo",
  );
  assert.equal(
    fraseDiseno(
      { title: "Café", description: null },
      { ...disenoFalso, primary: "#1D4ED8", accent: "#2563EB" },
    ),
    "Estilo fiesta, en azul",
  );
});

const json = (cuerpo: unknown, status = 200, headers = {}) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });

/** IA y base falsas: nada sale a internet. `null` en `ia` = la IA falla. */
function simular(t: TestContext, ia: (object | null)[], inicios = 1) {
  const falsas = {
    ANTHROPIC_API_KEY: "falsa",
    GOOGLE_GENERATIVE_AI_API_KEY: "falsa",
    SUPABASE_URL: "https://base.test",
    SUPABASE_SECRET_KEY: "falsa",
  };
  const antes = { ...process.env };
  Object.assign(process.env, falsas);
  t.after(() => {
    for (const llave of Object.keys(falsas)) {
      if (antes[llave] === undefined) delete process.env[llave];
      else process.env[llave] = antes[llave];
    }
  });
  t.mock.method(console, "error", () => {});

  const bitacora: { agent: string; action: string; detail: string }[] = [];
  const pedidos: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string | URL, init?: RequestInit) => {
    const direccion = String(url);
    if (direccion.startsWith("https://base.test/")) {
      if (init?.method === "HEAD") {
        return new Response(null, { headers: { "content-range": `0-0/${inicios}` } });
      }
      const fila = JSON.parse(String(init?.body));
      bitacora.push(fila);
      return json({ ...fila, id: bitacora.length, created_at: "2026-12-11T18:00:00Z" });
    }
    if (direccion.startsWith("https://api.anthropic.com/")) {
      pedidos.push(String(init?.body));
      const salida = ia.shift();
      if (salida) {
        return json({
          type: "message",
          id: "m1",
          model: "falso",
          role: "assistant",
          content: [{ type: "text", text: JSON.stringify(salida) }],
          stop_reason: "end_turn",
          stop_sequence: null,
          usage: { input_tokens: 1, output_tokens: 1 },
        });
      }
    }
    return json({ error: { type: "invalid_request_error", message: "sin saldo" } }, 400);
  });
  return { bitacora, pedidos };
}

const propuesta = { ...disenoFalso, correccion_hecha: null };

test("si la IA no contesta, se publica con el diseño seguro y la bitácora cierra con fin", async (t) => {
  const { bitacora } = simular(t, []);
  assert.deepEqual(await disenarYVerificar(eventoFalso), crearDisenoSeguro(eventoFalso));
  assert.equal(bitacora.at(-1)?.action, "fin");
  assert.ok(!bitacora.some((fila) => fila.action === "error"));
});

test("si solo falla la revisión, se conserva el diseño", async (t) => {
  const { bitacora } = simular(t, [propuesta, null]);
  const diseno = await disenarYVerificar(eventoFalso);
  assert.equal(diseno.tagline, disenoFalso.tagline);
  assert.deepEqual([bitacora.at(-1)?.agent, bitacora.at(-1)?.action], ["verificador", "fin"]);
});

test("el regreso se lee corto, el Diseñador recibe el motivo completo y dice qué corrigió", async (t) => {
  const motivo = `El tagline habla de ${"una alberca con toboganes y ".repeat(8)}no existe`;
  const { bitacora, pedidos } = simular(t, [
    propuesta,
    { aprobado: false, motivo },
    { ...propuesta, correccion_hecha: "Quité la alberca (#B3261E).." },
    { aprobado: true, motivo: null },
  ]);
  const diseno = await disenarYVerificar(eventoFalso);
  assert.ok(!("correccion_hecha" in diseno));
  assert.equal(pedidos.length, 4);
  assert.ok(pedidos[2].includes(motivo));
  const regreso = bitacora.find((fila) => fila.action === "regreso");
  assert.ok(regreso && regreso.detail.length <= 70);
  assert.ok(bitacora.some((fila) => fila.detail === "Quité la alberca."));
});

test("si la primera vuelta tardó más de 40 s, ya no pide otra versión", async (t) => {
  const { pedidos } = simular(t, [propuesta, { aprobado: false, motivo: "No va" }]);
  const real = Date.now;
  t.mock.method(Date, "now", () => real() + pedidos.length * 21_000);
  assert.deepEqual(await disenarYVerificar(eventoFalso), crearDisenoSeguro(eventoFalso));
  assert.equal(pedidos.length, 2);
});

test("el tope de solicitudes sí detiene la publicación", async (t) => {
  simular(t, [propuesta], 1000);
  await assert.rejects(disenarYVerificar(eventoFalso), ErrorDb);
});

test("escenas 3D: un chat de cheves da peda y registra el motivo legible en la bitácora", async (t) => {
  const eventoPeda = {
    ...eventoFalso,
    title: "Una pedita en mi casa",
    description: "Traigan cheves y pisto",
    bring_items: ["Cheves"],
  };
  assert.equal(detectarEscenaEvento(eventoPeda), "peda");
  assert.equal(crearDisenoSeguro(eventoPeda).escena, "peda");
  assert.equal(
    fraseEscena("asada", "hablan de la parrilla y el parque"),
    "Elegí la escena de carne asada: hablan de la parrilla y el parque.",
  );
  assert.equal(
    fraseEscena("peda", "hablan de cheves y botanas"),
    "Elegí la escena de reunión con cheves: hablan de cheves y botanas.",
  );

  const { bitacora } = simular(t, [
    {
      ...disenoFalso,
      template: "casual",
      emoji: "🍻",
      escena: "peda",
      motivo_escena: "hablan de cheves y botanas",
      correccion_hecha: null,
    },
    { aprobado: true, motivo: null },
  ]);
  const diseno = await disenarYVerificar(eventoPeda);
  assert.equal(diseno.escena, "peda");
  assert.ok(!("motivo_escena" in diseno));
  assert.ok(
    bitacora.some(
      (fila) =>
        fila.agent === "disenador" &&
        fila.action === "fin" &&
        fila.detail === "Elegí la escena de reunión con cheves: hablan de cheves y botanas.",
    ),
  );
});

test("escenas 3D: partido es JUGAR fútbol (reta/cancha), excluye otros deportes y ver por TV no da partido", async (t) => {
  const eventoReta = {
    ...eventoFalso,
    title: "Reta de fut 7 en la cancha",
    description: "Armamos cascarita con el grupo",
    bring_items: [],
  };
  assert.equal(detectarEscenaEvento(eventoReta), "partido");
  const seguroPartido = crearDisenoSeguro(eventoReta);
  assert.equal(seguroPartido.escena, "partido");
  assert.equal(seguroPartido.headline, "Se arma la reta");
  assert.equal(seguroPartido.tagline, "Aparta tu lugar y nos vemos en la cancha.");

  // Una reta con caguamas sigue siendo partido
  assert.equal(
    detectarEscenaEvento({
      title: "Reta con caguamas",
      description: "En las canchas del parque",
    }),
    "partido",
  );

  // Otros deportes o videojuegos NO son partido
  assert.equal(detectarEscenaEvento({ title: "Reta de básquet", description: null }), undefined);
  assert.equal(detectarEscenaEvento({ title: "Torneo de FIFA", description: "En la casa" }), undefined);
  assert.equal(detectarEscenaEvento({ title: "Noche de dominó", description: null }), undefined);
  assert.equal(detectarEscenaEvento({ title: "Partido de pádel", description: null }), undefined);

  // Ver partido por TV: peda si hay cheves, asada si no
  assert.equal(
    detectarEscenaEvento({ title: "Ver la final", description: "Traigan cheves a la casa" }),
    "peda",
  );
  assert.equal(
    detectarEscenaEvento({ title: "Ver el clásico por TV", description: "En la sala" }),
    "asada",
  );

  const { bitacora } = simular(t, [
    {
      ...disenoFalso,
      template: "casual",
      emoji: "⚽",
      escena: "partido",
      motivo_escena: "van a jugar fut 7 en la cancha",
      correccion_hecha: null,
    },
    { aprobado: true, motivo: null },
  ]);
  const diseno = await disenarYVerificar(eventoReta);
  assert.equal(diseno.escena, "partido");
  assert.ok(
    bitacora.some(
      (fila) =>
        fila.agent === "disenador" &&
        fila.action === "fin" &&
        fila.detail === "Elegí la escena de la reta: van a jugar fut 7 en la cancha.",
    ),
  );
});

test("escenas 3D: no mete reuniones familiares, botanas, Chela ni taquiza en peda/asada, y prioriza escena en respaldo", () => {
  assert.equal(detectarEscenaEvento(eventoFalso), "asada");
  assert.equal(crearDisenoSeguro(eventoFalso).escena, "asada");

  assert.equal(
    detectarEscenaEvento({ title: "Cumpleaños de Sofi", description: "Habrá pastel" }),
    "cumple",
  );
  assert.equal(
    crearDisenoSeguro({ title: "Cumple de Luis", description: null }).escena,
    "cumple",
  );

  assert.equal(
    detectarEscenaEvento({ title: "Posada del grupo", description: "Fiesta navideña" }),
    "posada",
  );
  assert.equal(
    crearDisenoSeguro({ title: "Posada", description: null }).escena,
    "posada",
  );

  // Carne asada navideña -> posada (tanto en detección como en respaldo seguro)
  assert.equal(
    crearDisenoSeguro({ title: "Carne asada navideña", description: null }).escena,
    "posada",
  );

  assert.equal(
    detectarEscenaEvento({ title: "Boda de Ana y Luis", description: "Habrá carne asada" }),
    "gala",
  );
  assert.equal(
    crearDisenoSeguro({ title: "Cena formal de graduación", description: null }).escena,
    "gala",
  );

  // Falsos positivos que NO deben caer en peda ni asada
  assert.equal(
    detectarEscenaEvento({
      title: "Reunión familiar",
      description: null,
      bring_items: ["Botanas", "Refresco"],
    }),
    undefined,
  );
  assert.equal(
    detectarEscenaEvento({
      title: "Junta de vecinos",
      description: null,
      bring_items: ["Botana"],
    }),
    undefined,
  );
  assert.equal(
    detectarEscenaEvento({
      title: "Comida en casa de Chela",
      description: null,
    }),
    undefined,
  );
  assert.equal(
    detectarEscenaEvento({
      title: "Cena con amigos",
      description: "Lleven algo para tomar",
    }),
    undefined,
  );
  assert.equal(
    detectarEscenaEvento({
      title: "Taquiza",
      description: "Tacos al aire libre",
    }),
    undefined,
  );

  assert.equal(
    detectarEscenaEvento({ title: "Café", description: "Plática tranquila" }),
    undefined,
  );
  assert.equal(
    crearDisenoSeguro({ title: "Café", description: null }).escena,
    undefined,
  );
});

test("disenarYVerificar recorta headline, tagline y emoji largos sin tirar la respuesta", async (t) => {
  simular(t, [
    {
      template: "fiesta",
      primary: "#1D4ED8",
      accent: "#F59E0B",
      emoji: "🎉🥳🍻🔥✨",
      headline: `Celebremos juntos en grande ${"todos ".repeat(15)}`,
      tagline: `Acompáñanos a pasar un gran momento con todo el grupo ${"este plan se va a poner increíble ".repeat(6)}`,
      escena: null,
      motivo_escena: null,
      correccion_hecha: null,
    },
    { aprobado: true, motivo: null },
  ]);

  const diseno = await disenarYVerificar({
    ...eventoFalso,
    title: "Reunión del equipo",
    description: null,
  });
  assert.ok(diseno.emoji.length <= 8);
  assert.ok(diseno.headline.length <= 80);
  assert.ok(diseno.tagline.length <= 160);
});

test("cheves en la cochera: «la cochera» no es poner el lugar y la escena que toca no se regresa", async (t) => {
  const cheves = {
    ...eventoFalso,
    title: "Cheves",
    description: null,
    place_name: "Mi cochera",
    address: "Calle Hidalgo 245, Col. Americana, Guadalajara",
    bring_items: [],
    time: "21:00",
  };
  const disenoCheves = {
    template: "casual",
    primary: "#1E293B",
    accent: "#F59E0B",
    emoji: "🍻",
    headline: "¡Unas cheves en la cochera!",
    tagline: "Vente a pasarla bien con la banda.",
    escena: "peda",
    motivo_escena: "Hablan de cheves.",
    correccion_hecha: null,
  };
  const { bitacora } = simular(t, [
    disenoCheves,
    { aprobado: false, motivo: "El texto incluye el lugar cochera." },
  ]);
  const diseno = await disenarYVerificar(cheves);
  assert.equal(diseno.headline, "¡Unas cheves en la cochera!");
  assert.equal(diseno.escena, "peda");
  assert.ok(!bitacora.some((fila) => fila.action === "regreso"));
  assert.ok(
    bitacora.some((fila) => fila.detail === "Elegí la escena de reunión con cheves: hablan de cheves."),
  );

  // La IA a veces dice que «peda» no es una escena permitida: sí lo es, y es la que toca.
  const otra = simular(t, [
    { ...disenoCheves, headline: "¡Que se armen las cheves!" },
    { aprobado: false, motivo: "El texto usa una escena no permitida." },
  ]);
  const segundo = await disenarYVerificar(cheves);
  assert.equal(segundo.headline, "¡Que se armen las cheves!");
  assert.ok(!otra.bitacora.some((fila) => fila.action === "regreso"));
});

test("si las palabras del evento dicen la escena, el Diseñador no se va a otra al corregir", async (t) => {
  simular(t, [
    {
      template: "casual",
      primary: "#1E293B",
      accent: "#F59E0B",
      emoji: "🍻",
      headline: "¡Que se armen las cheves!",
      tagline: "Vente a pasarla bien con la banda.",
      escena: "asada",
      motivo_escena: "hay carne",
      correccion_hecha: null,
    },
    { aprobado: true, motivo: null },
  ]);
  const diseno = await disenarYVerificar({ ...eventoFalso, title: "Cheves", description: null, bring_items: [] });
  assert.equal(diseno.escena, "peda");
});

test("fraseEscena sigue en minúscula después de los dos puntos", () => {
  assert.equal(
    fraseEscena("partido", "El evento es una reta de fut 7."),
    "Elegí la escena de la reta: el evento es una reta de fut 7.",
  );
  assert.equal(fraseEscena("peda", "FIFA no cuenta"), "Elegí la escena de reunión con cheves: FIFA no cuenta.");
});

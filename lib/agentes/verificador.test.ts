import assert from "node:assert/strict";
import { test } from "node:test";
import {
  borradorFalso,
  disenoFalso,
  eventoFalso,
  extraccionEsperada,
} from "../datos-falsos";
import {
  evaluarPreguntasFaltantes,
  fraseRegreso,
  generarPreguntasFaltantes,
  regresoSinFundamento,
  revisarContrasteYCoherencia,
  textoMencionaLugar,
  verificarEvento,
} from "./verificador";

/** Viernes 11 de diciembre de 2026 en México, aunque en UTC ya sea sábado. */
const ahora = new Date("2026-12-12T02:00:00Z");

test("generarPreguntasFaltantes detecta dirección faltante y hora supuesta", () => {
  const preguntas = generarPreguntasFaltantes(
    borradorFalso,
    extraccionEsperada.when,
    { desdeExtractor: true, ahora },
  );

  assert.equal(preguntas.length, 2);
  assert.equal(preguntas[0].field, "address");
  assert.match(preguntas[0].text, /El parque/);
  assert.equal(preguntas[1].field, "time");
  assert.equal(preguntas[1].suggestions[0]?.value, "17:00");
});

test("evaluarPreguntasFaltantes marca limpiarHoraSupuesta si la hora supuesta no cabe en las 3 preguntas", () => {
  const res = evaluarPreguntasFaltantes(
    {
      title: null,
      date: null,
      time: "17:00",
      place_name: "El parque",
      address: null,
    },
    {
      desdeExtractor: true,
      when: extraccionEsperada.when,
    },
  );

  assert.equal(res.questions.length, 3);
  assert.ok(!res.questions.some((q) => q.field === "time"));
  assert.equal(res.limpiarHoraSupuesta, true);
});

test("bucle de pregunta: acepta 'Mi casa' y 'Casa' cuando ya respondió el usuario, pero la cuestiona si vino del Extractor", () => {
  const borradorMiCasa = {
    ...eventoFalso,
    address: "Mi casa",
  };

  const desdeExtractor = generarPreguntasFaltantes(borradorMiCasa, null, {
    desdeExtractor: true,
    ahora,
  });
  assert.equal(desdeExtractor.length, 1);
  assert.equal(desdeExtractor[0].field, "address");

  const desdeUsuario = generarPreguntasFaltantes(borradorMiCasa, null, {
    desdeExtractor: false,
    ahora,
  });
  assert.deepEqual(desdeUsuario, []);

  const casaSimple = generarPreguntasFaltantes(
    { ...eventoFalso, address: "Casa" },
    null,
    { desdeExtractor: false, ahora },
  );
  assert.deepEqual(casaSimple, []);
});

test("la pregunta de la dirección cambia si el lugar tiene nombre propio", () => {
  const pregunta = (place_name: string) =>
    generarPreguntasFaltantes({ ...borradorFalso, place_name }, null, { ahora })[0].text;
  assert.equal(pregunta("Salón Los Arcos"), "¿Cuál es la dirección de Salón Los Arcos?");
  assert.equal(pregunta("Mi casa"), "Dijeron que es en «Mi casa». ¿Cuál es la dirección?");
  assert.match(pregunta("El parque"), /¿En cuál\?/);
});

test("una fecha que ya pasó se vuelve a preguntar; la de hoy no", () => {
  const preguntas = (date: string) => generarPreguntasFaltantes({ ...eventoFalso, date }, null, { ahora });
  assert.deepEqual(
    preguntas("2026-12-10").map((q) => [q.field, q.text]),
    [["date", "Esa fecha ya pasó. ¿Qué día va a ser?"]],
  );
  assert.deepEqual(preguntas("2026-12-11"), []);
});

test("«el viernes» dicho en viernes: pregunta si es hoy o dentro de 8 días", () => {
  const when = { ...extraccionEsperada.when!, literal: "el viernes", time_assumed: false };
  const [pregunta] = generarPreguntasFaltantes({ ...eventoFalso, date: null }, when, {
    fechaInfo: { yaPaso: false, noCuadra: false, esHoyDudoso: true },
    ahora,
  });
  assert.equal(pregunta.text, "Dijeron «el viernes». ¿Es hoy o dentro de 8 días?");
  assert.deepEqual(pregunta.suggestions, [
    { label: "Hoy, viernes 11", value: "2026-12-11" },
    { label: "El otro viernes 18", value: "2026-12-18" },
  ]);
});

test("una frase de fecha muy larga no rompe las preguntas", () => {
  const when = { ...extraccionEsperada.when!, literal: "el sábado que sigue ".repeat(12) };
  const preguntas = generarPreguntasFaltantes({ ...eventoFalso, date: null }, when, { ahora });
  assert.deepEqual(preguntas.map((q) => q.field), ["date", "time"]);
});

test("fraseRegreso es corta, sin palabras raras y con un solo punto", () => {
  assert.equal(fraseRegreso("Quita la música.."), "Quita la música.");
  assert.equal(fraseRegreso("Quita la música.\u200B"), "Quita la música.");
  assert.equal(
    fraseRegreso("La tagline dice «esta noche», pero es a las 5:00 p.m."),
    "El texto dice «esta noche», pero es a las 5:00 p.m.",
  );
  assert.equal(
    fraseRegreso("El headline y el tagline no van con el color (#FFC247)"),
    "El texto no van con el color.",
  );
  const larga = fraseRegreso("El texto inventa que habrá alberca ".repeat(6));
  assert.ok(larga.length <= 70 && /[^.]\.$/.test(larga));
});

test("revisarContrasteYCoherencia rechaza colores iguales, horario contradictorio y fecha/hora/lugar en headline", () => {
  assert.equal(
    revisarContrasteYCoherencia(eventoFalso, {
      ...disenoFalso,
      primary: "#123456",
      accent: "#123456",
    }).aprobado,
    false,
  );

  assert.equal(
    revisarContrasteYCoherencia(eventoFalso, {
      ...disenoFalso,
      headline: "Nos vemos esta noche",
    }).aprobado,
    false,
  );

  assert.equal(
    revisarContrasteYCoherencia(eventoFalso, {
      ...disenoFalso,
      tagline: "Te esperamos el 19 de diciembre a las 5 pm",
    }).aprobado,
    false,
  );

  assert.equal(
    revisarContrasteYCoherencia(eventoFalso, disenoFalso).aprobado,
    true,
  );
});

test("revisarContrasteYCoherencia rechaza solo pares incompatibles usando nombres legibles y aprueba compatibles o sin escena", () => {
  const boda = {
    ...eventoFalso,
    title: "Boda de Ana y Luis",
    description: "Cena formal",
  };
  const peda = {
    ...eventoFalso,
    title: "Una pedita el sábado",
    description: "Cheves y música",
  };
  const posada = {
    ...eventoFalso,
    title: "Posada del grupo",
    description: "Fiesta navideña",
  };

  // Boda con escena de peda -> rechazada con nombre legible
  const bodaConPeda = revisarContrasteYCoherencia(boda, {
    ...disenoFalso,
    escena: "peda",
  });
  assert.equal(bodaConPeda.aprobado, false);
  assert.match(bodaConPeda.motivo ?? "", /reuni[oó]n con cheves/i);
  assert.match(bodaConPeda.motivo ?? "", /gala/i);

  // Peda con escena de gala -> rechazada
  assert.equal(
    revisarContrasteYCoherencia(peda, { ...disenoFalso, escena: "gala" }).aprobado,
    false,
  );

  // Posada con escena de partido -> rechazada con "la reta"
  const posadaConPartido = revisarContrasteYCoherencia(posada, {
    ...disenoFalso,
    escena: "partido",
  });
  assert.equal(posadaConPartido.aprobado, false);
  assert.match(posadaConPartido.motivo ?? "", /la reta/i);

  // Pares que SÍ conviven (ej. carne asada con escena peda o posada con escena asada) -> no rechaza
  assert.equal(
    revisarContrasteYCoherencia(eventoFalso, { ...disenoFalso, escena: "peda" }).aprobado,
    true,
  );
  assert.equal(
    revisarContrasteYCoherencia(posada, { ...disenoFalso, escena: "asada" }).aprobado,
    true,
  );

  // Escena que cuadra -> aprobada
  assert.equal(
    revisarContrasteYCoherencia(boda, { ...disenoFalso, escena: "gala" }).aprobado,
    true,
  );
  assert.equal(
    revisarContrasteYCoherencia(peda, { ...disenoFalso, escena: "peda" }).aprobado,
    true,
  );

  // Sin escena asignada -> no se rechaza por eso
  assert.equal(
    revisarContrasteYCoherencia(boda, { ...disenoFalso, escena: undefined }).aprobado,
    true,
  );
});

test("una palabra del ambiente no es el lugar; la dirección y el nombre propio sí", () => {
  const cheves = {
    ...eventoFalso,
    title: "Cheves",
    place_name: "Mi cochera",
    address: "Calle Hidalgo 245, Col. Americana, Guadalajara",
  };
  const conTexto = (headline: string) =>
    revisarContrasteYCoherencia(cheves, { ...disenoFalso, headline, escena: "peda" });
  assert.equal(conTexto("¡Unas cheves en la cochera!").aprobado, true);
  assert.equal(conTexto("Nos vemos en la casa").aprobado, true);
  assert.equal(conTexto("Cheves en Calle Hidalgo 245").aprobado, false);

  const colomos = { ...eventoFalso, place_name: "Cancha del Parque Colomos", address: "Parque Colomos, Guadalajara" };
  assert.equal(textoMencionaLugar(colomos, "nos vemos en la cancha"), false);
  assert.equal(textoMencionaLugar(colomos, "la reta en el parque colomos"), true);
  assert.equal(textoMencionaLugar({ place_name: "La cancha", address: null }, "a la cancha"), false);
  assert.equal(textoMencionaLugar({ place_name: "Casa de Beto", address: null }, "en casa de beto"), false);
});

test("un regreso de la IA por «la cochera» o por la escena que sí toca no cuenta", () => {
  const cheves = { ...eventoFalso, title: "Cheves", description: null, bring_items: [], place_name: "Mi cochera", address: "Calle Hidalgo 245, Guadalajara" };
  const diseno = { ...disenoFalso, headline: "¡Unas cheves en la cochera!", escena: "peda" as const };
  assert.equal(regresoSinFundamento(cheves, diseno, "El texto incluye el lugar cochera."), true);
  assert.equal(regresoSinFundamento(cheves, diseno, "El texto usa una escena no permitida."), true);
  // Estos sí cuentan.
  assert.equal(regresoSinFundamento(cheves, { ...diseno, escena: "cumple" }, "La escena no va."), false);
  assert.equal(regresoSinFundamento(cheves, diseno, "Dice «esta noche», pero es a las 5:00 p.m."), false);
  assert.equal(
    regresoSinFundamento(cheves, { ...diseno, tagline: "En Calle Hidalgo 245" }, "El texto trae el lugar."),
    false,
  );
});

test("fraseRegreso quita restos raros de la IA", () => {
  assert.equal(
    fraseRegreso("La escena \"posada\" no va; es una reunión con cheves.</br>"),
    "La escena \"posada\" no va; es una reunión con cheves.",
  );
  assert.equal(fraseRegreso("Es una reunión con cheves.\u0000"), "Es una reunión con cheves.");
  assert.equal(fraseRegreso("Es una reunión con cheves.}"), "Es una reunión con cheves.");
});

test("al publicar sin respuestas nuevas no se escribe otra vez «Todo listo»", async (t) => {
  const antes = { url: process.env.SUPABASE_URL, llave: process.env.SUPABASE_SECRET_KEY };
  process.env.SUPABASE_URL = "https://base.test";
  process.env.SUPABASE_SECRET_KEY = "falsa";
  t.after(() => {
    process.env.SUPABASE_URL = antes.url;
    process.env.SUPABASE_SECRET_KEY = antes.llave;
  });
  t.mock.method(console, "error", () => {});
  const escritos: string[] = [];
  t.mock.method(globalThis, "fetch", async (_url: string | URL, init?: RequestInit) => {
    if (init?.method === "HEAD") return new Response(null, { headers: { "content-range": "0-0/1" } });
    const fila = JSON.parse(String(init?.body));
    escritos.push(fila.detail);
    return new Response(JSON.stringify({ ...fila, id: escritos.length, created_at: "2026-12-11T18:00:00Z" }), {
      headers: { "content-type": "application/json" },
    });
  });
  const listo = { ...eventoFalso, address: "Calle Hidalgo 245, Guadalajara", time: "21:00", date: "2026-12-18" };
  // Al leer el plan sí se dice.
  await verificarEvento(listo, { eventoId: "e1", ahora });
  assert.ok(escritos.some((d) => d.startsWith("Todo listo")));
  // Al publicar sin respuestas nuevas, no otra vez.
  escritos.length = 0;
  const res = await verificarEvento(listo, { eventoId: "e1", registrarSiListo: false, ahora });
  assert.deepEqual(res.questions, []);
  assert.deepEqual(escritos, []);
});

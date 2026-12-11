import assert from "node:assert/strict";
import { test } from "node:test";
import { cieloDe, ciudadesDe, estadoDe, hayPronostico, pedirClima } from "./clima";

test("de la dirección solo sale la ciudad, nunca la calle", () => {
  assert.deepEqual(ciudadesDe("Parque Metropolitano, Zapopan, Jalisco"), ["Zapopan"]);
  assert.deepEqual(ciudadesDe("Calle Roble 45, Centro, Querétaro"), ["Querétaro"]);
  assert.deepEqual(ciudadesDe("Av. Juárez 120, Col. Americana, Guadalajara, Jal., C.P. 44160"), [
    "Guadalajara",
    "Americana",
  ]);
  assert.deepEqual(ciudadesDe("Calle Roble 45, Ciudad de México"), ["Ciudad de México"]);
  assert.deepEqual(ciudadesDe("el parque"), []);
  assert.deepEqual(ciudadesDe("Monterrey, N.L."), ["Monterrey"]);
  assert.deepEqual(ciudadesDe("Guadalajara, Jalisco"), ["Guadalajara"]);
  assert.deepEqual(ciudadesDe("Casa de Beto, Calle Hidalgo"), []);
  assert.deepEqual(ciudadesDe("Salón Los Arcos, Av. Patria 123, Zapopan, Jal."), ["Zapopan"]);
  assert.deepEqual(ciudadesDe("Fiesta, Mérida"), ["Mérida"]);
  assert.deepEqual(ciudadesDe("Casa de Beto, Nuevo León"), []);
});

test("el pronóstico llega hasta 15 días después de hoy", () => {
  assert.equal(hayPronostico("2026-12-11", "2026-12-11"), true);
  assert.equal(hayPronostico("2026-12-11", "2026-12-26"), true);
  assert.equal(hayPronostico("2026-12-11", "2026-12-27"), false);
  assert.equal(hayPronostico("2026-12-11", "2026-12-10"), false);
});

test("el cielo en palabras", () => {
  assert.deepEqual(cieloDe(0), { cielo: "sol", palabras: "soleado" });
  assert.deepEqual(cieloDe(3), { cielo: "nubes", palabras: "nublado" });
  assert.deepEqual(cieloDe(63), { cielo: "lluvia", palabras: "con lluvia" });
  assert.deepEqual(cieloDe(95), { cielo: "lluvia", palabras: "con tormenta" });
});

test("si Open-Meteo falla, tarda o no encuentra la ciudad, no hay clima y no truena", async () => {
  const original = globalThis.fetch;
  try {
    let llamadas = 0;
    globalThis.fetch = (async () => {
      llamadas++;
      throw new Error("sin internet");
    }) as typeof fetch;
    assert.equal(
      await pedirClima("Parque, Zapopan", "2026-12-19", "17:00", "America/Mexico_City"),
      null,
    );
    globalThis.fetch = (async () => new Response("{}", { status: 500 })) as typeof fetch;
    assert.equal(
      await pedirClima("Parque, Tlaquepaque", "2026-12-19", "17:00", "America/Mexico_City"),
      null,
    );
    globalThis.fetch = (async () => Response.json({ results: [] })) as typeof fetch;
    assert.equal(
      await pedirClima("Parque, Tonalá", "2026-12-19", "17:00", "America/Mexico_City"),
      null,
    );
    llamadas = 0;
    globalThis.fetch = (async () => {
      llamadas++;
      return Response.json({});
    }) as typeof fetch;
    assert.equal(await pedirClima("el parque", "2026-12-19", "17:00", "America/Mexico_City"), null);
    assert.equal(llamadas, 0, "sin ciudad no se pregunta nada");
  } finally {
    globalThis.fetch = original;
  }
});

test("el estado de la dirección ayuda a no confundir ciudades", () => {
  assert.equal(estadoDe("Salón, San Pedro, N.L."), "nuevo leon");
  assert.equal(estadoDe("Parque Metropolitano, Zapopan, Jalisco"), "jalisco");
  assert.equal(estadoDe("Casa, Tlaquepaque, Jal."), "jalisco");
  assert.equal(estadoDe("Parque, Zapopan"), null);
});

test("de noche no está soleado, y la llovizna no asusta", () => {
  assert.equal(cieloDe(0, true).palabras, "despejado");
  assert.deepEqual(cieloDe(53), { cielo: "nubes", palabras: "con llovizna" });
});

test("busca sin acentos y se queda con la ciudad grande del estado correcto", async () => {
  const original = globalThis.fetch;
  const pedidas: string[] = [];
  try {
    globalThis.fetch = (async (u: URL) => {
      pedidas.push(String(u));
      if (String(u).includes("geocoding"))
        return Response.json({
          results: [
            { latitude: 1, longitude: 1, population: 500, admin1: "Estado de Yucatán" },
            { latitude: 21, longitude: -89.6, population: 1201000, admin1: "Estado de Yucatán" },
            { latitude: 9, longitude: 9, population: 900000, admin1: "Estado de Jalisco" },
          ],
        });
      return Response.json({
        daily: { weather_code: [0], temperature_2m_max: [33], precipitation_probability_max: [0] },
        hourly: { temperature_2m: Array.from({ length: 24 }, (_, h) => h) },
      });
    }) as typeof fetch;
    const clima = await pedirClima(
      "Quinta, Mérida, Yucatán",
      "2026-12-19",
      "20:00",
      "America/Mexico_City",
    );
    assert.ok(pedidas[0].includes("name=merida"));
    assert.ok(pedidas[1].includes("latitude=21.000"));
    assert.deepEqual(clima, { grados: 20, lluvia: 0, cielo: "sol", palabras: "despejado" });
  } finally {
    globalThis.fetch = original;
  }
});

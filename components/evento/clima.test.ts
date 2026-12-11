import assert from "node:assert/strict";
import { test } from "node:test";
import { cieloDe, ciudadesDe, hayPronostico, pedirClima } from "./clima";

test("de la dirección solo sale la ciudad, nunca la calle", () => {
  assert.deepEqual(ciudadesDe("Parque Metropolitano, Zapopan, Jalisco"), ["Zapopan"]);
  assert.deepEqual(ciudadesDe("Calle Roble 45, Centro, Querétaro"), ["Querétaro"]);
  assert.deepEqual(ciudadesDe("Av. Juárez 120, Col. Americana, Guadalajara, Jal., C.P. 44160"), [
    "Guadalajara",
    "Americana",
  ]);
  assert.deepEqual(ciudadesDe("Calle Roble 45, Ciudad de México"), ["Ciudad de México"]);
  assert.deepEqual(ciudadesDe("el parque"), []);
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
    assert.equal(await pedirClima("Parque, Zapopan", "2026-12-19", "America/Mexico_City"), null);
    globalThis.fetch = (async () => new Response("{}", { status: 500 })) as typeof fetch;
    assert.equal(await pedirClima("Parque, Tlaquepaque", "2026-12-19", "America/Mexico_City"), null);
    globalThis.fetch = (async () => Response.json({ results: [] })) as typeof fetch;
    assert.equal(await pedirClima("Parque, Tonalá", "2026-12-19", "America/Mexico_City"), null);
    llamadas = 0;
    globalThis.fetch = (async () => {
      llamadas++;
      return Response.json({});
    }) as typeof fetch;
    assert.equal(await pedirClima("el parque", "2026-12-19", "America/Mexico_City"), null);
    assert.equal(llamadas, 0, "sin ciudad no se pregunta nada");
  } finally {
    globalThis.fetch = original;
  }
});

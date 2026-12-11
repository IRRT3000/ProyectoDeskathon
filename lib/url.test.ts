import assert from "node:assert/strict";
import { test } from "node:test";
import { bitacoraFalsa, invitadosDelChat } from "./datos-falsos";
import { countGuests } from "./schema";
import {
  DOMINIO_PRODUCCION_DEFECTO,
  construirEnlaceEvento,
  construirEnlaceWhatsApp,
  obtenerOrigenPublico,
  reemplazarLocalhostEnTexto,
} from "./url";

test("obtenerOrigenPublico usa VERCEL_PROJECT_PRODUCTION_URL y nunca deja localhost", () => {
  const prev = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const prevPub = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;

  try {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "evento-ai-eight.vercel.app";
    delete process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
    assert.equal(
      obtenerOrigenPublico("http://localhost:3000"),
      "https://evento-ai-eight.vercel.app",
    );

    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    assert.equal(
      obtenerOrigenPublico("http://localhost:3000"),
      `https://${DOMINIO_PRODUCCION_DEFECTO}`,
    );
    assert.equal(obtenerOrigenPublico("https://x.mx"), "https://x.mx");
  } finally {
    if (prev === undefined) delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    else process.env.VERCEL_PROJECT_PRODUCTION_URL = prev;
    if (prevPub === undefined)
      delete process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
    else process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL = prevPub;
  }
});

test("reemplazarLocalhostEnTexto y construirEnlaceWhatsApp quitan localhost", () => {
  const limpio = reemplazarLocalhostEnTexto(
    "Confirma en http://localhost:3000/e/carne-123",
  );
  assert.equal(
    limpio,
    `Confirma en https://${DOMINIO_PRODUCCION_DEFECTO}/e/carne-123`,
  );

  const wa = new URL(
    construirEnlaceWhatsApp("Cambio a las 6", "carne-123", "http://localhost:3000"),
  );
  assert.equal(wa.hostname, "wa.me");
  const text = wa.searchParams.get("text") ?? "";
  assert.ok(!text.includes("localhost"));
  assert.ok(text.endsWith(construirEnlaceEvento("carne-123")));
});

test("bitacoraFalsa cuadra con el conteo de invitados y el regreso va antes de Corregí el texto", () => {
  const { attending } = countGuests(invitadosDelChat);
  const finExtractor = bitacoraFalsa.find(
    (l) => l.agent === "extractor" && l.action === "fin",
  );
  assert.ok(finExtractor?.detail.includes(`van ${attending}`));

  const idxRegreso = bitacoraFalsa.findIndex(
    (l) => l.agent === "verificador" && l.action === "regreso",
  );
  const idxCorregi = bitacoraFalsa.findIndex(
    (l) => l.agent === "disenador" && l.detail === "Corregí el texto",
  );
  assert.ok(idxRegreso >= 0 && idxCorregi > idxRegreso);
  assert.ok(bitacoraFalsa[idxRegreso].id < bitacoraFalsa[idxCorregi].id);
});

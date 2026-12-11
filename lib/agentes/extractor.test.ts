import assert from "node:assert/strict";
import { test } from "node:test";
import { extraccionEsperada } from "../datos-falsos";
import { ErrorDb } from "../db";
import {
  detectarMediaTypeImagen,
  extraerEvento,
  limpiarExtraccion,
  tienePlanValido,
} from "./extractor";

test("extraerEvento falla si no recibe texto ni imagen", async () => {
  await assert.rejects(() => extraerEvento({}), /al menos texto o una imagen/i);
  await assert.rejects(
    () => extraerEvento({ texto: "   ", imagenBuffer: Buffer.alloc(0) }),
    /al menos texto o una imagen/i,
  );
});

test("detectarMediaTypeImagen reconoce PNG, JPEG y WEBP y rechaza PDF", async () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
  const webp = Buffer.from("RIFF1234WEBP", "ascii");
  const pdf = Buffer.from("%PDF-1.7\n", "ascii");

  assert.equal(detectarMediaTypeImagen(png), "image/png");
  assert.equal(detectarMediaTypeImagen(jpeg), "image/jpeg");
  assert.equal(detectarMediaTypeImagen(webp), "image/webp");
  assert.equal(detectarMediaTypeImagen(pdf), null);

  await assert.rejects(
    () => extraerEvento({ imagenBuffer: pdf }),
    (err: unknown) => err instanceof ErrorDb && err.code === "datos_invalidos",
  );
});

test("limpiarExtraccion acota party_size entre 1 y 20, limpia nombres y limita a 200 invitados", () => {
  const muchos = Array.from({ length: 220 }, (_, i) => ({
    name: `Invitado ${i + 1}`,
    status: "si" as const,
    party_size: 1,
  }));

  const limpia = limpiarExtraccion({
    ...extraccionEsperada,
    guests: [
      { name: "  Ana\nMaliciosa\u200B ", status: "si", party_size: 99 },
      { name: "Beto", status: "si", party_size: 0 },
      ...muchos,
    ],
  });

  assert.equal(limpia.guests[0].name, "Ana Maliciosa");
  assert.equal(limpia.guests[0].party_size, 20);
  assert.equal(limpia.guests[1].party_size, 1);
  assert.equal(limpia.guests.length, 200);
});

test("tienePlanValido devuelve false cuando no se encontró ningún plan", () => {
  assert.equal(
    tienePlanValido({
      title: null,
      description: null,
      when: null,
      place_name: null,
      address: null,
      bring_items: [],
      capacity: null,
      guests: [],
    }),
    false,
  );
  assert.equal(tienePlanValido(extraccionEsperada), true);
});

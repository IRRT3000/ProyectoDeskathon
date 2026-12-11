import assert from "node:assert/strict";
import { test } from "node:test";
import { detectarMediaTypeImagen, extraerEvento } from "./extractor";

test("extraerEvento falla si no recibe texto ni imagen", async () => {
  await assert.rejects(() => extraerEvento({}), /al menos texto o una imagen/i);
  await assert.rejects(
    () => extraerEvento({ texto: "   ", imagenBuffer: Buffer.alloc(0) }),
    /al menos texto o una imagen/i,
  );
});

test("detectarMediaTypeImagen reconoce PNG, JPEG y WEBP", () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
  const webp = Buffer.from("RIFF1234WEBP", "ascii");

  assert.equal(detectarMediaTypeImagen(png), "image/png");
  assert.equal(detectarMediaTypeImagen(jpeg), "image/jpeg");
  assert.equal(detectarMediaTypeImagen(webp), "image/webp");
});

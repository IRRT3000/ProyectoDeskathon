import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ControladorTopeIp,
  MAX_TEXTO_ENTRADA,
  detectarImagenValida,
  resumirErrorSeguro,
  sanitizarTexto,
  textoDentroDeLimite,
} from "./seguridad";

test("ControladorTopeIp permite 30 por hora por IP, bloquea el 31 y no cuenta los rechazados", () => {
  const tope = new ControladorTopeIp(30, 60 * 60 * 1000);
  const inicio = 1_700_000_000_000;

  for (let i = 1; i <= 30; i++) {
    const res = tope.registrarYVerificar("203.0.113.10", inicio + i * 1000);
    assert.equal(res.permitido, true);
    assert.equal(res.total, i);
  }

  const intento31 = tope.registrarYVerificar("203.0.113.10", inicio + 31_000);
  assert.equal(intento31.permitido, false);
  assert.equal(intento31.total, 30);
  // Insistir no alarga el bloqueo: al pasar la hora del primero, ya entra.
  for (let i = 0; i < 5; i++) tope.registrarYVerificar("203.0.113.10", inicio + 40_000 + i);
  assert.equal(
    tope.registrarYVerificar("203.0.113.10", inicio + 60 * 60 * 1000 + 1_500).permitido,
    true,
  );

  // Otra IP distinta sí puede crear
  const otraIp = tope.registrarYVerificar("198.51.100.5", inicio + 32_000);
  assert.equal(otraIp.permitido, true);

  // Después de una hora se libera la ventana
  const unaHoraDespues = tope.registrarYVerificar(
    "203.0.113.10",
    inicio + 60 * 60 * 1000 + 40_000,
  );
  assert.equal(unaHoraDespues.permitido, true);
});

test("detectarImagenValida acepta PNG, JPEG y WebP y rechaza PDFs y otros archivos", () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
  const webp = Buffer.from("RIFF1234WEBP", "ascii");
  const pdf = Buffer.from("%PDF-1.7\n1 0 obj", "ascii");
  const html = Buffer.from("<html><body>hola</body></html>", "utf8");

  assert.equal(detectarImagenValida(png), "image/png");
  assert.equal(detectarImagenValida(jpeg), "image/jpeg");
  assert.equal(detectarImagenValida(webp), "image/webp");
  assert.equal(detectarImagenValida(pdf), null);
  assert.equal(detectarImagenValida(html), null);
});

test("textoDentroDeLimite acepta hasta 20,000 caracteres y rechaza más", () => {
  assert.equal(textoDentroDeLimite("a".repeat(MAX_TEXTO_ENTRADA)), true);
  assert.equal(textoDentroDeLimite("a".repeat(MAX_TEXTO_ENTRADA + 1)), false);
});

test("sanitizarTexto cambia saltos de línea por espacio y quita \\p{Cf}", () => {
  const sucio = "Carne\r\nasada\n\u200B\u202E\uFEFF de\tfin";
  assert.equal(sanitizarTexto(sucio, 80), "Carne asada de fin");
  assert.equal(sanitizarTexto("\u200B\uFEFF\n\r   ", 60), "");
});

test("resumirErrorSeguro solo expone name y code, sin teléfonos ni direcciones", () => {
  const err = Object.assign(
    new TypeError("Falló para Av. Vallarta 1234 tel 3312345678"),
    { code: "23505" },
  );

  const resumen = resumirErrorSeguro(err);
  assert.deepEqual(resumen, { name: "TypeError", code: "23505" });
  assert.ok(!JSON.stringify(resumen).includes("Vallarta"));
  assert.ok(!JSON.stringify(resumen).includes("3312345678"));
});

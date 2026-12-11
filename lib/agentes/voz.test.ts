import assert from "node:assert/strict";
import { test } from "node:test";
import { ErrorDb } from "../db";
import { MAX_UPLOAD_BYTES } from "../schema";
import { detectarAudioValido } from "../seguridad";
import {
  MENSAJE_AUDIO_NO_ENTENDIDO,
  limpiarTranscripcion,
  transcribirNotaDeVoz,
} from "./voz";

test("detectarAudioValido reconoce webm, ogg, wav, mp4/m4a y mp3, y rechaza imágenes y PDF", () => {
  const webm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42]);
  const ogg = Buffer.from("OggS\x00\x02\x00\x00", "ascii");
  const wav = Buffer.from("RIFF1234WAVEfmt ", "ascii");
  const mp4 = Buffer.from([
    0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x4d, 0x34, 0x41, 0x20,
  ]);
  const mp3Id3 = Buffer.from("ID3\x03\x00\x00\x00\x00", "ascii");
  const mp3Sync = Buffer.from([0xff, 0xfb, 0x90, 0x64]);

  const pdf = Buffer.from("%PDF-1.7\n", "ascii");
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
  const webp = Buffer.from("RIFF1234WEBP", "ascii");

  assert.equal(detectarAudioValido(webm), "audio/webm");
  assert.equal(detectarAudioValido(ogg), "audio/ogg");
  assert.equal(detectarAudioValido(wav), "audio/wav");
  assert.equal(detectarAudioValido(mp4), "audio/mp4");
  assert.equal(detectarAudioValido(mp3Id3), "audio/mpeg");
  assert.equal(detectarAudioValido(mp3Sync), "audio/mpeg");

  assert.equal(detectarAudioValido(pdf), null);
  assert.equal(detectarAudioValido(png), null);
  assert.equal(detectarAudioValido(jpeg), null);
  assert.equal(detectarAudioValido(webp), null);
});

test("limpiarTranscripcion devuelve null ante silencio o inaudible y conserva texto real", () => {
  assert.equal(limpiarTranscripcion(""), null);
  assert.equal(limpiarTranscripcion("   "), null);
  assert.equal(limpiarTranscripcion("INAUDIBLE"), null);
  assert.equal(limpiarTranscripcion("[inaudible]."), null);
  assert.equal(limpiarTranscripcion("(silencio)"), null);
  assert.equal(limpiarTranscripcion("..."), null);
  assert.equal(
    limpiarTranscripcion(
      "  Carne asada el sábado a las 6 en mi casa, Calle Roble 45  ",
    ),
    "Carne asada el sábado a las 6 en mi casa, Calle Roble 45",
  );
});

test("transcribirNotaDeVoz rechaza audio vacío, mayor a 4 MB o formato inválido", async () => {
  await assert.rejects(
    () => transcribirNotaDeVoz({ audioBuffer: Buffer.alloc(0) }),
    (err: unknown) =>
      err instanceof ErrorDb &&
      err.code === "datos_invalidos" &&
      err.message === MENSAJE_AUDIO_NO_ENTENDIDO &&
      err.status === 400,
  );

  const gigante = Buffer.alloc(MAX_UPLOAD_BYTES + 1, 0);
  gigante[0] = 0x1a;
  gigante[1] = 0x45;
  gigante[2] = 0xdf;
  gigante[3] = 0xa3;

  await assert.rejects(
    () => transcribirNotaDeVoz({ audioBuffer: gigante }),
    (err: unknown) =>
      err instanceof ErrorDb &&
      err.code === "archivo_muy_grande" &&
      err.status === 413,
  );

  await assert.rejects(
    () =>
      transcribirNotaDeVoz({
        audioBuffer: Buffer.from("%PDF-1.7\n", "ascii"),
      }),
    (err: unknown) =>
      err instanceof ErrorDb &&
      err.code === "datos_invalidos" &&
      err.status === 400,
  );
});

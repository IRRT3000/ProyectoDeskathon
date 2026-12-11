import * as fs from "node:fs";
import * as path from "node:path";
import { extraerEvento } from "../lib/agentes/extractor";
import { transcribirNotaDeVoz } from "../lib/agentes/voz";
import { resolverFecha } from "../lib/fechas";

async function main() {
  const rutaArg = process.argv[2];
  if (!rutaArg) {
    console.error(
      "Uso: npx tsx scripts/probar-voz.ts <ruta-al-audio.(wav|mp3|m4a|webm|ogg)>",
    );
    process.exit(1);
  }

  const rutaAbs = path.resolve(process.cwd(), rutaArg);
  if (!fs.existsSync(rutaAbs)) {
    console.error(`No existe el archivo: ${rutaAbs}`);
    process.exit(1);
  }

  const audioBuffer = fs.readFileSync(rutaAbs);
  console.log(`1) Transcribiendo nota de voz (${audioBuffer.length} bytes)...`);
  const texto = await transcribirNotaDeVoz({ audioBuffer });
  console.log("   Texto transcrito:", texto);

  console.log("2) Extrayendo datos del evento...");
  const extraccion = await extraerEvento({ texto });
  const fecha = resolverFecha(extraccion.when);

  console.log("3) Resultado:");
  console.log(
    JSON.stringify(
      {
        title: extraccion.title,
        date: fecha.date,
        time: extraccion.when?.time ?? null,
        place_name: extraccion.place_name,
        address: extraccion.address,
        guests: extraccion.guests,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error("Error en prueba de voz:", err instanceof Error ? err.message : err);
  process.exit(1);
});

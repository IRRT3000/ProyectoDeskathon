import * as fs from "node:fs";
import * as path from "node:path";
import * as dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

import { extraerEvento, MODELO_EXTRACTOR } from "../lib/agentes/extractor";
import { extraccionEsperada } from "../lib/datos-falsos";
import { toNameKey, type Extraction } from "../lib/schema";

function normalizarInvitados(guests: Extraction["guests"]) {
  return [...guests]
    .map((g) => ({
      name: toNameKey(g.name),
      status: g.status,
      party_size: g.party_size,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function main() {
  console.log(`🚀 Iniciando prueba del Agente Extractor (modelo: ${MODELO_EXTRACTOR})...`);

  const usarTexto = process.argv.includes("--texto");
  let resultado: Extraction;

  try {
    if (usarTexto) {
      const rutaTexto = path.resolve(process.cwd(), "pruebas", "chat-carne-asada.md");
      if (!fs.existsSync(rutaTexto)) {
        console.error(`❌ ERROR: No se encontró el archivo de texto en: ${rutaTexto}`);
        process.exitCode = 1;
        return;
      }
      const texto = fs.readFileSync(rutaTexto, "utf8");
      console.log("⏳ Procesando chat de texto (pruebas/chat-carne-asada.md) con el agente...");
      resultado = await extraerEvento({ texto });
    } else {
      const rutaImagen = path.resolve(process.cwd(), "pruebas", "chat-carne-asada.png");
      if (!fs.existsSync(rutaImagen)) {
        console.error(`❌ ERROR: No se encontró la imagen en: ${rutaImagen}`);
        console.error("Coloca la captura en pruebas/chat-carne-asada.png o prueba con texto usando: npm run probar:extractor -- --texto");
        process.exitCode = 1;
        return;
      }
      const imagenBuffer = fs.readFileSync(rutaImagen);
      console.log("⏳ Procesando imagen (pruebas/chat-carne-asada.png) con el agente...");
      resultado = await extraerEvento({ imagenBuffer });
    }

    console.log("\n✅ RESULTADO OBTENIDO:");
    console.log(JSON.stringify(resultado, null, 2));

    console.log("\n🎯 RESULTADO ESPERADO (lib/datos-falsos.ts):");
    console.log(JSON.stringify(extraccionEsperada, null, 2));

    console.log("\n🔍 COMPARANDO DIFERENCIAS:");
    let diferencias = 0;
    const keys = Object.keys(extraccionEsperada) as Array<keyof Extraction>;

    for (const key of keys) {
      const valObtenido =
        key === "guests"
          ? JSON.stringify(normalizarInvitados(resultado.guests))
          : JSON.stringify(resultado[key]);
      const valEsperado =
        key === "guests"
          ? JSON.stringify(normalizarInvitados(extraccionEsperada.guests))
          : JSON.stringify(extraccionEsperada[key]);

      if (valObtenido !== valEsperado) {
        console.log(`❌ Diferencia en "${key}":`);
        console.log(`   Esperado: ${JSON.stringify(extraccionEsperada[key])}`);
        console.log(`   Obtenido: ${JSON.stringify(resultado[key])}`);
        diferencias++;
      } else {
        console.log(`✅ "${key}" coincide.`);
      }
    }

    if (diferencias === 0) {
      console.log("\n✨ ¡PERFECTO! El agente extrajo todo exactamente igual a extraccionEsperada.");
    } else {
      console.log(`\n⚠️ Hay ${diferencias} diferencia(s). Revisa el prompt o la captura.`);
    }
  } catch (error) {
    console.error("❌ Error ejecutando la prueba:", error);
    process.exitCode = 1;
  }
}

main();

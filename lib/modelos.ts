import * as path from "node:path";
import * as dotenv from "dotenv";
import { google } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

/**
 * Único archivo donde se define el modelo de los agentes.
 * Por defecto usa `gemini-3.5-flash-lite`, con respaldo automático a
 * `gemini-1.5-flash` si la API responde 404 (modelo no disponible).
 */
export const MODELO_GEMINI: string = "gemini-3.5-flash-lite";
export const MODELO_RESPALDO: string = "gemini-1.5-flash";

/** Asegura que `GOOGLE_GENERATIVE_AI_API_KEY` esté cargada desde `.env.local` si falta en `process.env`. */
export function asegurarApiKeyGoogle(nombreAgente = "Agente"): void {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    dotenv.config({
      path: path.resolve(process.cwd(), ".env.local"),
      quiet: true,
    });
  }

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    throw new Error(
      `Falta la variable GOOGLE_GENERATIVE_AI_API_KEY en .env.local. Agrégala antes de usar ${nombreAgente}.`,
    );
  }
}

export function obtenerModeloGemini(modeloId: string = MODELO_GEMINI): LanguageModel {
  return google(modeloId);
}

/** Detecta errores 404 o de modelo no encontrado devueltos por la API de Google. */
export function esErrorModeloNoEncontrado(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { statusCode?: number; status?: number; message?: string };
  if (err.statusCode === 404 || err.status === 404) return true;
  const msg = (err.message ?? "").toLowerCase();
  return (
    msg.includes("404") ||
    msg.includes("not found") ||
    msg.includes("is not supported for generatecontent")
  );
}

/**
 * Ejecuta una llamada al modelo principal (`MODELO_GEMINI`) y, si Gemini responde 404,
 * reintenta automáticamente con `MODELO_RESPALDO` (`gemini-1.5-flash`).
 */
export async function ejecutarConModelo<T>(
  nombreAgente: string,
  ejecutar: (modelo: LanguageModel, nombreModelo: string) => Promise<T>,
): Promise<T> {
  asegurarApiKeyGoogle(nombreAgente);

  try {
    return await ejecutar(obtenerModeloGemini(MODELO_GEMINI), MODELO_GEMINI);
  } catch (error) {
    if (MODELO_GEMINI !== MODELO_RESPALDO && esErrorModeloNoEncontrado(error)) {
      console.warn(
        `[${nombreAgente}] El modelo "${MODELO_GEMINI}" devolvió 404; reintentando con "${MODELO_RESPALDO}".`,
      );
      return await ejecutar(
        obtenerModeloGemini(MODELO_RESPALDO),
        MODELO_RESPALDO,
      );
    }
    throw error;
  }
}

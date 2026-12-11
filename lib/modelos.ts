import * as path from "node:path";
import * as dotenv from "dotenv";
import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import {
  NoObjectGeneratedError,
  NoOutputGeneratedError,
  type LanguageModel,
} from "ai";
import { logErrorServidor } from "./seguridad";

/**
 * Único archivo donde se definen los modelos de los agentes.
 * Principal: Claude Sonnet 4.6 (`effort: "low"`).
 * Respaldo (o directo si falta ANTHROPIC_API_KEY): Gemini 3.5 Flash Lite
 * con `thinkingLevel: "minimal"` (`thinkingFormat: "level"` en `@ai-sdk/google`).
 */
export const MODELO_PRINCIPAL: string =
  process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";
export const MODELO_RESPALDO: string =
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
export const TIMEOUT_MODELO_MS = 40_000;
export const MAX_RETRIES_MODELO = 1;

export interface ConfiguracionLlamadaModelo {
  model: LanguageModel;
  nombreModelo: string;
  maxRetries: number;
  abortSignal: AbortSignal;
  providerOptions?: {
    anthropic?: {
      effort: "low";
    };
    google?: {
      thinkingConfig: {
        thinkingLevel: "minimal" | "low" | "medium" | "high";
      };
    };
  };
}

function limpiarLlave(valor: string | undefined): string {
  if (!valor) return "";
  let limpio = valor.trim();
  while (
    limpio.length >= 2 &&
    ((limpio.startsWith('"') && limpio.endsWith('"')) ||
      (limpio.startsWith("'") && limpio.endsWith("'")))
  ) {
    limpio = limpio.slice(1, -1).trim();
  }
  return limpio;
}

function cargarEnvLocalSiFalta(): void {
  const tieneAnt = limpiarLlave(process.env.ANTHROPIC_API_KEY).length > 0;
  const tieneGoo =
    limpiarLlave(process.env.GOOGLE_GENERATIVE_AI_API_KEY).length > 0;

  if (!tieneAnt || !tieneGoo) {
    dotenv.config({
      path: path.resolve(process.cwd(), ".env.local"),
      quiet: true,
    });
  }

  // Si solo pusieron GEMINI_API_KEY, la copiamos a GOOGLE_GENERATIVE_AI_API_KEY para @ai-sdk/google.
  const googleLimpia = limpiarLlave(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
  const geminiLimpia = limpiarLlave(process.env.GEMINI_API_KEY);
  if (!googleLimpia && geminiLimpia) {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = geminiLimpia;
  } else if (googleLimpia && process.env.GOOGLE_GENERATIVE_AI_API_KEY !== googleLimpia) {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = googleLimpia;
  }

  const antLimpia = limpiarLlave(process.env.ANTHROPIC_API_KEY);
  if (antLimpia && process.env.ANTHROPIC_API_KEY !== antLimpia) {
    process.env.ANTHROPIC_API_KEY = antLimpia;
  }
}

function tieneLlave(valor: string | undefined): boolean {
  return limpiarLlave(valor).length > 0;
}

/** Devuelve el nombre del modelo activo según las llaves disponibles en entorno. */
export function nombreModeloActivo(): string {
  cargarEnvLocalSiFalta();
  if (tieneLlave(process.env.ANTHROPIC_API_KEY)) {
    return MODELO_PRINCIPAL;
  }
  return MODELO_RESPALDO;
}

function crearConfiguracionAnthropic(): ConfiguracionLlamadaModelo {
  return {
    model: anthropic(MODELO_PRINCIPAL),
    nombreModelo: MODELO_PRINCIPAL,
    maxRetries: MAX_RETRIES_MODELO,
    abortSignal: AbortSignal.timeout(TIMEOUT_MODELO_MS),
    providerOptions: {
      anthropic: {
        effort: "low",
      },
    },
  };
}

function crearConfiguracionGemini(): ConfiguracionLlamadaModelo {
  return {
    model: google(MODELO_RESPALDO),
    nombreModelo: MODELO_RESPALDO,
    maxRetries: MAX_RETRIES_MODELO,
    abortSignal: AbortSignal.timeout(TIMEOUT_MODELO_MS),
    providerOptions: {
      google: {
        thinkingConfig: {
          thinkingLevel: "minimal",
        },
      },
    },
  };
}

async function ejecutarConReintentoObjeto<T>(
  crearConfig: () => ConfiguracionLlamadaModelo,
  ejecutar: (config: ConfiguracionLlamadaModelo) => Promise<T>,
): Promise<T> {
  try {
    return await ejecutar(crearConfig());
  } catch (error) {
    if (
      NoObjectGeneratedError.isInstance(error) ||
      NoOutputGeneratedError.isInstance(error)
    ) {
      return await ejecutar(crearConfig());
    }
    throw error;
  }
}

/**
 * Ejecuta una llamada de IA:
 * - Si hay `ANTHROPIC_API_KEY`, usa `anthropic("claude-sonnet-4-6")` con `effort: "low"`.
 * - Si NO hay `ANTHROPIC_API_KEY`, usa `google("gemini-3.5-flash-lite")` con `thinkingLevel: "minimal"` directo sin lanzar errores.
 * - Si el principal falla con CUALQUIER error (429, 5xx, timeout, etc.), cae al respaldo Gemini.
 * - Si hay `NoObjectGeneratedError`, reintenta una vez con una señal nueva de 40s.
 * - Nunca usa `temperature`.
 */
export async function ejecutarConModelo<T>(
  nombreAgente: string,
  ejecutar: (config: ConfiguracionLlamadaModelo) => Promise<T>,
): Promise<T> {
  cargarEnvLocalSiFalta();

  const hayAnthropic = tieneLlave(process.env.ANTHROPIC_API_KEY);
  const hayGoogle = tieneLlave(process.env.GOOGLE_GENERATIVE_AI_API_KEY);

  if (!hayAnthropic && !hayGoogle) {
    throw new Error(
      `Faltan ANTHROPIC_API_KEY y GOOGLE_GENERATIVE_AI_API_KEY en .env.local. Configura al menos una antes de usar ${nombreAgente}.`,
    );
  }

  if (!hayAnthropic) {
    return await ejecutarConReintentoObjeto(crearConfiguracionGemini, ejecutar);
  }

  try {
    return await ejecutarConReintentoObjeto(
      crearConfiguracionAnthropic,
      ejecutar,
    );
  } catch (error) {
    if (hayGoogle) {
      logErrorServidor(`${nombreAgente}:fallback`, error);
      return await ejecutarConReintentoObjeto(
        crearConfiguracionGemini,
        ejecutar,
      );
    }
    throw error;
  }
}

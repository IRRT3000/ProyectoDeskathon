import * as path from "node:path";
import * as dotenv from "dotenv";
import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { actualizarEvento, CambiosEvento } from "../db";
import { ZONA_HORARIA, type Event } from "../schema";

export { CambiosEvento };

/**
 * Modelo del Agente Editor en un solo lugar para poder cambiarlo rápido.
 * Usa Gemini por defecto y acepta override por EDITOR_MODEL o EXTRACTOR_MODEL.
 */
export const MODELO_EDITOR =
  process.env.EDITOR_MODEL ||
  process.env.EXTRACTOR_MODEL ||
  "gemini-1.5-flash";

export interface ResultadoEdicion {
  evento: Event;
  cambios: CambiosEvento;
}

const INSTRUCCIONES_EDITOR = `Eres el Agente Editor de EVENTO.AI.
Recibes una instrucción en lenguaje natural del organizador (en español de México), la fecha actual en México y el estado actual del evento en JSON.

Tu trabajo es devolver un objeto JSON que contenga ÚNICAMENTE los campos que el usuario pidió cambiar.

Reglas estrictas:
1. Devuelve SOLO los campos que realmente cambian según la instrucción. OMITE por completo cualquier campo que el usuario no mencionó.
2. NUNCA devuelvas null en campos que el usuario no pidió borrar. Usa null únicamente si el usuario pidió explícitamente quitar ese dato opcional (por ejemplo: "quita el límite de cupo" -> { "capacity": null }, "quita la hora de término" -> { "end_time": null }).
3. NUNCA inventes datos ni cambies state o timezone salvo que el usuario lo pida de forma explícita.
4. Si el evento ya está publicado ("state": "publicado"), nunca pongas en null title, date, time, address ni design.
5. Horas (time y end_time): siempre en formato 24 horas "HH:MM" (por ejemplo: "a las 9 PM" -> "21:00", "a las 6 de la tarde" -> "18:00", "a las 10 de la mañana" -> "10:00").
6. Fechas (date): siempre en formato local "YYYY-MM-DD" calculado a partir de la fecha actual en America/Mexico_City que se te proporciona.
7. Qué llevar (bring_items): si el usuario pide AGREGAR algo (ej. "que cada quien lleve refresco"), conserva los elementos actuales de bring_items y agrega el nuevo. Si pide QUITAR algo, devuelve la lista sin ese elemento. Si pide REEMPLAZAR la lista completa, devuelve solo los nuevos elementos.
8. Confirmaciones (rsvp_open): si dice "cierra el cupo", "ya no aceptes más confirmaciones" o "cierra confirmaciones" -> { "rsvp_open": false }. Si pide reabrirlas -> { "rsvp_open": true }.
9. Si la instrucción no implica ningún cambio a los campos del evento, devuelve un objeto vacío {}.`;

/** Devuelve la fecha actual en America/Mexico_City en formato YYYY-MM-DD y día de la semana. */
export function fechaHoyMexico(ahora: Date = new Date()): {
  fecha: string;
  diaSemana: string;
} {
  const fecha = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_HORARIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ahora);

  const diaSemana = new Intl.DateTimeFormat("es-MX", {
    timeZone: ZONA_HORARIA,
    weekday: "long",
  }).format(ahora);

  return { fecha, diaSemana };
}

/**
 * Elimina claves undefined y campos cuyo valor sea idéntico al del evento actual,
 * para enviar a Supabase únicamente los cambios reales.
 */
export function filtrarCambiosReales(
  eventoActual: Event,
  cambiosPropuestos: CambiosEvento,
): CambiosEvento {
  const resultado: Record<string, unknown> = {};

  for (const [clave, valor] of Object.entries(cambiosPropuestos)) {
    if (valor === undefined) continue;
    const valorActual = eventoActual[clave as keyof Event];
    if (JSON.stringify(valor) === JSON.stringify(valorActual)) continue;
    resultado[clave] = valor;
  }

  return CambiosEvento.parse(resultado);
}

function asegurarApiKeyGoogle(): void {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    dotenv.config({
      path: path.resolve(process.cwd(), ".env.local"),
      quiet: true,
    });
  }

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    throw new Error(
      "Falta la variable GOOGLE_GENERATIVE_AI_API_KEY en .env.local. Agrégala antes de usar el Agente Editor.",
    );
  }
}

/**
 * Interpreta una instrucción en lenguaje natural (ej. "cambia la hora a las 9 PM"),
 * extrae únicamente los campos a modificar validados con `CambiosEvento` y los guarda en Supabase.
 */
export async function editarEventoConLenguajeNatural(
  texto: string,
  eventoActual: Event,
): Promise<ResultadoEdicion> {
  const instruccion = texto.trim();
  if (!instruccion) {
    throw new Error("La instrucción para editar el evento no puede estar vacía.");
  }

  asegurarApiKeyGoogle();

  const { fecha, diaSemana } = fechaHoyMexico();

  const { object } = await generateObject({
    model: google(MODELO_EDITOR),
    schema: CambiosEvento,
    schemaName: "CambiosEvento",
    schemaDescription:
      "Solo los campos del evento que el organizador pidió modificar.",
    system: INSTRUCCIONES_EDITOR,
    prompt: [
      `Hoy en ${ZONA_HORARIA} es ${diaSemana} ${fecha}.`,
      `Evento actual (JSON):`,
      JSON.stringify(eventoActual, null, 2),
      `Instrucción del organizador:`,
      instruccion,
    ].join("\n\n"),
    temperature: 0,
  });

  const cambiosValidados = CambiosEvento.parse(object);
  const cambiosReales = filtrarCambiosReales(eventoActual, cambiosValidados);

  if (Object.keys(cambiosReales).length === 0) {
    return { evento: eventoActual, cambios: {} };
  }

  const eventoActualizado = await actualizarEvento(
    eventoActual.id,
    cambiosReales,
  );

  return {
    evento: eventoActualizado,
    cambios: cambiosReales,
  };
}

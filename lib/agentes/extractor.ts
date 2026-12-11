import * as path from "node:path";
import * as dotenv from "dotenv";
import { generateObject, type UserContent } from "ai";
import { google } from "@ai-sdk/google";
import { registrarLog } from "../db";
import { Extraction, type AgentLog } from "../schema";

/**
 * Modelo del Agente Extractor en un solo lugar para poder cambiarlo en un minuto.
 * Por defecto usa gemini-1.5-flash; se puede sobreescribir con EXTRACTOR_MODEL.
 */
export const MODELO_EXTRACTOR =
  process.env.EXTRACTOR_MODEL || "gemini-1.5-flash";

export interface EntradaExtractor {
  texto?: string;
  imagenBuffer?: Buffer;
  mediaType?: string;
  /** ID del borrador en `events`. Si se envía, el Extractor escribe en `agent_log`. */
  eventoId?: string;
}

const INSTRUCCIONES_EXTRACTOR = `Eres el Agente Extractor de EVENTO.AI.
Tu trabajo es leer un mensaje de texto o una captura de chat (por ejemplo de WhatsApp) en español de México y extraer los datos estructurados del evento y la lista de invitados que respondieron.

Reglas estrictas:
1. NUNCA inventes datos. Si un dato no aparece o es ambiguo, devuelve null (o [] en listas).
2. Idioma: español de México natural y limpio.
3. Título (title): nombre corto y claro del evento (máx. 80 caracteres). Combina el tema y el motivo si están en el chat (por ejemplo, "algo para cerrar el año" + "carne asada" -> "Carne asada de fin de año"). Si no se entiende qué evento es, null.
4. Descripción (description): solo si el chat da una descripción explícita del evento que no quepa en el título, lugar o qué llevar. Si es un chat corto normal sin descripción, devuelve null.
5. Cuándo (when):
   - Si proponen varias fechas u horas y luego cambian o acuerdan otra, extrae únicamente la propuesta final acordada.
   - literal: copia exacta de cómo se mencionó la fecha/hora ganadora (por ejemplo: "el sábado 19 a las 5").
   - weekday: día de la semana en minúsculas y SIN acentos ("lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"), o null si no se dijo.
   - next_week: true SOLO si dijeron explícitamente "el próximo", "la próxima semana" o "el de la otra semana"; en otro caso false.
   - days_from_today: 0 si dijeron "hoy", 1 si dijeron "mañana", 2 si dijeron "pasado mañana"; si no, null.
   - day, month, year: llena SOLO los números explícitamente mencionados. No calcules ni asumas el mes ni el año si no aparecen escritos.
   - time: formato 24 horas "HH:MM" (por ejemplo "17:00"). Si dijeron una hora sin aclarar mañana o tarde (por ejemplo "a las 5"), infiere la hora más probable según el evento (por ejemplo "17:00") y marca time_assumed en true. Si aclararon a.m./p.m., tarde/noche o formato 24h, marca time_assumed en false. Si no hay hora, time = null y time_assumed = false.
   - end_time: formato 24 horas "HH:MM" solo si mencionan hora de término; si no, null.
   - Si no mencionan ninguna fecha ni hora, when = null.
6. Lugar (place_name y address):
   - place_name: cómo le llaman al lugar en el chat (por ejemplo "El parque", "Casa de Beto"). Si no mencionan lugar, null.
   - address: dirección real o nombre propio completo que Google Maps pueda ubicar (calle, número, colonia, o nombre único de un lugar). Un lugar genérico como "el parque", "mi casa" o "la oficina" NO es una dirección: en ese caso address DEBE ser null.
7. Qué llevar (bring_items): lista corta de cosas que pidieron llevar (por ejemplo ["Una silla"]). Si no pidieron nada, [].
8. Cupo (capacity): número entero positivo solo si mencionan un límite máximo de personas; si no, null.
9. Invitados (guests):
   - Incluye a cada persona que respondió si va, no va o tal vez va.
   - NO incluyas al organizador ("Tú" o los mensajes propios del chat que no tienen nombre de contacto).
   - Cada persona aparece UNA sola vez: si mandó varios mensajes, usa su última respuesta definitiva sobre el evento acordado.
   - status:
     * "si": confirmó o usó expresiones afirmativas ("yo jalo", "puestísimo", "va", "voy", "vamos", "ahí nos vemos", "cuenten conmigo").
     * "no": dijo que no puede ir ("ese día no puedo", "para la otra", "paso").
     * "talvez": no está seguro ("les confirmo", "a ver si salgo temprano", "chance y voy").
   - party_size: total de personas contando al invitado (entre 1 y 20). Ejemplos: "vamos mi novio y yo" -> 2; "voy con los niños, somos 3" -> 3; "yo jalo" -> 1. Si status es "no", usa 1.`;

/** Detecta el tipo MIME básico de un buffer de imagen por sus primeros bytes. */
export function detectarMediaTypeImagen(buffer: Buffer): string {
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return "image/png";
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
      "Falta la variable GOOGLE_GENERATIVE_AI_API_KEY en .env.local. Agrégala antes de usar el Agente Extractor.",
    );
  }
}

function resumirExtraccion(resultado: Extraction): string {
  const titulo = resultado.title ? `«${resultado.title}»` : "un evento";
  const n = resultado.guests.length;
  if (n === 0) {
    return `Extracción completada: encontré ${titulo}`;
  }
  const personas = n === 1 ? "1 persona que ya contestó" : `${n} personas que ya contestaron`;
  return `Extracción completada: encontré ${titulo} y ${personas}`;
}

async function registrarLogSeguro(
  eventoId: string | undefined,
  accion: AgentLog["action"],
  detalle: string,
): Promise<void> {
  if (!eventoId) return;
  try {
    await registrarLog(eventoId, "extractor", accion, detalle);
  } catch (logError) {
    console.warn(
      `[extractor] No se pudo registrar log (${accion}) para evento ${eventoId}:`,
      logError,
    );
  }
}

export async function extraerEvento(
  entrada: EntradaExtractor,
): Promise<Extraction> {
  const textoLimpio = entrada.texto?.trim();
  const tieneImagen = Boolean(
    entrada.imagenBuffer && entrada.imagenBuffer.length > 0,
  );

  if (!textoLimpio && !tieneImagen) {
    throw new Error(
      "El Agente Extractor necesita al menos texto o una imagen (imagenBuffer).",
    );
  }

  asegurarApiKeyGoogle();

  const content: Exclude<UserContent, string> = [];

  if (tieneImagen && entrada.imagenBuffer) {
    content.push({
      type: "image",
      image: entrada.imagenBuffer,
      mediaType:
        entrada.mediaType ?? detectarMediaTypeImagen(entrada.imagenBuffer),
    });
  }

  if (textoLimpio) {
    content.push({
      type: "text",
      text: textoLimpio,
    });
  } else {
    content.push({
      type: "text",
      text: "Extrae los datos del evento y los invitados de esta captura de chat siguiendo el esquema.",
    });
  }

  await registrarLogSeguro(
    entrada.eventoId,
    "inicio",
    tieneImagen ? "Leyendo tu captura" : "Leyendo tu mensaje",
  );

  try {
    const { object } = await generateObject({
      model: google(MODELO_EXTRACTOR),
      schema: Extraction,
      schemaName: "Extraction",
      schemaDescription:
        "Datos estructurados de un evento y sus invitados extraídos de un chat o mensaje.",
      system: INSTRUCCIONES_EXTRACTOR,
      messages: [{ role: "user", content }],
      temperature: 0,
    });

    const extraccion = Extraction.parse(object);
    await registrarLogSeguro(
      entrada.eventoId,
      "fin",
      resumirExtraccion(extraccion),
    );
    return extraccion;
  } catch (error) {
    await registrarLogSeguro(
      entrada.eventoId,
      "error",
      "No pude leer los datos del evento",
    );
    throw error;
  }
}

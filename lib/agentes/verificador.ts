import { generateObject } from "ai";
import { z } from "zod";
import { registrarLog } from "../db";
import { ejecutarConModelo } from "../modelos";
import {
  Question,
  type AgentLog,
  type Design,
  type Event,
  type WhenMention,
} from "../schema";

const LUGARES_GENERICOS = new Set([
  "el parque",
  "parque",
  "mi casa",
  "la casa",
  "casa",
  "la oficina",
  "oficina",
  "el salon",
  "salon",
  "ahi",
  "por definir",
  "pendiente",
]);

const RevisionDisenoSchema = z.object({
  aprobado: z.boolean(),
  motivo: z.string().max(220).nullable(),
});

export interface ResultadoRevisionDiseno {
  aprobado: boolean;
  motivo: string | null;
}

export interface ContextoVerificacion {
  when?: WhenMention | null;
  eventoId?: string;
}

function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

function formatearHora12(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const sufijo = h >= 12 ? "p.m." : "a.m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${sufijo}`;
}

function horaOpuesta12(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = (Number(hStr) + 12) % 24;
  return `${String(h).padStart(2, "0")}:${mStr}`;
}

function esDireccionValida(address: string | null): boolean {
  if (!address) return false;
  const limpia = normalizarTexto(address);
  if (limpia.length < 4) return false;
  return !LUGARES_GENERICOS.has(limpia);
}

function luminanciaRelativa(hex: string): number {
  const limpio = hex.replace("#", "");
  const r = parseInt(limpio.slice(0, 2), 16) / 255;
  const g = parseInt(limpio.slice(2, 4), 16) / 255;
  const b = parseInt(limpio.slice(4, 6), 16) / 255;
  const canal = (c: number) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

function ratioContraste(hexA: string, hexB: string): number {
  const l1 = luminanciaRelativa(hexA);
  const l2 = luminanciaRelativa(hexB);
  const masClara = Math.max(l1, l2);
  const masOscura = Math.min(l1, l2);
  return (masClara + 0.05) / (masOscura + 0.05);
}

async function registrarLogSeguro(
  eventoId: string | undefined,
  accion: AgentLog["action"],
  detalle: string,
): Promise<void> {
  if (!eventoId) return;
  try {
    await registrarLog(eventoId, "verificador", accion, detalle);
  } catch (logError) {
    console.warn(
      `[verificador] No se pudo registrar log (${accion}) para evento ${eventoId}:`,
      logError,
    );
  }
}

/**
 * Detecta qué datos obligatorios faltan o son ambiguos en un borrador
 * y devuelve hasta 3 preguntas listas para la pantalla de Ian.
 */
export function generarPreguntasFaltantes(
  evento: Pick<Event, "title" | "date" | "time" | "place_name" | "address">,
  when?: WhenMention | null,
): Question[] {
  const preguntas: Question[] = [];

  if (!evento.title || !evento.title.trim()) {
    preguntas.push(
      Question.parse({
        field: "title",
        text: "¿Cómo se va a llamar el evento?",
        suggestions: [],
      }),
    );
  }

  if (!esDireccionValida(evento.address)) {
    const texto = evento.place_name
      ? `Dijeron que es en «${evento.place_name}». ¿En cuál? Escribe el nombre o la dirección.`
      : "¿Dónde va a ser el evento? Escribe el nombre del lugar o la dirección.";
    preguntas.push(
      Question.parse({
        field: "address",
        text: texto,
        suggestions: [],
      }),
    );
  }

  if (!evento.date) {
    const texto = when?.literal
      ? `Dijeron «${when.literal}», pero no quedó clara la fecha exacta. ¿Qué día es?`
      : "¿Qué día es el evento?";
    preguntas.push(
      Question.parse({
        field: "date",
        text: texto,
        suggestions: [],
      }),
    );
  }

  if (!evento.time) {
    preguntas.push(
      Question.parse({
        field: "time",
        text: "¿A qué hora empieza el evento?",
        suggestions: [],
      }),
    );
  } else if (when?.time_assumed) {
    const horaBonita = formatearHora12(evento.time);
    const opuesta = horaOpuesta12(evento.time);
    const opuestaBonita = formatearHora12(opuesta);
    preguntas.push(
      Question.parse({
        field: "time",
        text: `Dijeron «${when.literal}». ¿Es a las ${horaBonita}?`,
        suggestions: [
          { label: `Sí, ${horaBonita}`, value: evento.time },
          { label: `No, ${opuestaBonita}`, value: opuesta },
        ],
      }),
    );
  }

  return preguntas.slice(0, 3);
}

/**
 * Agente Verificador (fase 1): revisa que el evento no tenga datos faltantes
 * ni horarios ambiguos y registra su trabajo en `agent_log`.
 */
export async function verificarEvento(
  evento: Event,
  contexto: ContextoVerificacion = {},
): Promise<Question[]> {
  const eventoId = contexto.eventoId ?? evento.id;

  await registrarLogSeguro(eventoId, "inicio", "Revisando que no falte nada");

  const preguntas = generarPreguntasFaltantes(evento, contexto.when);

  if (preguntas.length > 0) {
    const detallePregunta =
      preguntas.length === 1
        ? preguntas[0].text
        : `Faltan ${preguntas.length} datos por confirmar antes de publicar`;
    await registrarLogSeguro(eventoId, "pregunta", detallePregunta);
    await registrarLogSeguro(
      eventoId,
      "fin",
      "Revisé el borrador y dejé preguntas para completarlo",
    );
  } else {
    await registrarLogSeguro(
      eventoId,
      "fin",
      "Todo listo, ya están todos los datos para diseñar tu página",
    );
  }

  return preguntas;
}

/**
 * Revisión rápida sin IA de contraste de colores y coherencia básica de horario.
 */
export function revisarContrasteYCoherencia(
  evento: Pick<Event, "time">,
  diseno: Design,
): ResultadoRevisionDiseno {
  if (diseno.primary.toLowerCase() === diseno.accent.toLowerCase()) {
    return {
      aprobado: false,
      motivo: "El color principal y el de acento son iguales; falta contraste",
    };
  }

  const contrasteBlanco = ratioContraste(diseno.primary, "#ffffff");
  const contrasteNegro = ratioContraste(diseno.primary, "#111111");
  if (Math.max(contrasteBlanco, contrasteNegro) < 3) {
    return {
      aprobado: false,
      motivo: "El color principal no tiene suficiente contraste para leerse bien",
    };
  }

  if (evento.time) {
    const hora = Number(evento.time.split(":")[0]);
    const texto = normalizarTexto(`${diseno.headline} ${diseno.tagline}`);
    if (hora >= 12 && hora < 18 && /\besta noche\b|\bde noche\b/.test(texto)) {
      return {
        aprobado: false,
        motivo: `El texto dice «esta noche», pero el evento es a las ${formatearHora12(evento.time)}`,
      };
    }
    if (hora >= 18 && /\besta manana\b|\bpor la manana\b/.test(texto)) {
      return {
        aprobado: false,
        motivo: `El texto habla de la mañana, pero el evento es a las ${formatearHora12(evento.time)}`,
      };
    }
  }

  return { aprobado: true, motivo: null };
}

const INSTRUCCIONES_REVISION_DISENO = `Eres el Agente Verificador de EVENTO.AI.
Revisas el diseño JSON generado por el Agente Diseñador antes de publicar la página del evento.

Aprueba (aprobado: true, motivo: null) si:
- headline y tagline están en español de México y coinciden con el tipo de evento, la fecha y la hora reales.
- No inventa datos (ni dirección, ni comida, ni horario distinto al real).
- No contradice la hora del evento (por ejemplo, decir "esta noche" cuando es a las 5:00 p.m. o "en la mañana" cuando es a las 8:00 p.m.).
- Los colores tienen sentido para el tipo de evento.

Rechaza (aprobado: false, motivo: frase corta en español explicando qué corregir) SOLO si hay una contradicción clara, un dato inventado o un error evidente de legibilidad.`;

/**
 * Agente Verificador (fase 2): revisa el diseño generado por el Diseñador.
 * Si encuentra un error, registra `action: "regreso"` en `agent_log` y devuelve el motivo.
 */
export async function revisarDiseno(
  evento: Event,
  diseno: Design,
  eventoId: string = evento.id,
): Promise<ResultadoRevisionDiseno> {
  await registrarLogSeguro(
    eventoId,
    "inicio",
    "Revisando que el diseño coincida con los datos",
  );

  const chequeoLocal = revisarContrasteYCoherencia(evento, diseno);
  if (!chequeoLocal.aprobado) {
    await registrarLogSeguro(
      eventoId,
      "regreso",
      `${chequeoLocal.motivo}. Se lo regresé al Diseñador`,
    );
    await registrarLogSeguro(
      eventoId,
      "fin",
      "Encontré un detalle en el diseño y pedí corregirlo",
    );
    return chequeoLocal;
  }

  try {
    const { object } = await ejecutarConModelo("verificador", (model) =>
      generateObject({
        model,
        schema: RevisionDisenoSchema,
        schemaName: "RevisionDiseno",
        schemaDescription: "Resultado de la revisión del diseño del evento.",
        system: INSTRUCCIONES_REVISION_DISENO,
        prompt: [
          "Datos reales del evento:",
          JSON.stringify(
            {
              title: evento.title,
              date: evento.date,
              time: evento.time,
              place_name: evento.place_name,
              address: evento.address,
              bring_items: evento.bring_items,
            },
            null,
            2,
          ),
          "Diseño propuesto por el Diseñador:",
          JSON.stringify(diseno, null, 2),
        ].join("\n\n"),
        temperature: 0,
      }),
    );

    const revision = RevisionDisenoSchema.parse(object);

    if (!revision.aprobado) {
      const motivo =
        revision.motivo?.trim() || "El texto no coincide con los datos del evento";
      await registrarLogSeguro(
        eventoId,
        "regreso",
        `${motivo}. Se lo regresé al Diseñador`,
      );
      await registrarLogSeguro(
        eventoId,
        "fin",
        "Encontré un detalle en el diseño y pedí corregirlo",
      );
      return { aprobado: false, motivo };
    }

    await registrarLogSeguro(
      eventoId,
      "fin",
      "Todo coincide. Tu página está lista para publicarse",
    );
    return { aprobado: true, motivo: null };
  } catch (error) {
    await registrarLogSeguro(
      eventoId,
      "error",
      "No pude terminar de revisar el diseño",
    );
    throw error;
  }
}

import { generateObject } from "ai";
import { z } from "zod";
import { registrarLog, type CambiosEvento } from "../db";
import { ejecutarConModelo } from "../modelos";
import {
  ChatResponse,
  type Event,
  type Guest,
} from "../schema";
import { resumirAsistencia } from "./asistente";
import { editarEventoConLenguajeNatural } from "./editor";

const CAMPOS_QUE_AFECTAN_INVITADOS = new Set<keyof CambiosEvento>([
  "title",
  "date",
  "time",
  "end_time",
  "place_name",
  "address",
  "bring_items",
  "rsvp_open",
]);

const MensajesAnfitrionSchema = z.object({
  reply: z.string().min(1).max(300),
  whatsapp_text: z.string().min(1).max(500).nullable(),
});

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

function formatearHora12(hhmm: string | null): string | null {
  if (!hhmm) return null;
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const sufijo = h >= 12 ? "p.m." : "a.m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr} ${sufijo}`;
}

function formatearLista(items: string[]): string | null {
  return items.length > 0 ? items.join(", ") : null;
}

/** Detecta si el organizador está pidiendo un resumen de invitados/asistencia. */
export function esSolicitudResumen(mensaje: string): boolean {
  const limpio = normalizar(mensaje);
  const pareceCambio =
    /\b(cambia|cambialo|cambiemos|pon|ponlo|agrega|anade|quita|mueve|muevelo|actualiza|cierra|abre|reabre|modifica|corrige|edita)\b/.test(
      limpio,
    );
  if (pareceCambio) return false;

  return /\b(resumen|resumeme|asistencia|invitados|quien va|quienes van|cuantos van|cuantas van|cuantos confirmaron|quien confirmo|quien dijo|como va|lista de)\b/.test(
    limpio,
  );
}

/** Convierte un diff de `CambiosEvento` a la lista legible `ChatResponse["changes"]`. */
export function formatearCambiosEvento(
  antes: Event,
  cambios: CambiosEvento,
): ChatResponse["changes"] {
  const lista: ChatResponse["changes"] = [];

  if (cambios.title !== undefined) {
    lista.push({
      label: "Título",
      before: antes.title,
      after: cambios.title ?? "Sin título",
    });
  }
  if (cambios.date !== undefined) {
    lista.push({
      label: "Fecha",
      before: antes.date,
      after: cambios.date ?? "Por definir",
    });
  }
  if (cambios.time !== undefined) {
    lista.push({
      label: "Hora",
      before: formatearHora12(antes.time),
      after: formatearHora12(cambios.time) ?? "Por definir",
    });
  }
  if (cambios.end_time !== undefined) {
    lista.push({
      label: "Hora de fin",
      before: formatearHora12(antes.end_time),
      after: formatearHora12(cambios.end_time) ?? "Sin hora de fin",
    });
  }
  if (cambios.place_name !== undefined) {
    lista.push({
      label: "Lugar",
      before: antes.place_name,
      after: cambios.place_name ?? "Sin nombre de lugar",
    });
  }
  if (cambios.address !== undefined) {
    lista.push({
      label: "Dirección",
      before: antes.address,
      after: cambios.address ?? "Por definir",
    });
  }
  if (cambios.bring_items !== undefined) {
    lista.push({
      label: "Qué llevar",
      before: formatearLista(antes.bring_items),
      after: formatearLista(cambios.bring_items) ?? "Nada en especial",
    });
  }
  if (cambios.capacity !== undefined) {
    lista.push({
      label: "Cupo",
      before: antes.capacity !== null ? `${antes.capacity} personas` : null,
      after:
        cambios.capacity !== null
          ? `${cambios.capacity} personas`
          : "Sin límite",
    });
  }
  if (cambios.rsvp_open !== undefined) {
    lista.push({
      label: "Confirmaciones",
      before: antes.rsvp_open ? "Abiertas" : "Cerradas",
      after: cambios.rsvp_open ? "Abiertas" : "Cerradas",
    });
  }
  if (cambios.description !== undefined) {
    lista.push({
      label: "Descripción",
      before: antes.description,
      after: cambios.description ?? "Sin descripción",
    });
  }
  if (cambios.design !== undefined) {
    lista.push({
      label: "Diseño",
      before: antes.design?.template ?? null,
      after: cambios.design?.template ?? "Actualizado",
    });
  }

  return lista;
}

function respaldoMensajes(
  evento: Event,
  changes: ChatResponse["changes"],
  afectaInvitados: boolean,
): { reply: string; whatsapp_text: string | null } {
  const resumen = changes.map((c) => `${c.label}: ${c.after}`).join(" · ");
  const reply = `Listo, actualicé tu evento (${resumen}).`;

  if (!afectaInvitados) {
    return { reply, whatsapp_text: null };
  }

  const titulo = evento.title ?? "el evento";
  const emoji = evento.design?.emoji ? ` ${evento.design.emoji}` : "";
  const whatsapp_text = `¡Aviso de cambio en ${titulo}! ${resumen}.${emoji}`;
  return { reply, whatsapp_text };
}

/**
 * Orquesta el chat del Agente Anfitrión en `/api/panel/[token]/chat`:
 * - Si el organizador pide un resumen, delega a `asistente.ts`.
 * - Si pide cambios, delega a `editor.ts`, registra `(anfitrion, cambio)` en `agent_log`
 *   y redacta la respuesta + aviso listo para WhatsApp.
 */
export async function atenderChatAnfitrion(
  mensaje: string,
  panel: { event: Event; guests: Guest[] },
): Promise<ChatResponse> {
  if (esSolicitudResumen(mensaje)) {
    const resumen = await resumirAsistencia(panel.guests, panel.event.id);
    return ChatResponse.parse({
      reply: resumen,
      changes: [],
      whatsapp_text: null,
    });
  }

  const { evento: eventoActualizado, cambios } =
    await editarEventoConLenguajeNatural(mensaje, panel.event);

  const changes = formatearCambiosEvento(panel.event, cambios);

  if (changes.length === 0) {
    return ChatResponse.parse({
      reply:
        "No identifiqué un cambio concreto para tu evento. Puedes pedirme cambiar la hora, fecha, lugar, qué llevar, cerrar confirmaciones o pedir un resumen de asistencia.",
      changes: [],
      whatsapp_text: null,
    });
  }

  const detalleLog = changes.map((c) => `${c.label}: ${c.after}`).join(", ");
  try {
    await registrarLog(
      panel.event.id,
      "anfitrion",
      "cambio",
      `Cambié ${detalleLog}`,
    );
  } catch (logError) {
    console.warn(
      `[anfitrion] No se pudo registrar log de cambio para evento ${panel.event.id}:`,
      logError,
    );
  }

  const afectaInvitados = (Object.keys(cambios) as Array<keyof CambiosEvento>).some(
    (k) => CAMPOS_QUE_AFECTAN_INVITADOS.has(k),
  );

  try {
    const { object } = await ejecutarConModelo("anfitrion", (model) =>
      generateObject({
        model,
        schema: MensajesAnfitrionSchema,
        schemaName: "MensajesAnfitrion",
        schemaDescription:
          "Respuesta corta para el organizador y aviso opcional para WhatsApp.",
        system: `Eres el Agente Anfitrión de EVENTO.AI. Escribes en español de México natural, cercano y breve.
- reply: 1 o 2 frases confirmándole al organizador exactamente qué cambió (sin inventar nada).
- whatsapp_text: ${
          afectaInvitados
            ? "mensaje corto y amigable listo para pegar en el grupo de WhatsApp avisando del cambio (máx. 2 frases, puede llevar 1 emoji)."
            : "devuelve null porque este cambio no afecta a los invitados."
        }`,
        prompt: [
          `Evento actualizado: ${eventoActualizado.title ?? "Evento"}`,
          `Cambios aplicados:`,
          JSON.stringify(changes, null, 2),
          `Instrucción original: ${mensaje}`,
        ].join("\n\n"),
        temperature: 0.3,
      }),
    );

    const textos = MensajesAnfitrionSchema.parse(object);
    return ChatResponse.parse({
      reply: textos.reply,
      changes,
      whatsapp_text: afectaInvitados ? textos.whatsapp_text : null,
    });
  } catch (error) {
    console.warn("[anfitrion] Usando texto de respaldo tras error de IA:", error);
    const respaldo = respaldoMensajes(
      eventoActualizado,
      changes,
      afectaInvitados,
    );
    return ChatResponse.parse({
      reply: respaldo.reply,
      changes,
      whatsapp_text: respaldo.whatsapp_text,
    });
  }
}

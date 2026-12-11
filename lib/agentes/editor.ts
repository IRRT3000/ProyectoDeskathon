import { generateObject } from "ai";
import { actualizarEvento, CambiosEvento, registrarLog } from "../db";
import { ejecutarConModelo, MODELO_GEMINI } from "../modelos";
import { ZONA_HORARIA, type AgentLog, type Event } from "../schema";

export { CambiosEvento };

/** Reexportado desde `lib/modelos.ts` (único lugar donde se define el modelo). */
export const MODELO_EDITOR = MODELO_GEMINI;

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

async function registrarLogSeguro(
  eventoId: string | undefined,
  accion: AgentLog["action"],
  detalle: string,
): Promise<void> {
  if (!eventoId) return;
  try {
    await registrarLog(eventoId, "anfitrion", accion, detalle);
  } catch (logError) {
    console.warn(
      `[editor] No se pudo registrar log (${accion}) para evento ${eventoId}:`,
      logError,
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

  await registrarLogSeguro(
    eventoActual.id,
    "inicio",
    "Analizando los cambios que pediste para tu evento",
  );

  const { fecha, diaSemana } = fechaHoyMexico();

  try {
    const { object } = await ejecutarConModelo("editor", (model) =>
      generateObject({
        model,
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
      }),
    );

    const cambiosValidados = CambiosEvento.parse(object);
    const cambiosReales = filtrarCambiosReales(eventoActual, cambiosValidados);

    if (Object.keys(cambiosReales).length === 0) {
      await registrarLogSeguro(
        eventoActual.id,
        "fin",
        "No encontré cambios por aplicar al evento",
      );
      return { evento: eventoActual, cambios: {} };
    }

    const eventoActualizado = await actualizarEvento(
      eventoActual.id,
      cambiosReales,
    );

    await registrarLogSeguro(
      eventoActual.id,
      "fin",
      `Actualicé tu evento (${Object.keys(cambiosReales).join(", ")})`,
    );

    return {
      evento: eventoActualizado,
      cambios: cambiosReales,
    };
  } catch (error) {
    await registrarLogSeguro(
      eventoActual.id,
      "error",
      "No pude aplicar los cambios al evento",
    );
    throw error;
  }
}

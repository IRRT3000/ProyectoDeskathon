/**
 * Único archivo que habla con la API para crear eventos.
 *
 * HOY RESPONDE CON DATOS FALSOS. Cuando existan las rutas de Ricardo (tarea 4),
 * `leerPlan` debe: crear el borrador con POST /api/events, mandar el plan a
 * POST /api/panel/{token}/intake y, mientras responde, consultar
 * GET /api/panel/{token} cada segundo para llamar a `alAvanzar`. `invitados` va vacío hasta
 * que el Extractor escribe "fin": si llegan por partes, la gente ya sentada cambia de silla.
 * `publicar` debe llamar a POST /api/panel/{token}/publish y consultar igual.
 */
import { bitacoraFalsa, eventoFalso, intakeFalso } from "@/lib/datos-falsos";
import type { AgentLog, Answer, Guest, IntakeResponse, PublishResponse } from "@/lib/schema";

/** Lleva una frase que se le puede mostrar tal cual a la persona. */
export class ErrorLegible extends Error {}

export type Plan = { tipo: "imagen"; imagen: Blob } | { tipo: "texto"; texto: string };
export type Avance = { bitacora: AgentLog[]; invitados: Guest[] };
export type Borrador = IntakeResponse & { adminToken: string; bitacora: AgentLog[] };
type Opciones = { signal: AbortSignal; alAvanzar: (avance: Avance) => void };

const esperar = (ms: number, signal: AbortSignal) =>
  new Promise<void>((listo, cancelar) => {
    const reloj = setTimeout(listo, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(reloj);
      cancelar(signal.reason);
    });
  });

export async function leerPlan(
  plan: Plan,
  { signal, alAvanzar }: Opciones,
): Promise<Borrador> {
  const hastaLaPregunta = bitacoraFalsa.slice(0, 4);
  for (const [i, log] of hastaLaPregunta.entries()) {
    const yaSeSabeQuienVa = hastaLaPregunta
      .slice(0, i + 1)
      .some((l) => l.agent === "extractor" && l.action === "fin");
    alAvanzar({
      bitacora: hastaLaPregunta.slice(0, i + 1),
      invitados: yaSeSabeQuienVa ? intakeFalso.guests : [],
    });
    await esperar(log.action === "inicio" ? 1800 : 1200, signal);
    // Para ver la pantalla de error mientras no hay API: escribir "error".
    if (plan.tipo === "texto" && plan.texto.trim().toLowerCase() === "error") {
      throw new ErrorLegible(
        "No encontramos ningún plan en ese texto. Di qué van a hacer, cuándo y dónde.",
      );
    }
  }
  return { ...intakeFalso, adminToken: "token-falso-solo-para-probar", bitacora: hastaLaPregunta };
}

export async function publicar(
  _adminToken: string,
  respuestas: Answer[],
  { signal, alAvanzar }: Opciones,
): Promise<PublishResponse> {
  const questions = intakeFalso.questions.filter(
    (q) => !respuestas.some((r) => r.field === q.field),
  );
  if (questions.length) return { published: false, questions };
  // Para ver estos casos mientras no hay API: contestar "falta" o "error" como lugar.
  if (respuestas.some((r) => r.value.trim().toLowerCase() === "falta")) {
    return { published: false, questions: intakeFalso.questions.filter((q) => q.field === "address") };
  }
  if (respuestas.some((r) => r.value.trim().toLowerCase() === "error")) {
    await esperar(800, signal);
    throw new ErrorLegible("No pudimos publicar tu evento. Inténtalo otra vez.");
  }
  for (let i = 4; i < bitacoraFalsa.length; i++) {
    alAvanzar({ bitacora: bitacoraFalsa.slice(4, i + 1), invitados: intakeFalso.guests });
    await esperar(1500, signal);
  }
  return { published: true, slug: eventoFalso.slug };
}

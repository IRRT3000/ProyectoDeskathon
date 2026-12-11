/**
 * Único archivo que habla con la API para crear eventos.
 *
 * HOY RESPONDE CON DATOS FALSOS. Cuando existan las rutas de Ricardo (tarea 4),
 * `leerPlan` debe: crear el borrador con POST /api/events, mandar el plan a
 * POST /api/panel/{token}/intake y, mientras responde, consultar
 * GET /api/panel/{token} cada segundo para llamar a `alAvanzar`.
 */
import { bitacoraFalsa, intakeFalso } from "@/lib/datos-falsos";
import type { AgentLog, Guest, IntakeResponse } from "@/lib/schema";

/** Lleva una frase que se le puede mostrar tal cual a la persona. */
export class ErrorLegible extends Error {}

export type Plan = { tipo: "imagen"; imagen: Blob } | { tipo: "texto"; texto: string };
export type Avance = { bitacora: AgentLog[]; invitados: Guest[] };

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
  { signal, alAvanzar }: { signal: AbortSignal; alAvanzar: (avance: Avance) => void },
): Promise<IntakeResponse> {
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
  return intakeFalso;
}

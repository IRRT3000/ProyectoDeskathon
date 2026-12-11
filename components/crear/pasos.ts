import type { AgentLog, AgentName } from "@/lib/schema";

export const NOMBRE: Record<AgentName, string> = {
  extractor: "Extractor",
  verificador: "Verificador",
  disenador: "Diseñador",
  anfitrion: "Anfitrión",
};

export type Paso = {
  agente: string;
  detalle: string;
  listo: boolean;
  /** Mientras el Verificador le regresa el trabajo al Diseñador: quién lo manda y quién lo recibe. */
  regreso?: "manda" | "recibe";
};

/** Un renglón por agente, con lo último que hizo. */
export function pasos(bitacora: AgentLog[]): Paso[] {
  const ultimo = new Map<AgentName, AgentLog>();
  for (const log of [...bitacora].sort((a, b) => a.id - b.id)) ultimo.set(log.agent, log);
  const dice = ultimo.get("verificador");
  const corrige = ultimo.get("disenador");
  // Dura hasta que el Diseñador vuelve a decir algo.
  const deRegreso = dice?.action === "regreso" && corrige && corrige.id < dice.id;
  return [...ultimo.values()].map((log) => ({
    agente: NOMBRE[log.agent],
    detalle: log.detail,
    listo:
      (log.action === "fin" || log.action === "pregunta" || log.action === "cambio") &&
      !(deRegreso && log === corrige),
    ...(deRegreso && (log === dice || log === corrige)
      ? { regreso: log === dice ? ("manda" as const) : ("recibe" as const) }
      : {}),
  }));
}

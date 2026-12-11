import type { AgentLog, AgentName } from "@/lib/schema";

export const NOMBRE: Record<AgentName, string> = {
  extractor: "Extractor",
  verificador: "Verificador",
  disenador: "Diseñador",
  anfitrion: "Anfitrión",
};

export type Paso = { agente: string; detalle: string; listo: boolean };

/** Un renglón por agente, con lo último que hizo. */
export function pasos(bitacora: AgentLog[]): Paso[] {
  const ultimo = new Map<AgentName, AgentLog>();
  for (const log of [...bitacora].sort((a, b) => a.id - b.id)) ultimo.set(log.agent, log);
  return [...ultimo.values()].map((log) => ({
    agente: NOMBRE[log.agent],
    detalle: log.detail,
    listo: log.action === "fin" || log.action === "pregunta" || log.action === "cambio",
  }));
}

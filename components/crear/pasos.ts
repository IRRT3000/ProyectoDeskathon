import type { AgentLog, AgentName } from "@/lib/schema";

export const NOMBRE: Record<AgentName, string> = {
  extractor: "Extractor",
  verificador: "Verificador",
  disenador: "Diseñador",
  anfitrion: "Anfitrión",
};

/** Lo que dijo un agente, sin códigos de color ni puntos de más. Las palabras no se tocan. */
export const claro = (detalle: string) =>
  detalle
    .replace(/ con colores #[0-9a-f]{3,8}(?: y #[0-9a-f]{3,8})*/gi, "")
    .replace(/ ?\(#[0-9a-f]{3,8}\)/gi, "")
    .replace(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi, "ese color")
    .replace(/\.[^\p{L}\p{N}\s.]*\.(?=\s|$)/gu, ".");

const trabaja = (log: AgentLog) => log.action === "inicio" || log.action === "error";

/** Para leer lo que ya pasó: sin los "Revisando…" de un agente que después ya dijo algo. */
export function resultados(bitacora: AgentLog[]): AgentLog[] {
  const orden = [...bitacora].sort((a, b) => a.id - b.id);
  const hechos = orden.filter(
    (log, i) => log.action !== "inicio" || !orden.slice(i + 1).some((otro) => otro.agent === log.agent),
  );
  // Lo mismo dos veces seguidas (al leer el plan y al publicar) se lee una sola vez.
  return hechos.filter((log, i) => {
    const antes = hechos[i - 1];
    return !antes || antes.agent !== log.agent || antes.action !== log.action || antes.detail !== log.detail;
  });
}

/**
 * Los últimos resultados. Si el Verificador regresó un trabajo y todavía no hay cambios de quien
 * organiza, empieza en lo que se regresó: ahí se ve que los agentes trabajan juntos.
 */
export function loUltimo(hechos: AgentLog[]): AgentLog[] {
  // Contestar una pregunta no es un cambio: no tapa el regreso.
  const deLaPagina = hechos.filter((log) => log.agent !== "anfitrion");
  const regreso = deLaPagina.findLastIndex((log) => log.action === "regreso");
  const antes = deLaPagina
    .slice(0, Math.max(regreso, 0))
    .findLastIndex((log) => log.agent !== "verificador" && !trabaja(log));
  const tramo = deLaPagina.slice(Math.max(antes, 0));
  const cambio = hechos.some((log) => log.agent === "anfitrion" && log.action === "cambio");
  // Si es más largo, hubo otro intento después y lo último ya es otra cosa.
  return antes < 0 || cambio || tramo.length > 5 ? hechos.slice(-3) : tramo;
}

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
    detalle: claro(log.detail),
    listo:
      (log.action === "fin" || log.action === "pregunta" || log.action === "cambio") &&
      !(deRegreso && log === corrige),
    ...(deRegreso && (log === dice || log === corrige)
      ? { regreso: log === dice ? ("manda" as const) : ("recibe" as const) }
      : {}),
  }));
}

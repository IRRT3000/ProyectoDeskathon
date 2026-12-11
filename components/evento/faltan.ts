/** Cuánto falta para la fiesta. Sin React, para poder probarlo. */

export type Faltan = {
  tipo: "dias" | "manana" | "hoy" | "empezo" | "paso";
  texto: string;
  /** Solo para "dias": el número, que se anima aparte. */
  dias?: number;
};

/** Momento actual en la zona del evento: { fecha: "2026-12-11", hora: "17:05" }. */
export type Ahora = { fecha: string; hora: string };

export function ahoraEn(zona: string, momento: Date = new Date()): Ahora {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: zona,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(momento);
  const p = (tipo: string) => partes.find((x) => x.type === tipo)?.value ?? "00";
  return { fecha: `${p("year")}-${p("month")}-${p("day")}`, hora: `${p("hour")}:${p("minute")}` };
}

/** Días de calendario entre dos fechas "YYYY-MM-DD". */
export function diasEntre(desde: string, hasta: string): number {
  const dia = (f: string) => {
    const [a, m, d] = f.split("-").map(Number);
    return Date.UTC(a, m - 1, d) / 86_400_000;
  };
  return Math.round(dia(hasta) - dia(desde));
}

/**
 * Si no dicen a qué hora acaba, la fiesta sigue hasta las 5 de la mañana: mejor decir "Ya empezó"
 * de más que dar por terminada una fiesta que sigue. Una que empieza de madrugada dura 6 horas.
 */
function finSupuesto(hora: string): string {
  if (hora >= "05:00") return "05:00";
  const [h, m] = hora.split(":").map(Number);
  return `${String(h + 6).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Qué decir junto a la fecha. `fin` menor que `hora` = la fiesta termina al día siguiente.
 * Sin `fin`, ver `finSupuesto`.
 */
export function cuantoFalta(fecha: string, hora: string, fin: string | null, ahora: Ahora): Faltan {
  const dias = diasEntre(ahora.fecha, fecha);
  const acaba = fin ?? finSupuesto(hora);
  const cruzaMedianoche = acaba < hora;
  if (dias > 1) return { tipo: "dias", texto: `Faltan ${dias} días`, dias };
  if (dias === 1) return { tipo: "manana", texto: "Es mañana" };
  if (dias === 0) {
    if (ahora.hora < hora) return { tipo: "hoy", texto: "¡Es hoy!" };
    if (cruzaMedianoche || ahora.hora < acaba) return { tipo: "empezo", texto: "Ya empezó" };
    return { tipo: "paso", texto: "Esta fiesta ya pasó" };
  }
  // Empezó ayer y termina hoy en la madrugada.
  if (dias === -1 && cruzaMedianoche && ahora.hora < acaba)
    return { tipo: "empezo", texto: "Ya empezó" };
  return { tipo: "paso", texto: "Esta fiesta ya pasó" };
}

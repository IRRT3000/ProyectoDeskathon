import { LocalDate, ZONA_HORARIA, type WhenMention } from "./schema";

/** ISO 8601: lunes = 1 ... sábado = 6, domingo = 7. */
const DIA_SEMANA_ISO: Record<NonNullable<WhenMention["weekday"]>, number> = {
  lunes: 1,
  martes: 2,
  miercoles: 3,
  jueves: 4,
  viernes: 5,
  sabado: 6,
  domingo: 7,
};

interface PartesFecha {
  year: number;
  month: number;
  day: number;
}

/** Obtiene año, mes (1-12) y día (1-31) actuales en America/Mexico_City. */
export function hoyEnMexico(ahora: Date = new Date()): PartesFecha {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONA_HORARIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(ahora);

  const get = (type: string) =>
    Number(partes.find((p) => p.type === type)?.value ?? "0");

  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
  };
}

function formatearFecha({ year, month, day }: PartesFecha): string | null {
  const iso = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return LocalDate.safeParse(iso).success ? iso : null;
}

function sumarDias(base: PartesFecha, dias: number): PartesFecha {
  const utc = new Date(Date.UTC(base.year, base.month - 1, base.day + dias));
  return {
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
  };
}

/** Día de la semana en ISO (lunes = 1 ... domingo = 7). */
function diaSemanaIso(fecha: PartesFecha): number {
  const jsDay = new Date(
    Date.UTC(fecha.year, fecha.month - 1, fecha.day),
  ).getUTCDay();
  return jsDay === 0 ? 7 : jsDay;
}

function compararFechas(a: PartesFecha, b: PartesFecha): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

const DIAS_SEMANA_TEXTO = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
] as const;

const MESES_TEXTO = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

/**
 * Formatea una fecha local `"YYYY-MM-DD"` para el usuario en español de México.
 * Ejemplo: `"2026-12-20"` -> `"domingo 20 de diciembre"`.
 */
export function formatearFechaUsuario(isoDate: string | null): string | null {
  if (!isoDate || !LocalDate.safeParse(isoDate).success) return isoDate;
  const [y, m, d] = isoDate.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const diaSemana = DIAS_SEMANA_TEXTO[utc.getUTCDay()];
  const mes = MESES_TEXTO[m - 1];
  return `${diaSemana} ${d} de ${mes}`;
}

export interface FechaResuelta {
  date: string | null;
  yaPaso: boolean;
  noCuadra: boolean;
  /** Dijeron solo el día de la semana y es el mismo de hoy: puede ser hoy o en 8 días. */
  esHoyDudoso?: boolean;
}

/**
 * Convierte un `WhenMention` del Extractor en una fecha local `YYYY-MM-DD`
 * usando la zona horaria `America/Mexico_City`.
 * - Para `next_week` usa `diff = (8 - hoy) + (objetivo - 1)` en numeración ISO (lunes=1..domingo=7).
 * - Si la fecha ya pasó o el día de la semana no cuadra con el número (ej. "viernes 19"
 *   cuando el 19 es sábado), devuelve `date: null` para que el Verificador pregunte.
 */
export function resolverFecha(
  when: WhenMention | null | undefined,
  ahora: Date = new Date(),
): FechaResuelta {
  if (!when) return { date: null, yaPaso: false, noCuadra: false };

  const hoy = hoyEnMexico(ahora);

  // 1. Referencia relativa directa ("hoy" = 0, "mañana" = 1, etc.)
  if (when.days_from_today !== null) {
    const objetivo = sumarDias(hoy, when.days_from_today);
    const yaPaso = compararFechas(objetivo, hoy) < 0;
    if (yaPaso) {
      return { date: null, yaPaso: true, noCuadra: false };
    }
    if (
      when.weekday !== null &&
      diaSemanaIso(objetivo) !== DIA_SEMANA_ISO[when.weekday]
    ) {
      return { date: null, yaPaso: false, noCuadra: true };
    }
    return {
      date: formatearFecha(objetivo),
      yaPaso: false,
      noCuadra: false,
    };
  }

  // 2. Día del mes explícito (ej. "sábado 19", "19 de diciembre", "2026-12-19")
  if (when.day !== null) {
    let year = when.year ?? hoy.year;
    let month = when.month ?? hoy.month;

    if (when.month === null && when.year === null) {
      if (when.day < hoy.day) {
        month += 1;
        if (month > 12) {
          month = 1;
          year += 1;
        }
      }
    } else if (when.year === null && when.month !== null) {
      const candidato: PartesFecha = { year, month, day: when.day };
      if (compararFechas(candidato, hoy) < 0) {
        // «El 5 de diciembre» dicho el 11 es un chat viejo, no un plan para dentro de un año.
        if (compararFechas(candidato, sumarDias(hoy, -60)) >= 0) {
          return { date: null, yaPaso: true, noCuadra: false };
        }
        year += 1;
      }
    }

    const objetivo: PartesFecha = { year, month, day: when.day };
    const iso = formatearFecha(objetivo);
    if (!iso) return { date: null, yaPaso: false, noCuadra: true };

    if (compararFechas(objetivo, hoy) < 0) {
      return { date: null, yaPaso: true, noCuadra: false };
    }

    if (
      when.weekday !== null &&
      diaSemanaIso(objetivo) !== DIA_SEMANA_ISO[when.weekday]
    ) {
      return { date: null, yaPaso: false, noCuadra: true };
    }

    return { date: iso, yaPaso: false, noCuadra: false };
  }

  // 3. Día de la semana sin número ("el sábado", "el lunes de la próxima semana")
  if (when.weekday !== null) {
    const hoyIso = diaSemanaIso(hoy);
    const objetivoIso = DIA_SEMANA_ISO[when.weekday];
    if (
      !when.next_week &&
      objetivoIso === hoyIso &&
      !/\bhoy\b/i.test(when.literal)
    ) {
      return { date: null, yaPaso: false, noCuadra: false, esHoyDudoso: true };
    }
    const diff = when.next_week
      ? 8 - hoyIso + (objetivoIso - 1)
      : (objetivoIso - hoyIso + 7) % 7;

    const objetivo = sumarDias(hoy, diff);
    return {
      date: formatearFecha(objetivo),
      yaPaso: false,
      noCuadra: false,
    };
  }

  return { date: null, yaPaso: false, noCuadra: false };
}

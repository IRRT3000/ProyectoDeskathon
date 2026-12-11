import { LocalDate, ZONA_HORARIA, type WhenMention } from "./schema";

const DIA_SEMANA_INDICE: Record<NonNullable<WhenMention["weekday"]>, number> = {
  domingo: 0,
  lunes: 1,
  martes: 2,
  miercoles: 3,
  jueves: 4,
  viernes: 5,
  sabado: 6,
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

function diaDeLaSemana(fecha: PartesFecha): number {
  return new Date(Date.UTC(fecha.year, fecha.month - 1, fecha.day)).getUTCDay();
}

function compararFechas(a: PartesFecha, b: PartesFecha): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

export interface FechaResuelta {
  date: string | null;
  yaPaso: boolean;
}

/**
 * Convierte un `WhenMention` del Extractor en una fecha local `YYYY-MM-DD`
 * usando la zona horaria `America/Mexico_City`. Nunca inventa una fecha si no hay pistas.
 */
export function resolverFecha(
  when: WhenMention | null | undefined,
  ahora: Date = new Date(),
): FechaResuelta {
  if (!when) return { date: null, yaPaso: false };

  const hoy = hoyEnMexico(ahora);

  // 1. Referencia relativa directa ("hoy" = 0, "mañana" = 1, etc.)
  if (when.days_from_today !== null) {
    const objetivo = sumarDias(hoy, when.days_from_today);
    const iso = formatearFecha(objetivo);
    return {
      date: iso,
      yaPaso: compararFechas(objetivo, hoy) < 0,
    };
  }

  // 2. Día del mes explícito (ej. "sábado 19", "19 de diciembre", "2026-12-19")
  if (when.day !== null) {
    let year = when.year ?? hoy.year;
    let month = when.month ?? hoy.month;

    if (when.month === null && when.year === null) {
      // Si el día ya pasó este mes, avanzamos al mes siguiente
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
        year += 1;
      }
    }

    const objetivo: PartesFecha = { year, month, day: when.day };
    const iso = formatearFecha(objetivo);
    if (!iso) return { date: null, yaPaso: false };

    return {
      date: iso,
      yaPaso: compararFechas(objetivo, hoy) < 0,
    };
  }

  // 3. Día de la semana sin número ("el sábado", "el próximo viernes")
  if (when.weekday !== null) {
    const hoySemana = diaDeLaSemana(hoy);
    const objetivoSemana = DIA_SEMANA_INDICE[when.weekday];
    let diff = (objetivoSemana - hoySemana + 7) % 7;

    if (when.next_week) {
      diff = diff === 0 ? 7 : diff + 7;
    }

    const objetivo = sumarDias(hoy, diff);
    return {
      date: formatearFecha(objetivo),
      yaPaso: false,
    };
  }

  return { date: null, yaPaso: false };
}

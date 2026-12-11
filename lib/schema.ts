/**
 * Contrato de EVENTO.AI. Única fuente de tipos para pantallas, API y agentes.
 * Se cambia solo de acuerdo entre Ian y Ricardo.
 *
 * Reglas:
 * - Lo que todavía no se sabe es `null`. Nunca se inventa.
 * - La fecha y la hora del evento son locales (`date` + `time` + `timezone`),
 *   no UTC. Se muestran tal cual, sin convertirlas.
 * - `EventRow` y `GuestRow` llevan secretos: no salen del servidor.
 */
import { z } from "zod";

export const ZONA_HORARIA = "America/Mexico_City";

// ---------- Piezas ----------

/** "2026-12-19" */
export const LocalDate = z.iso.date();
/** "17:00", en 24 horas */
export const LocalTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const HexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const Escena = z.enum(["asada", "cumple", "posada", "peda", "partido", "gala"]);
export type Escena = z.infer<typeof Escena>;

/** Lo que devuelve el Diseñador. La tipografía la define cada plantilla. */
export const Design = z.object({
  template: z.enum(["fiesta", "elegante", "casual"]),
  primary: HexColor,
  accent: HexColor,
  emoji: z.string().min(1).max(8),
  headline: z.string().min(1).max(80),
  tagline: z.string().min(1).max(160),
  escena: Escena.optional(),
});
export type Design = z.infer<typeof Design>;

// ---------- Evento ----------

/** Lo que ve el organizador en su panel. */
export const Event = z.object({
  id: z.uuid(),
  slug: z.string().min(1),
  state: z.enum(["borrador", "publicado"]),
  title: z.string().max(80).nullable(),
  description: z.string().max(600).nullable(),
  date: LocalDate.nullable(),
  time: LocalTime.nullable(),
  /** Si es menor que `time`, el evento termina al día siguiente. */
  end_time: LocalTime.nullable(),
  timezone: z.string(),
  /** Como le dicen: "Casa de Beto". */
  place_name: z.string().max(120).nullable(),
  /** Dirección que entiende Google Maps. */
  address: z.string().max(240).nullable(),
  bring_items: z.array(z.string().max(80)).max(12),
  /** Máximo de personas, no de confirmaciones. `null` = sin límite. */
  capacity: z.number().int().positive().nullable(),
  rsvp_open: z.boolean(),
  design: Design.nullable(),
});
export type Event = z.infer<typeof Event>;

/** Fila completa de la base de datos. Solo servidor. */
export const EventRow = Event.extend({ admin_token: z.string().min(20) });
export type EventRow = z.infer<typeof EventRow>;

/** Lo que ve un invitado en /e/{slug}. Sin nombres de otros invitados. */
export const PublicEvent = Event.omit({ id: true, state: true }).extend({
  title: z.string().max(80),
  date: LocalDate,
  time: LocalTime,
  address: z.string().max(240),
  design: Design,
  /** Personas que van, contando acompañantes. */
  attending: z.number().int().nonnegative(),
  full: z.boolean(),
});
export type PublicEvent = z.infer<typeof PublicEvent>;

// ---------- Invitados ----------

export const GuestStatus = z.enum(["si", "no", "talvez"]);
export type GuestStatus = z.infer<typeof GuestStatus>;

export const Guest = z.object({
  id: z.uuid(),
  event_id: z.uuid(),
  name: z.string().min(1).max(60),
  /** Nombre normalizado con `toNameKey`, para no duplicar invitados. */
  name_key: z.string().min(1),
  status: GuestStatus,
  /** Total de personas, contando al invitado. "Vamos 3" = 3. */
  party_size: z.number().int().min(1).max(20),
  /** "chat": lo dijo en la captura. "web": lo confirmó en la página. */
  source: z.enum(["chat", "web"]),
});
export type Guest = z.infer<typeof Guest>;

/** Fila completa de la base de datos. Solo servidor. */
export const GuestRow = Guest.extend({ rsvp_token: z.string().nullable() });
export type GuestRow = z.infer<typeof GuestRow>;

/** "  José  Ángel " y "jose angel" son la misma persona. */
export function toNameKey(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

/** Un solo lugar para contar: lo usan el panel, la página y el cupo. */
export function countGuests(guests: Pick<Guest, "status" | "party_size" | "source">[]) {
  const van = guests.filter((g) => g.status === "si");
  return {
    /** Personas que van, contando acompañantes. */
    attending: van.reduce((total, g) => total + g.party_size, 0),
    /** Invitados que confirmaron en la página. */
    confirmed: van.filter((g) => g.source === "web").length,
    /** Dijeron que sí en el chat, pero no han confirmado en la página. */
    saidInChat: van.filter((g) => g.source === "chat").length,
    maybe: guests.filter((g) => g.status === "talvez").length,
    declined: guests.filter((g) => g.status === "no").length,
  };
}

// ---------- Bitácora de agentes ----------

export const AgentName = z.enum(["extractor", "verificador", "disenador", "anfitrion"]);
export type AgentName = z.infer<typeof AgentName>;

export const AgentLog = z.object({
  /** Crece siempre: sirve para ordenar. */
  id: z.number().int(),
  event_id: z.uuid(),
  agent: AgentName,
  /** "regreso": el Verificador le devolvió el trabajo a otro agente. */
  action: z.enum(["inicio", "fin", "pregunta", "regreso", "cambio", "error"]),
  /** Frase para el organizador, en español simple. Se muestra tal cual. */
  detail: z.string().max(300),
  created_at: z.iso.datetime({ offset: true }),
});
export type AgentLog = z.infer<typeof AgentLog>;

// ---------- Salida del Extractor ----------

/**
 * Cómo se mencionó la fecha. El Extractor solo copia lo que leyó;
 * el código calcula la fecha real. "El sábado" = weekday "sabado", lo demás null.
 */
export const WhenMention = z.object({
  /** Palabras exactas: "el sábado 19 a las 5". */
  literal: z.string(),
  weekday: z
    .enum(["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"])
    .nullable(),
  /** true solo si dijeron "el próximo" o "el de la otra semana". */
  next_week: z.boolean(),
  /** "hoy" = 0, "mañana" = 1. */
  days_from_today: z.number().int().nullable(),
  day: z.number().int().min(1).max(31).nullable(),
  month: z.number().int().min(1).max(12).nullable(),
  year: z.number().int().nullable(),
  time: LocalTime.nullable(),
  end_time: LocalTime.nullable(),
  /** true si dijeron "a las 5" sin aclarar mañana o tarde. */
  time_assumed: z.boolean(),
});
export type WhenMention = z.infer<typeof WhenMention>;

export const Extraction = z.object({
  title: z.string().max(80).nullable(),
  description: z.string().max(600).nullable(),
  when: WhenMention.nullable(),
  place_name: z.string().max(120).nullable(),
  address: z.string().max(240).nullable(),
  bring_items: z.array(z.string().max(80)).max(12),
  capacity: z.number().int().positive().nullable(),
  guests: z.array(Guest.pick({ name: true, status: true, party_size: true })),
});
export type Extraction = z.infer<typeof Extraction>;

// ---------- Preguntas del Verificador ----------

export const QuestionField = z.enum(["title", "date", "time", "address"]);
export type QuestionField = z.infer<typeof QuestionField>;

/**
 * La pantalla elige el control según `field`: calendario para "date",
 * reloj para "time", texto para lo demás.
 */
export const Question = z.object({
  field: QuestionField,
  text: z.string().max(200),
  /** Respuestas de un toque. `value` ya viene en el formato de `Answer`. */
  suggestions: z.array(z.object({ label: z.string(), value: z.string() })).max(4),
});
export type Question = z.infer<typeof Question>;

/** `value`: "2026-12-19" para date, "17:00" para time, texto para lo demás. */
export const Answer = z.discriminatedUnion("field", [
  z.object({ field: z.literal("title"), value: z.string().trim().min(1).max(80) }),
  z.object({ field: z.literal("date"), value: LocalDate }),
  z.object({ field: z.literal("time"), value: LocalTime }),
  z.object({ field: z.literal("address"), value: z.string().trim().min(1).max(240) }),
]);
export type Answer = z.infer<typeof Answer>;

// ---------- API ----------

/** Toda respuesta con estado 4xx o 5xx tiene esta forma. */
export const ApiError = z.object({
  error: z.object({
    code: z.enum([
      "datos_invalidos",
      "no_encontrado",
      "archivo_muy_grande",
      "confirmaciones_cerradas",
      "cupo_lleno",
      "demasiadas_solicitudes",
      "agente_fallo",
    ]),
    /** Frase para el usuario. Se muestra tal cual. */
    message: z.string(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;

/** POST /api/events — sin cuerpo. Crea el borrador. */
export const CreateEventResponse = z.object({ slug: z.string(), admin_token: z.string() });
export type CreateEventResponse = z.infer<typeof CreateEventResponse>;

/**
 * POST /api/panel/{token}/intake — multipart/form-data con al menos uno de
 * estos campos. La imagen y el audio se reducen antes de enviarse.
 */
export const INTAKE_FIELDS = { text: "text", image: "image", audio: "audio" } as const;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export const IntakeResponse = z.object({
  event: Event,
  guests: z.array(Guest),
  /** Vacío = ya se puede publicar. */
  questions: z.array(Question).max(3),
});
export type IntakeResponse = z.infer<typeof IntakeResponse>;

/** POST /api/panel/{token}/publish */
export const PublishRequest = z.object({ answers: z.array(Answer) });
export type PublishRequest = z.infer<typeof PublishRequest>;

/** Si aún falta algo no publica: regresa las preguntas que quedan. */
export const PublishResponse = z.discriminatedUnion("published", [
  z.object({ published: z.literal(true), slug: z.string() }),
  z.object({ published: z.literal(false), questions: z.array(Question).min(1).max(3) }),
]);
export type PublishResponse = z.infer<typeof PublishResponse>;

/** GET /api/panel/{token} */
export const PanelResponse = z.object({
  event: Event,
  guests: z.array(Guest),
  logs: z.array(AgentLog),
});
export type PanelResponse = z.infer<typeof PanelResponse>;

/** POST /api/panel/{token}/chat */
export const ChatRequest = z.object({ message: z.string().trim().min(1).max(500) });
export type ChatRequest = z.infer<typeof ChatRequest>;

export const ChatResponse = z.object({
  reply: z.string(),
  /** Listos para mostrar: { label: "Hora", before: "5:00 p.m.", after: "6:00 p.m." } */
  changes: z.array(
    z.object({ label: z.string(), before: z.string().nullable(), after: z.string() }),
  ),
  /** Aviso para el grupo, si el cambio afecta a los invitados. */
  whatsapp_text: z.string().nullable(),
});
export type ChatResponse = z.infer<typeof ChatResponse>;

/** POST /api/events/{slug}/rsvp */
export const RsvpRequest = z.object({
  name: z.string().trim().min(1).max(60),
  status: GuestStatus,
  party_size: z.number().int().min(1).max(20),
  /** El que devolvió la confirmación anterior, si este celular ya confirmó. */
  rsvp_token: z.string().nullable(),
});
export type RsvpRequest = z.infer<typeof RsvpRequest>;

/** La página guarda `rsvp_token` en el celular para poder cambiar la respuesta. */
export const RsvpResponse = z.object({ rsvp_token: z.string(), attending: z.number().int() });
export type RsvpResponse = z.infer<typeof RsvpResponse>;

/**
 * Datos falsos para diseñar pantallas y probar agentes sin API.
 * Salen del chat ficticio de pruebas/chat-carne-asada.md. Nadie aquí es real.
 */
import {
  ZONA_HORARIA,
  countGuests,
  toNameKey,
  type AgentLog,
  type ChatResponse,
  type Design,
  type Event,
  type Extraction,
  type Guest,
  type IntakeResponse,
  type PanelResponse,
  type PublicEvent,
} from "./schema";

const EVENT_ID = "7d0f3c52-3c1e-4c55-9a40-2f6b1d8e9a01";

/** Lo que el Extractor debe sacar del chat ficticio. Sirve para evaluarlo. */
export const extraccionEsperada: Extraction = {
  title: "Carne asada de fin de año",
  description: null,
  when: {
    literal: "el sábado 19 a las 5",
    weekday: "sabado",
    next_week: false,
    days_from_today: null,
    day: 19,
    month: null,
    year: null,
    time: "17:00",
    end_time: null,
    time_assumed: true,
  },
  place_name: "El parque",
  address: null,
  bring_items: ["Una silla"],
  capacity: null,
  guests: [
    { name: "Beto", status: "si", party_size: 1 },
    { name: "Mariana", status: "si", party_size: 2 },
    { name: "Chuy", status: "si", party_size: 1 },
    { name: "Karla", status: "si", party_size: 3 },
    { name: "Sofi", status: "talvez", party_size: 1 },
    { name: "Luis", status: "no", party_size: 1 },
  ],
};

export const disenoFalso: Design = {
  template: "fiesta",
  primary: "#B3261E",
  accent: "#FFC247",
  emoji: "🔥",
  headline: "Se prende el carbón",
  tagline: "Carne, amigos y el último pretexto del año para juntarnos.",
};

/** El borrador después del Extractor: todavía falta la dirección. */
export const borradorFalso: Event = {
  id: EVENT_ID,
  slug: "carne-asada-k7m2",
  state: "borrador",
  title: "Carne asada de fin de año",
  description: null,
  date: "2026-12-19",
  time: "17:00",
  end_time: null,
  timezone: ZONA_HORARIA,
  place_name: "El parque",
  address: null,
  bring_items: ["Una silla"],
  capacity: null,
  rsvp_open: true,
  design: null,
};

/** El mismo evento, ya publicado. */
export const eventoFalso: Event = {
  ...borradorFalso,
  state: "publicado",
  description:
    "Nos juntamos a cerrar el año con una carne asada. Hay asador y sombra; tú trae las ganas.",
  place_name: "Parque Metropolitano",
  address: "Parque Metropolitano, Zapopan, Jalisco",
  capacity: 20,
  design: disenoFalso,
};

function invitado(
  n: number,
  name: string,
  status: Guest["status"],
  party_size: number,
  source: Guest["source"],
): Guest {
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
    event_id: EVENT_ID,
    name,
    name_key: toNameKey(name),
    status,
    party_size,
    source,
  };
}

/** Recién leídos del chat: nadie ha confirmado en la página. */
export const invitadosDelChat: Guest[] = extraccionEsperada.guests.map((g, i) =>
  invitado(i + 1, g.name, g.status, g.party_size, "chat"),
);

/** Un rato después: Mariana confirmó en la página y llegó Diana, que no salía en el chat. */
export const invitadosFalsos: Guest[] = [
  ...invitadosDelChat.map((g) => (g.name === "Mariana" ? { ...g, source: "web" as const } : g)),
  invitado(7, "Diana", "si", 1, "web"),
];

function paso(
  id: number,
  segundo: number,
  agent: AgentLog["agent"],
  action: AgentLog["action"],
  detail: string,
): AgentLog {
  const created_at = `2026-12-11T18:00:${String(segundo).padStart(2, "0")}-06:00`;
  return { id, event_id: EVENT_ID, agent, action, detail, created_at };
}

export const bitacoraFalsa: AgentLog[] = [
  paso(1, 0, "extractor", "inicio", "Leyendo tu captura"),
  paso(2, 6, "extractor", "fin", "Encontré «Carne asada de fin de año»: van 7, 1 tal vez y 1 no puede"),
  paso(3, 7, "verificador", "inicio", "Revisando que no falte nada"),
  paso(4, 9, "verificador", "pregunta", "Falta la dirección: dijeron «el parque», pero no cuál"),
  paso(5, 24, "disenador", "inicio", "Eligiendo estilo, colores y textos"),
  paso(6, 29, "disenador", "fin", "Estilo fiesta, en rojo carbón y amarillo"),
  paso(7, 31, "verificador", "regreso", "El texto decía «esta noche», pero es a las 5. Se lo regresé al Diseñador"),
  paso(8, 35, "disenador", "fin", "Corregí el texto"),
  paso(9, 37, "verificador", "fin", "Todo coincide. Tu página está publicada"),
];

/** Respuesta de POST /intake */
export const intakeFalso: IntakeResponse = {
  event: borradorFalso,
  guests: invitadosDelChat,
  questions: [
    {
      field: "address",
      text: "Dijeron que es en «el parque». ¿En cuál? Escribe el nombre o la dirección.",
      suggestions: [],
    },
    {
      field: "time",
      text: "Dijeron «a las 5». ¿Es a las 5 de la tarde?",
      suggestions: [{ label: "Sí, 5:00 p.m.", value: "17:00" }],
    },
  ],
};

/** Respuesta de GET /api/panel/{token} */
export const panelFalso: PanelResponse = {
  event: eventoFalso,
  guests: invitadosFalsos,
  logs: bitacoraFalsa,
};

/** Respuesta de GET /api/events/{slug} */
export const eventoPublicoFalso: PublicEvent = {
  slug: eventoFalso.slug,
  title: "Carne asada de fin de año",
  description: eventoFalso.description,
  date: "2026-12-19",
  time: "17:00",
  end_time: null,
  timezone: ZONA_HORARIA,
  place_name: eventoFalso.place_name,
  address: "Parque Metropolitano, Zapopan, Jalisco",
  bring_items: eventoFalso.bring_items,
  capacity: eventoFalso.capacity,
  rsvp_open: true,
  design: disenoFalso,
  attending: countGuests(invitadosFalsos).attending,
  full: false,
};

/** Respuesta de POST /chat a «cámbialo a las 6 y que cada quien lleve refresco» */
export const chatFalso: ChatResponse = {
  reply: "Listo. Ahora es a las 6 de la tarde y agregué el refresco a la lista.",
  changes: [
    { label: "Hora", before: "5:00 p.m.", after: "6:00 p.m." },
    { label: "Qué llevar", before: "Una silla", after: "Una silla, un refresco" },
  ],
  whatsapp_text:
    "¡Cambio de hora! La carne asada del sábado 19 ahora es a las 6:00 p.m. Y cada quien lleve un refresco, porfa 🔥",
};

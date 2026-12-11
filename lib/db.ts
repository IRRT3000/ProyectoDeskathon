import { randomBytes, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod";
import {
  AgentLog,
  Event,
  EventRow,
  Guest,
  GuestRow,
  PanelResponse,
  PublicEvent,
  RsvpRequest,
  RsvpResponse,
  ZONA_HORARIA,
  countGuests,
  toNameKey,
  type AgentName,
  type ApiError,
  type Extraction,
  type GuestStatus,
} from "./schema";

const EVENT_COLUMNS =
  "id, slug, state, title, description, date, time, end_time, timezone, place_name, address, bring_items, capacity, rsvp_open, design";

const EVENT_ROW_COLUMNS = `${EVENT_COLUMNS}, admin_token`;

/** Error de negocio/base de datos mapeable directamente a `ApiError`. */
export class ErrorDb extends Error {
  readonly code: ApiError["error"]["code"];
  readonly status: number;

  constructor(
    code: ApiError["error"]["code"],
    message: string,
    status: number,
  ) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

/** Campos editables de un evento (nunca permite sobreescribir id, slug ni admin_token). */
export const CambiosEvento = Event.pick({
  state: true,
  title: true,
  description: true,
  date: true,
  time: true,
  end_time: true,
  timezone: true,
  place_name: true,
  address: true,
  bring_items: true,
  capacity: true,
  rsvp_open: true,
  design: true,
}).partial();
export type CambiosEvento = z.infer<typeof CambiosEvento>;

export interface OpcionesInvitado {
  partySize?: number;
  source?: Guest["source"];
  rsvpToken?: string | null;
}

export interface BorradorCreado {
  id: string;
  slug: string;
  admin_token: string;
}

let supabaseAdmin: SupabaseClient | null = null;

/**
 * Cliente de Supabase solo para servidor (usa la llave secreta / service_role).
 * Se inicializa bajo demanda para no fallar en build o pruebas sin variables.
 */
function getSupabase(): SupabaseClient {
  if (supabaseAdmin) return supabaseAdmin;

  const url = process.env.SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Faltan SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY (o SUPABASE_SECRET_KEY) en .env.local.",
    );
  }

  supabaseAdmin = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return supabaseAdmin;
}

/**
 * Limpia el título del evento y le agrega un sufijo aleatorio de 4 caracteres.
 * Ejemplo: "Carne Asada del Sábado" -> "carne-asada-del-sabado-a1b2".
 */
export function generarSlug(titulo: string | null): string {
  const base = (titulo ?? "evento")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);

  const sufijo = randomBytes(2).toString("hex");
  return `${base || "evento"}-${sufijo}`;
}

/**
 * Crea un borrador vacío en `events` antes de que arranquen los agentes,
 * para que `agent_log` tenga `event_id` y el frontend pueda hacer polling en vivo.
 */
export async function crearBorradorVacio(): Promise<BorradorCreado> {
  const supabase = getSupabase();
  const slug = generarSlug(null);
  const adminToken = randomUUID();

  const { data, error } = await supabase
    .from("events")
    .insert({
      slug,
      admin_token: adminToken,
      state: "borrador",
      timezone: ZONA_HORARIA,
      bring_items: [],
      rsvp_open: true,
    })
    .select(EVENT_ROW_COLUMNS)
    .single();

  if (error) {
    throw new Error(`No se pudo crear el borrador del evento: ${error.message}`);
  }

  const evento = EventRow.parse(data);
  return {
    id: evento.id,
    slug: evento.slug,
    admin_token: evento.admin_token,
  };
}

/**
 * Inserta el evento en estado "borrador" a partir de la salida del Extractor
 * y guarda en `guests` a los invitados extraídos (si falla un invitado, solo avisa con warn).
 * Devuelve el EventRow completo (con `id`, `slug` y `admin_token`). Solo servidor.
 */
export async function guardarEvento(
  eventoExtraido: Extraction,
  fechaResuelta: string | null = null,
): Promise<EventRow> {
  const supabase = getSupabase();
  const slug = generarSlug(eventoExtraido.title);
  const adminToken = randomUUID();

  const { data, error } = await supabase
    .from("events")
    .insert({
      slug,
      admin_token: adminToken,
      state: "borrador",
      title: eventoExtraido.title,
      description: eventoExtraido.description,
      date: fechaResuelta,
      time: eventoExtraido.when?.time ?? null,
      end_time: eventoExtraido.when?.end_time ?? null,
      timezone: ZONA_HORARIA,
      place_name: eventoExtraido.place_name,
      address: eventoExtraido.address,
      bring_items: eventoExtraido.bring_items,
      capacity: eventoExtraido.capacity,
      rsvp_open: true,
      design: null,
    })
    .select(EVENT_ROW_COLUMNS)
    .single();

  if (error) {
    throw new Error(`No se pudo guardar el evento: ${error.message}`);
  }

  const evento = EventRow.parse(data);

  try {
    await registrarLog(
      evento.id,
      "extractor",
      "cambio",
      "Borrador del evento guardado",
    );
  } catch (logError) {
    console.warn(
      `[guardarEvento] No se pudo registrar el log inicial para el evento ${evento.id}:`,
      logError,
    );
  }

  if (eventoExtraido.guests.length > 0) {
    for (const invitado of eventoExtraido.guests) {
      try {
        await guardarInvitado(evento.id, invitado.name, invitado.status, {
          partySize: invitado.party_size,
          source: "chat",
        });
      } catch (guestError) {
        console.warn(
          `[guardarEvento] No se pudo guardar al invitado "${invitado.name}" para el evento ${evento.id}:`,
          guestError,
        );
      }
    }
  }

  return evento;
}

/**
 * Reemplaza los invitados con `source = "chat"` de un borrador existente
 * (deduplicando por `name_key`) y devuelve la lista actualizada de invitados.
 */
export async function reemplazarInvitadosDelChat(
  eventoId: string,
  invitados: Extraction["guests"],
): Promise<Guest[]> {
  const supabase = getSupabase();

  const { error: deleteError } = await supabase
    .from("guests")
    .delete()
    .eq("event_id", eventoId)
    .eq("source", "chat");

  if (deleteError) {
    console.warn(
      `[reemplazarInvitadosDelChat] No se pudieron limpiar invitados previos de chat:`,
      deleteError,
    );
  }

  const vistos = new Set<string>();
  for (const invitado of invitados) {
    const clave = toNameKey(invitado.name);
    if (!clave || vistos.has(clave)) continue;
    vistos.add(clave);

    try {
      await guardarInvitado(eventoId, invitado.name, invitado.status, {
        partySize: invitado.party_size,
        source: "chat",
      });
    } catch (guestError) {
      console.warn(
        `[reemplazarInvitadosDelChat] No se pudo guardar a "${invitado.name}":`,
        guestError,
      );
    }
  }

  const { data, error } = await supabase
    .from("guests")
    .select("id, event_id, name, name_key, status, party_size, source")
    .eq("event_id", eventoId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(`No se pudieron leer los invitados guardados: ${error.message}`);
  }

  return (data ?? []).map((row) => Guest.parse(row));
}

/**
 * Registra un paso en `agent_log` para la bitácora en vivo.
 */
export async function registrarLog(
  eventoId: string,
  agente: AgentName,
  accion: AgentLog["action"],
  detalle: string,
): Promise<AgentLog> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("agent_log")
    .insert({
      event_id: eventoId,
      agent: agente,
      action: accion,
      detail: detalle.slice(0, 300),
    })
    .select("id, event_id, agent, action, detail, created_at")
    .single();

  if (error) {
    throw new Error(`No se pudo registrar el log del agente: ${error.message}`);
  }

  return AgentLog.parse(data);
}

/**
 * Obtiene un evento publicado por su `slug` para la página pública `/e/{slug}`.
 * Nunca expone `admin_token` ni nombres de invitados. Devuelve `null` si no existe.
 */
export async function obtenerEventoPorSlug(
  slug: string,
): Promise<PublicEvent | null> {
  const supabase = getSupabase();

  const { data: evento, error } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .eq("slug", slug)
    .eq("state", "publicado")
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo consultar el evento: ${error.message}`);
  }

  if (!evento) {
    return null;
  }

  const { data: invitados, error: guestsError } = await supabase
    .from("guests")
    .select("status, party_size, source")
    .eq("event_id", evento.id);

  if (guestsError) {
    throw new Error(`No se pudieron contar los invitados: ${guestsError.message}`);
  }

  const { attending } = countGuests(invitados ?? []);
  const full = evento.capacity !== null && attending >= evento.capacity;

  return PublicEvent.parse({
    slug: evento.slug,
    title: evento.title,
    description: evento.description,
    date: evento.date,
    time: evento.time,
    end_time: evento.end_time,
    timezone: evento.timezone,
    place_name: evento.place_name,
    address: evento.address,
    bring_items: evento.bring_items,
    capacity: evento.capacity,
    rsvp_open: evento.rsvp_open,
    design: evento.design,
    attending,
    full,
  });
}

/**
 * Obtiene el panel completo del organizador (borrador o publicado) por `admin_token`:
 * evento, lista de invitados y bitácora de agentes. Nunca incluye `admin_token` ni `rsvp_token`.
 */
export async function obtenerEventoPorToken(
  adminToken: string,
): Promise<PanelResponse | null> {
  const supabase = getSupabase();

  const { data: evento, error } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .eq("admin_token", adminToken)
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo consultar el panel del evento: ${error.message}`);
  }

  if (!evento) {
    return null;
  }

  const [guestsRes, logsRes] = await Promise.all([
    supabase
      .from("guests")
      .select("id, event_id, name, name_key, status, party_size, source")
      .eq("event_id", evento.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("agent_log")
      .select("id, event_id, agent, action, detail, created_at")
      .eq("event_id", evento.id)
      .order("id", { ascending: true }),
  ]);

  if (guestsRes.error) {
    throw new Error(
      `No se pudieron consultar los invitados: ${guestsRes.error.message}`,
    );
  }

  if (logsRes.error) {
    throw new Error(
      `No se pudo consultar la bitácora: ${logsRes.error.message}`,
    );
  }

  return PanelResponse.parse({
    event: evento,
    guests: guestsRes.data ?? [],
    logs: logsRes.data ?? [],
  });
}

/**
 * Actualiza campos específicos de un evento en `events` (validados con `CambiosEvento`).
 * Útil para publicar el borrador o aplicar cambios pedidos por el usuario al Anfitrión.
 */
export async function actualizarEvento(
  eventoId: string,
  cambios: CambiosEvento,
): Promise<Event> {
  const cambiosValidados = CambiosEvento.parse(cambios);

  if (Object.keys(cambiosValidados).length === 0) {
    throw new Error("No se proporcionaron cambios para actualizar el evento.");
  }

  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("events")
    .update(cambiosValidados)
    .eq("id", eventoId)
    .select(EVENT_COLUMNS)
    .single();

  if (error) {
    throw new Error(`No se pudo actualizar el evento: ${error.message}`);
  }

  return Event.parse(data);
}

/**
 * Inserta un invitado en la tabla `guests` calculando `name_key` automáticamente.
 */
export async function guardarInvitado(
  eventoId: string,
  nombre: string,
  status: GuestStatus,
  opciones: OpcionesInvitado = {},
): Promise<GuestRow> {
  const supabase = getSupabase();
  const nombreLimpio = nombre.trim();
  const partySize = opciones.partySize ?? 1;
  const source = opciones.source ?? "chat";
  const rsvpToken =
    opciones.rsvpToken ?? (source === "web" ? randomUUID() : null);

  const { data, error } = await supabase
    .from("guests")
    .insert({
      event_id: eventoId,
      name: nombreLimpio,
      name_key: toNameKey(nombreLimpio),
      status,
      party_size: partySize,
      source,
      rsvp_token: rsvpToken,
    })
    .select(
      "id, event_id, name, name_key, status, party_size, source, rsvp_token",
    )
    .single();

  if (error) {
    throw new Error(`No se pudo guardar el invitado: ${error.message}`);
  }

  return GuestRow.parse(data);
}

export interface DecisionRsvp {
  existente: GuestRow | null;
  attendingDespues: number;
}

/**
 * Lógica pura de RSVP: valida cierre, cupo y deduplicación por `rsvp_token` o `name_key` del chat.
 * Lanza `ErrorDb` si el evento está cerrado o el cupo no alcanza.
 */
export function evaluarRsvp(
  evento: Pick<Event, "rsvp_open" | "capacity">,
  invitadosActuales: GuestRow[],
  solicitud: RsvpRequest,
): DecisionRsvp {
  if (!evento.rsvp_open) {
    throw new ErrorDb(
      "confirmaciones_cerradas",
      "Ya se cerraron las respuestas para este evento.",
      409,
    );
  }

  const clave = toNameKey(solicitud.name);
  const porToken = solicitud.rsvp_token
    ? (invitadosActuales.find((g) => g.rsvp_token === solicitud.rsvp_token) ??
      null)
    : null;
  const porChat =
    porToken ??
    invitadosActuales.find((g) => g.source === "chat" && g.name_key === clave) ??
    null;

  const otros = porChat
    ? invitadosActuales.filter((g) => g.id !== porChat.id)
    : invitadosActuales;

  const ocupadosActuales = countGuests(invitadosActuales).attending;
  const ocupadosOtros = countGuests(otros).attending;
  const nuevosLugares = solicitud.status === "si" ? solicitud.party_size : 0;
  const attendingDespues = ocupadosOtros + nuevosLugares;

  if (evento.capacity !== null && solicitud.status === "si") {
    const restantes = evento.capacity - ocupadosOtros;
    if (solicitud.party_size > restantes) {
      if (ocupadosActuales >= evento.capacity) {
        if (!porChat || porChat.status !== "si") {
          throw new ErrorDb(
            "cupo_lleno",
            "No encontramos tu nombre entre los que ya habían dicho que sí. Escríbelo como sales en el grupo.",
            409,
          );
        }
        throw new ErrorDb(
          "cupo_lleno",
          `Apartaste lugar para ${porChat.party_size}. Ya no caben más.`,
          409,
        );
      }

      throw new ErrorDb(
        "cupo_lleno",
        restantes <= 0
          ? "Ya se llenó el cupo para este evento."
          : restantes === 1
            ? "Solo queda 1 lugar."
            : `Solo quedan ${restantes} lugares.`,
        409,
      );
    }
  }

  return { existente: porChat, attendingDespues };
}

/**
 * Registra o actualiza la confirmación (RSVP) de un invitado en `/e/{slug}`.
 * - Bloquea si `rsvp_open` es `false` o si excede `capacity`.
 * - Si coincide `rsvp_token` o coincide `name_key` con un registro del chat (`source = "chat"`),
 *   actualiza ese invitado en lugar de duplicarlo.
 */
export async function guardarRsvp(
  slug: string,
  solicitudCruda: RsvpRequest,
): Promise<RsvpResponse> {
  const solicitud = RsvpRequest.parse(solicitudCruda);
  const supabase = getSupabase();

  const { data: evento, error: eventError } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .eq("slug", slug)
    .eq("state", "publicado")
    .maybeSingle();

  if (eventError) {
    throw new Error(`No se pudo consultar el evento: ${eventError.message}`);
  }

  if (!evento) {
    throw new ErrorDb("no_encontrado", "No encontramos este evento.", 404);
  }

  const { data: guestsData, error: guestsError } = await supabase
    .from("guests")
    .select("id, event_id, name, name_key, status, party_size, source, rsvp_token")
    .eq("event_id", evento.id);

  if (guestsError) {
    throw new Error(`No se pudieron leer los invitados: ${guestsError.message}`);
  }

  const invitadosActuales = (guestsData ?? []).map((g) => GuestRow.parse(g));
  const { existente, attendingDespues } = evaluarRsvp(
    evento,
    invitadosActuales,
    solicitud,
  );

  const nombreLimpio = solicitud.name.trim();
  const clave = toNameKey(nombreLimpio);
  const rsvpToken = existente?.rsvp_token ?? randomUUID();

  if (existente) {
    const { error: updateError } = await supabase
      .from("guests")
      .update({
        name: nombreLimpio,
        name_key: clave,
        status: solicitud.status,
        party_size: solicitud.party_size,
        source: "web",
        rsvp_token: rsvpToken,
      })
      .eq("id", existente.id);

    if (updateError) {
      throw new Error(
        `No se pudo actualizar tu confirmación: ${updateError.message}`,
      );
    }
  } else {
    const { error: insertError } = await supabase.from("guests").insert({
      event_id: evento.id,
      name: nombreLimpio,
      name_key: clave,
      status: solicitud.status,
      party_size: solicitud.party_size,
      source: "web",
      rsvp_token: rsvpToken,
    });

    if (insertError) {
      throw new Error(
        `No se pudo guardar tu confirmación: ${insertError.message}`,
      );
    }
  }

  return RsvpResponse.parse({
    rsvp_token: rsvpToken,
    attending: attendingDespues,
  });
}

import { randomBytes, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod";
import {
  AgentLog,
  Event,
  EventRow,
  GuestRow,
  PanelResponse,
  PublicEvent,
  ZONA_HORARIA,
  countGuests,
  toNameKey,
  type AgentName,
  type Extraction,
  type Guest,
  type GuestStatus,
} from "./schema";

const EVENT_COLUMNS =
  "id, slug, state, title, description, date, time, end_time, timezone, place_name, address, bring_items, capacity, rsvp_open, design";

const EVENT_ROW_COLUMNS = `${EVENT_COLUMNS}, admin_token`;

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

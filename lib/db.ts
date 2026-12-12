import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { esLaMisma } from "@/components/evento/reparto";
import type { z } from "zod";
import { hoyEnMexico } from "@/lib/fechas";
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
import {
  LIMITE_INICIOS_EVENTO,
  MAX_INVITADOS_EVENTO,
  logErrorServidor,
  sanitizarTexto,
} from "./seguridad";

/** Entre todos. Por persona hay otro tope, más bajo, en `lib/seguridad.ts`. */
const LIMITE_EVENTOS_HORA = 300;

export const MENSAJE_CUPO_LLENO =
  "Ya no caben tantas personas. Si ya habías dicho que sí, escribe tu nombre como sales en el grupo y las mismas personas.";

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

/** Quita espacios sobrantes y comillas envolventes de una variable de entorno. */
export function limpiarValorEnv(valor: string | undefined): string {
  if (!valor) return "";
  let limpio = valor.trim();
  while (
    limpio.length >= 2 &&
    ((limpio.startsWith('"') && limpio.endsWith('"')) ||
      (limpio.startsWith("'") && limpio.endsWith("'")))
  ) {
    limpio = limpio.slice(1, -1).trim();
  }
  return limpio;
}

/**
 * Normaliza `SUPABASE_URL`: quita espacios, comillas, barras al final
 * y un posible sufijo `/rest/v1` (porque el cliente de Supabase lo agrega solo).
 */
export function normalizarSupabaseUrl(valor: string | undefined): string {
  return limpiarValorEnv(valor)
    .replace(/\/+$/, "")
    .replace(/\/rest\/v1$/i, "")
    .replace(/\/+$/, "");
}

/**
 * Cliente de Supabase solo para servidor (usa la llave secreta / service_role).
 * Se inicializa bajo demanda para no fallar en build o pruebas sin variables.
 */
function getSupabase(): SupabaseClient {
  if (supabaseAdmin) return supabaseAdmin;

  const url = normalizarSupabaseUrl(process.env.SUPABASE_URL);
  const serviceKey = limpiarValorEnv(
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY,
  );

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

/** Limpia saltos de línea y caracteres Unicode `\p{Cf}`/control en nombres. */
export function limpiarNombre(nombre: string): string {
  return sanitizarTexto(nombre, 60);
}

/** Limpia saltos de línea y caracteres Unicode `\p{Cf}`/control en títulos. */
export function limpiarTitulo(titulo: string): string {
  return sanitizarTexto(titulo, 80);
}

/** Evalúa si el conteo de filas `inicio` (ya escrita la nueva fila) excede el tope. */
export function excedeTopeInicios(
  totalDespuesDeInsertar: number,
  limite = LIMITE_INICIOS_EVENTO,
): boolean {
  return totalDespuesDeInsertar > limite;
}

/** Genera una llave aleatoria de 16 bytes en hex (32 caracteres). Nunca se imprime. */
export function generarTokenSeguro(): string {
  return randomBytes(16).toString("hex");
}

/**
 * Limpia el título del evento y le agrega un sufijo aleatorio de 6 bytes en hex (12 caracteres),
 * siguiendo `specs/seguridad.md`.
 */
export function generarSlug(titulo: string | null): string {
  const base = (titulo ?? "evento")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-$/, "");

  const sufijo = randomBytes(6).toString("hex");
  return `${base || "evento"}-${sufijo}`;
}

function haceUnaHora(): string {
  return new Date(Date.now() - 60 * 60 * 1000).toISOString();
}

/** Tope de seguridad: máx. 300 eventos nuevos por hora (`specs/seguridad.md`). */
export async function verificarTopeEventosPorHora(
  limite = LIMITE_EVENTOS_HORA,
): Promise<void> {
  const supabase = getSupabase();

  const { count, error } = await supabase
    .from("events")
    .select("id", { count: "exact", head: true })
    .gte("created_at", haceUnaHora());

  if (error) {
    logErrorServidor("db:tope-eventos", error);
    return;
  }

  if ((count ?? 0) >= limite) {
    throw new ErrorDb(
      "demasiadas_solicitudes",
      "Se crearon demasiados eventos en la última hora. Intenta un poco más tarde.",
      429,
    );
  }
}

/**
 * Escribe la fila `inicio` en `agent_log` ANTES de contar y cuenta ANTES de llamar a la IA.
 * Si el evento supera los 40 inicios en la última hora, lanza `ErrorDb("demasiadas_solicitudes", ..., 429)`.
 */
export async function reservarInicioAgente(
  eventoId: string,
  agente: AgentName,
  detalle: string,
  limite = LIMITE_INICIOS_EVENTO,
): Promise<AgentLog> {
  const log = await registrarLog(eventoId, agente, "inicio", detalle);
  const supabase = getSupabase();

  const { count, error } = await supabase
    .from("agent_log")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventoId)
    .eq("action", "inicio")
    .gte("created_at", haceUnaHora());

  if (error) {
    logErrorServidor("db:tope-inicios", error);
    return log;
  }

  if (excedeTopeInicios(count ?? 0, limite)) {
    throw new ErrorDb(
      "demasiadas_solicitudes",
      "Este evento alcanzó el límite de solicitudes por ahora. Intenta más tarde.",
      429,
    );
  }

  return log;
}

/** Tope de seguridad de lectura rápida: máx. 40 filas `inicio` por evento en la última hora. */
export async function verificarTopeLogsEvento(
  eventoId: string,
  limite = LIMITE_INICIOS_EVENTO,
): Promise<void> {
  const supabase = getSupabase();

  const { count, error } = await supabase
    .from("agent_log")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventoId)
    .eq("action", "inicio")
    .gte("created_at", haceUnaHora());

  if (error) {
    logErrorServidor("db:tope-logs", error);
    return;
  }

  if ((count ?? 0) >= limite) {
    throw new ErrorDb(
      "demasiadas_solicitudes",
      "Este evento alcanzó el límite de solicitudes por ahora. Intenta más tarde.",
      429,
    );
  }
}

/**
 * Crea un borrador vacío en `events` antes de que arranquen los agentes,
 * para que `agent_log` tenga `event_id` y el frontend pueda hacer polling en vivo.
 */
export async function crearBorradorVacio(): Promise<BorradorCreado> {
  const supabase = getSupabase();
  const slug = generarSlug(null);
  const adminToken = generarTokenSeguro();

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
    throw new Error(
      `No se pudo crear el borrador del evento: ${error.message}`,
    );
  }

  const evento = EventRow.parse(data);

  // Escribe la fila antes de contar: si superó el tope de eventos por hora, elimina el borrador excedente y responde 429.
  const { count, error: countError } = await supabase
    .from("events")
    .select("id", { count: "exact", head: true })
    .gte("created_at", haceUnaHora());

  if (countError) {
    logErrorServidor("db:tope-eventos", countError);
  } else if ((count ?? 0) > LIMITE_EVENTOS_HORA) {
    await supabase.from("events").delete().eq("id", evento.id);
    throw new ErrorDb(
      "demasiadas_solicitudes",
      "Se crearon demasiados eventos en la última hora. Intenta un poco más tarde.",
      429,
    );
  }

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
  const adminToken = generarTokenSeguro();

  const tituloLimpio =
    eventoExtraido.title !== null
      ? limpiarTitulo(eventoExtraido.title) || null
      : null;

  const { data, error } = await supabase
    .from("events")
    .insert({
      slug,
      admin_token: adminToken,
      state: "borrador",
      title: tituloLimpio,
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
    logErrorServidor("guardarEvento:log", logError);
  }

  if (eventoExtraido.guests.length > 0) {
    try {
      await reemplazarInvitadosDelChat(evento.id, eventoExtraido.guests);
    } catch (guestError) {
      logErrorServidor("guardarEvento:guests", guestError);
    }
  }

  return evento;
}

/**
 * Reemplaza los invitados con `source = "chat"` de un borrador existente
 * en UN solo insert (deduplicando por `name_key`, máx. 200 invitados) y devuelve la lista actualizada.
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
    logErrorServidor("reemplazarInvitados:delete", deleteError);
  }

  const vistos = new Set<string>();
  const filas: Array<{
    event_id: string;
    name: string;
    name_key: string;
    status: GuestStatus;
    party_size: number;
    source: "chat";
    rsvp_token: null;
    created_at: string;
  }> = [];
  const ahora = Date.now();

  for (const invitado of invitados) {
    if (filas.length >= MAX_INVITADOS_EVENTO) break;
    const nombreLimpio = limpiarNombre(invitado.name);
    const clave = toNameKey(nombreLimpio);
    if (!nombreLimpio || !clave || vistos.has(clave)) continue;
    vistos.add(clave);

    filas.push({
      event_id: eventoId,
      name: nombreLimpio,
      name_key: clave,
      status: invitado.status,
      party_size: Math.min(20, Math.max(1, Math.round(invitado.party_size))),
      source: "chat",
      rsvp_token: null,
      // Un milisegundo entre cada quien, para que la lista salga siempre en el orden del chat.
      created_at: new Date(ahora + filas.length).toISOString(),
    });
  }

  if (filas.length > 0) {
    const { error: insertError } = await supabase.from("guests").insert(filas);
    if (insertError) {
      logErrorServidor("reemplazarInvitados:insert", insertError);
    }
  }

  const { data, error } = await supabase
    .from("guests")
    .select("id, event_id, name, name_key, status, party_size, source")
    .eq("event_id", eventoId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error(
      `No se pudieron leer los invitados guardados: ${error.message}`,
    );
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
    throw new Error(
      `No se pudieron contar los invitados: ${guestsError.message}`,
    );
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
    throw new Error(
      `No se pudo consultar el panel del evento: ${error.message}`,
    );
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
    guests: soloValidos(guestsRes.data, Guest),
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

  if (typeof cambiosValidados.title === "string") {
    const tituloLimpio = limpiarTitulo(cambiosValidados.title);
    if (!tituloLimpio) {
      throw new ErrorDb(
        "datos_invalidos",
        "Escribe un título válido para el evento.",
        400,
      );
    }
    cambiosValidados.title = tituloLimpio;
  }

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
 * Publica un borrador y le pone el enlace con el nombre del evento. Devuelve el `slug`.
 * Si ya estaba publicado no cambia nada: ese enlace ya se compartió.
 */
export async function publicarEvento(
  eventoId: string,
  titulo: string | null,
  design: Event["design"],
): Promise<string> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("events")
    .update({ design, state: "publicado", slug: generarSlug(titulo) })
    .eq("id", eventoId)
    .eq("state", "borrador")
    .select("slug")
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo publicar el evento: ${error.message}`);
  }
  if (data) return data.slug;

  const { data: actual, error: errorActual } = await supabase
    .from("events")
    .select("slug")
    .eq("id", eventoId)
    .single();

  if (errorActual) {
    throw new Error(`No se pudo leer el enlace: ${errorActual.message}`);
  }
  return actual.slug;
}

/** Una fila mala (de antes de una validación) no debe tumbar el panel ni las respuestas. */
function soloValidos<T>(filas: unknown[] | null, esquema: z.ZodType<T>): T[] {
  return (filas ?? []).flatMap((fila) => {
    const leida = esquema.safeParse(fila);
    if (!leida.success) logErrorServidor("db:fila-invalida", leida.error);
    return leida.success ? [leida.data] : [];
  });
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
  const nombreLimpio = limpiarNombre(nombre);
  if (!nombreLimpio || !toNameKey(nombreLimpio)) {
    throw new ErrorDb("datos_invalidos", "Escribe un nombre válido.", 400);
  }
  const partySize = Math.min(
    20,
    Math.max(1, Math.round(opciones.partySize ?? 1)),
  );
  const source = opciones.source ?? "chat";
  const rsvpToken =
    opciones.rsvpToken ?? (source === "web" ? generarTokenSeguro() : null);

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
  evento: Pick<Event, "rsvp_open" | "capacity"> & { date?: string | null },
  invitadosActuales: GuestRow[],
  solicitud: RsvpRequest,
  ahora: Date = new Date(),
): DecisionRsvp {
  // Un día después de la fiesta ya no se aparta lugar (el mismo día sí, por si sigue).
  if (evento.date) {
    const { year, month, day } = hoyEnMexico(ahora);
    const hoy = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (evento.date < hoy) {
      throw new ErrorDb("confirmaciones_cerradas", "Esta fiesta ya pasó.", 403);
    }
  }
  if (!evento.rsvp_open) {
    throw new ErrorDb(
      "confirmaciones_cerradas",
      "Ya se cerraron las respuestas para este evento.",
      403,
    );
  }

  const nombreLimpio = limpiarNombre(solicitud.name);
  if (!nombreLimpio) {
    throw new ErrorDb("datos_invalidos", "Escribe un nombre válido.", 400);
  }

  const clave = toNameKey(nombreLimpio);
  // «^» o «´» pasan como nombre pero su clave queda vacía, y esa fila rompería el panel.
  if (!clave) {
    throw new ErrorDb("datos_invalidos", "Escribe un nombre válido.", 400);
  }
  const porToken = solicitud.rsvp_token
    ? (invitadosActuales.find((g) => g.rsvp_token === solicitud.rsvp_token) ??
      null)
    : null;
  const delChat = invitadosActuales.filter((g) => g.source === "chat");
  // «Mariana» en el chat y «Mariana López» en la página son la misma, si no hay otra Mariana.
  const parecidos = delChat.filter((g) => esLaMisma(g.name, nombreLimpio));
  // El mismo nombre exacto es la misma persona aunque confirme desde otro celular o navegador.
  const porChat =
    porToken ??
    invitadosActuales.find((g) => g.name_key === clave) ??
    (parecidos.length === 1 ? parecidos[0] : null);

  if (!porChat && invitadosActuales.length >= MAX_INVITADOS_EVENTO) {
    throw new ErrorDb("cupo_lleno", MENSAJE_CUPO_LLENO, 403);
  }

  const otros = porChat
    ? invitadosActuales.filter((g) => g.id !== porChat.id)
    : invitadosActuales;

  const ocupadosOtros = countGuests(otros).attending;
  const nuevosLugares = solicitud.status === "si" ? solicitud.party_size : 0;
  const attendingDespues = ocupadosOtros + nuevosLugares;

  if (evento.capacity !== null && solicitud.status === "si") {
    const restantes = evento.capacity - ocupadosOtros;
    // Si el organizador bajó el cupo, quien ya había dicho que sí conserva sus lugares.
    const yaTenia = porChat?.status === "si" ? porChat.party_size : 0;
    if (solicitud.party_size > Math.max(restantes, yaTenia)) {
      throw new ErrorDb("cupo_lleno", MENSAJE_CUPO_LLENO, 403);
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
    .select(
      "id, event_id, name, name_key, status, party_size, source, rsvp_token",
    )
    .eq("event_id", evento.id);

  if (guestsError) {
    throw new Error(
      `No se pudieron leer los invitados: ${guestsError.message}`,
    );
  }

  const invitadosActuales = soloValidos(guestsData, GuestRow);
  const { existente, attendingDespues } = evaluarRsvp(
    evento,
    invitadosActuales,
    solicitud,
  );

  const nombreLimpio = limpiarNombre(solicitud.name);
  const clave = toNameKey(nombreLimpio);
  const rsvpToken = existente?.rsvp_token ?? generarTokenSeguro();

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

/**
 * Único archivo que habla con la API para contestar una invitación.
 *
 * HOY RESPONDE CON DATOS FALSOS. Cuando exista la ruta de Ricardo (tarea 6),
 * debe mandar `solicitud` a POST /api/events/{slug}/rsvp.
 */
import { invitadosFalsos } from "@/lib/datos-falsos";
import { countGuests, toNameKey, type ApiError, type RsvpRequest, type RsvpResponse } from "@/lib/schema";

type Codigo = ApiError["error"]["code"];

/** `message` viene de la API y se muestra tal cual. */
export class ErrorApi extends Error {
  readonly codigo: Codigo;

  constructor(codigo: Codigo, mensaje: string) {
    super(mensaje);
    this.codigo = codigo;
  }
}

export async function responder(
  evento: { slug: string; full: boolean },
  solicitud: RsvpRequest,
): Promise<RsvpResponse> {
  await new Promise((listo) => setTimeout(listo, 900));
  const clave = toNameKey(solicitud.name);
  const yaContaba = invitadosFalsos.find((g) => g.name_key === clave && g.status === "si");

  // Para ver estos casos mientras no hay API: usar "error", "lleno" o "cerrado" como nombre.
  if (clave === "error") {
    throw new ErrorApi("agente_fallo", "No pudimos guardar tu respuesta. Inténtalo otra vez.");
  }
  if (clave === "cerrado") {
    throw new ErrorApi("confirmaciones_cerradas", "Ya se cerraron las respuestas.");
  }
  if (clave === "lleno" && solicitud.status === "si" && solicitud.party_size > 2) {
    throw new ErrorApi("cupo_lleno", "Solo quedan 2 lugares.");
  }
  if (evento.full && solicitud.status === "si") {
    if (!yaContaba) {
      throw new ErrorApi(
        "cupo_lleno",
        "No encontramos tu nombre entre los que ya habían dicho que sí. Escríbelo como sales en el grupo.",
      );
    }
    if (solicitud.party_size > yaContaba.party_size) {
      throw new ErrorApi("cupo_lleno", `Apartaste lugar para ${yaContaba.party_size}. Ya no caben más.`);
    }
  }

  const { attending } = countGuests([
    ...invitadosFalsos.filter((g) => g.name_key !== clave),
    { status: solicitud.status, party_size: solicitud.party_size, source: "web" },
  ]);
  return { rsvp_token: "token-falso-solo-para-probar", attending: evento.full ? 20 : attending };
}

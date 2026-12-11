/** Respuestas de ejemplo para la invitación. La versión publicada no los usa. */
import { ErrorApi } from "@/components/api";
import { eventoFalso, invitadosFalsos } from "@/lib/datos-falsos";
import { countGuests, toNameKey, type RsvpRequest, type RsvpResponse } from "@/lib/schema";

export async function responder(
  evento: { slug: string; full: boolean; attending: number },
  solicitud: RsvpRequest,
): Promise<RsvpResponse> {
  await new Promise((listo) => setTimeout(listo, 900));
  const clave = toNameKey(solicitud.name);
  const yaContaba = invitadosFalsos.find((g) => g.name_key === clave && g.status === "si");

  // Para ver estos casos: usar "error", "lleno" o "cerrado" como nombre.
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

  const token = { rsvp_token: "token-falso-solo-para-probar" };
  if (evento.full) return { ...token, attending: 20 };
  // Solo la carne asada tiene lista de invitados; las demás invitaciones nada más suman.
  if (evento.slug !== eventoFalso.slug) {
    return { ...token, attending: evento.attending + (solicitud.status === "si" ? solicitud.party_size : 0) };
  }
  const { attending } = countGuests([
    ...invitadosFalsos.filter((g) => g.name_key !== clave),
    { status: solicitud.status, party_size: solicitud.party_size, source: "web" },
  ]);
  return { ...token, attending };
}

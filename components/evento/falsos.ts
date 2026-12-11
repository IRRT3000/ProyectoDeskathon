/** Respuestas de ejemplo para la invitación. La versión publicada no los usa. */
import { useMemo } from "react";
import { ErrorApi } from "@/components/api";
import { invitadosDe, leerEjemplo, useEjemplo } from "@/components/ejemplo";
import { eventoFalso } from "@/lib/datos-falsos";
import { countGuests, toNameKey, type PublicEvent, type RsvpRequest, type RsvpResponse } from "@/lib/schema";
import type { Guardado } from "./guardado";

/** La invitación del evento de ejemplo, con lo que se contestó al publicar y lo que cambió el panel. */
export function useAlDia(slug: string, inicial: PublicEvent): PublicEvent {
  const ejemplo = useEjemplo();
  return useMemo(() => {
    if (slug !== eventoFalso.slug || !ejemplo) return inicial;
    const { time, address, ...resto } = ejemplo.event;
    return {
      ...inicial,
      ...resto,
      time: time ?? inicial.time,
      address: address ?? inicial.address,
      attending: countGuests(invitadosDe(ejemplo)).attending,
    };
  }, [slug, inicial, ejemplo]);
}

type Evento = { slug: string; full: boolean; attending: number };

export async function responder(
  evento: Evento,
  solicitud: RsvpRequest,
): Promise<RsvpResponse> {
  await new Promise((listo) => setTimeout(listo, 900));
  const clave = toNameKey(solicitud.name);
  const yaContaba = invitadosDe(leerEjemplo()).find((g) => g.name_key === clave && g.status === "si");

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

  const mia = { ...solicitud, rsvp_token: "token-falso-solo-para-probar" };
  return { rsvp_token: mia.rsvp_token, attending: cuantosVan(evento, mia) };
}

/** Cuántos van con lo que contestó este celular. */
export function cuantosVan(evento: Evento, mia: Guardado | null): number {
  if (!mia || evento.full) return evento.attending;
  // Solo la carne asada tiene lista de invitados; las demás invitaciones nada más suman.
  if (evento.slug !== eventoFalso.slug) {
    return evento.attending + (mia.status === "si" ? mia.party_size : 0);
  }
  return countGuests([
    ...invitadosDe(leerEjemplo()).filter((g) => g.name_key !== toNameKey(mia.name)),
    { status: mia.status, party_size: mia.party_size, source: "web" },
  ]).attending;
}

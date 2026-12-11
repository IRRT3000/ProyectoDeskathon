/** Único archivo que habla con la API para contestar una invitación. */
import { CON_EJEMPLOS, ErrorApi, ErrorLegible, pedir } from "@/components/api";
import type { PublicEvent, RsvpRequest, RsvpResponse } from "@/lib/schema";
import { useConsulta } from "./al-dia";
import * as ejemplos from "./falsos";
import type { Guardado } from "./guardado";

export { ErrorApi, ErrorLegible };

export const responder: (
  evento: { slug: string; full: boolean; attending: number },
  solicitud: RsvpRequest,
) => Promise<RsvpResponse> = CON_EJEMPLOS
  ? ejemplos.responder
  : ({ slug }, solicitud) => pedir(`/api/events/${encodeURIComponent(slug)}/rsvp`, { json: solicitud });

/** La cuenta real ya incluye a quien contestó. La de ejemplo no cambia, así que se le suma. */
export const cuantosVan: (
  evento: { slug: string; full: boolean; attending: number },
  mia: Guardado | null,
) => number = CON_EJEMPLOS ? ejemplos.cuantosVan : ({ attending }) => attending;

/** El evento como está ahora. `pausa` mientras se contesta, para no mover nada. */
export const useAlDia: (slug: string, inicial: PublicEvent, pausa: boolean) => PublicEvent =
  CON_EJEMPLOS ? ejemplos.useAlDia : useConsulta;

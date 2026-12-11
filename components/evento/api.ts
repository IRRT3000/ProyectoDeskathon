/** Único archivo que habla con la API para contestar una invitación. */
import { CON_EJEMPLOS, ErrorApi, pedir } from "@/components/api";
import type { RsvpRequest, RsvpResponse } from "@/lib/schema";
import * as ejemplos from "./falsos";
import type { Guardado } from "./guardado";

export { ErrorApi };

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

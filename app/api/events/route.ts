import {
  manejarErrorRuta,
  respuestaError,
  respuestaJson,
  respuestaOptions,
} from "@/lib/api-utils";
import { crearBorradorVacio } from "@/lib/db";
import { CreateEventResponse } from "@/lib/schema";
import { extraerIpSolicitud, topeEventosPorIp } from "@/lib/seguridad";

export async function OPTIONS() {
  return respuestaOptions();
}

/**
 * POST /api/events
 * Crea un borrador vacío en Supabase para que `agent_log` tenga `event_id`
 * desde el primer segundo y devuelve `{ slug, admin_token }`.
 * Aplica tope de 40 eventos por hora por IP (escribe antes de contar).
 */
export async function POST(request?: Request) {
  try {
    const ip = request ? extraerIpSolicitud(request) : "desconocida";
    const { permitido } = topeEventosPorIp.registrarYVerificar(ip);
    if (!permitido) {
      return respuestaError(
        "demasiadas_solicitudes",
        "Se alcanzó el límite de eventos por hora. Intenta un poco más tarde.",
        429,
      );
    }

    const borrador = await crearBorradorVacio();
    const body = CreateEventResponse.parse({
      slug: borrador.slug,
      admin_token: borrador.admin_token,
    });

    return respuestaJson(body, 201);
  } catch (error) {
    return manejarErrorRuta(
      error,
      "No pudimos iniciar tu evento. Inténtalo otra vez.",
    );
  }
}

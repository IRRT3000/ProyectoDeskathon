import {
  manejarErrorRuta,
  respuestaError,
  respuestaJson,
  respuestaOptions,
} from "@/lib/api-utils";
import { ErrorDb, guardarRsvp } from "@/lib/db";
import { RsvpRequest, RsvpResponse } from "@/lib/schema";
import { extraerIpSolicitud, topeRsvpPorIp } from "@/lib/seguridad";

export async function OPTIONS() {
  return respuestaOptions();
}

/**
 * POST /api/events/[slug]/rsvp
 * Registra o actualiza la confirmación de un invitado usando `guardarRsvp()`
 * (deduplicación por `name_key`/`rsvp_token`, validación de `rsvp_open` y `capacity`).
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const { permitido } = topeRsvpPorIp.registrarYVerificar(
      `${extraerIpSolicitud(request)}:${slug}`,
    );
    if (!permitido) {
      return respuestaError(
        "demasiadas_solicitudes",
        "Llegaron demasiadas respuestas desde aquí. Inténtalo en un rato.",
        429,
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return respuestaError(
        "datos_invalidos",
        "No pudimos leer tu confirmación. Revisa tus datos e inténtalo otra vez.",
        400,
      );
    }

    const parsed = RsvpRequest.safeParse(rawBody);
    if (!parsed.success) {
      return respuestaError(
        "datos_invalidos",
        "Revisa tu nombre, respuesta y número de personas (1 a 20).",
        400,
      );
    }

    const resultado = await guardarRsvp(slug, parsed.data);

    return respuestaJson(RsvpResponse.parse(resultado), 200);
  } catch (error) {
    if (error instanceof ErrorDb) {
      if (
        error.code === "confirmaciones_cerradas" ||
        error.code === "cupo_lleno"
      ) {
        return respuestaError(error.code, error.message, 403);
      }
      return respuestaError(error.code, error.message, error.status);
    }

    return manejarErrorRuta(
      error,
      "No pudimos guardar tu respuesta. Inténtalo otra vez.",
    );
  }
}

import { NextResponse } from "next/server";
import { manejarErrorRuta, respuestaError } from "@/lib/api-utils";
import { ErrorDb, guardarRsvp } from "@/lib/db";
import { RsvpRequest, RsvpResponse } from "@/lib/schema";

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

    return NextResponse.json(RsvpResponse.parse(resultado), {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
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

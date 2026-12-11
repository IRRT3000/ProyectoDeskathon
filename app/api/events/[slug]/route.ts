import { NextResponse } from "next/server";
import { manejarErrorRuta, respuestaError } from "@/lib/api-utils";
import { obtenerEventoPorSlug } from "@/lib/db";
import { PublicEvent } from "@/lib/schema";

/**
 * GET /api/events/[slug]
 * Devuelve el evento publicado para `/e/{slug}` sin exponer `admin_token`
 * ni nombres de invitados.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const evento = await obtenerEventoPorSlug(slug);

    if (!evento) {
      return respuestaError(
        "no_encontrado",
        "No encontramos este evento.",
        404,
      );
    }

    return NextResponse.json(PublicEvent.parse(evento), {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return manejarErrorRuta(
      error,
      "No pudimos cargar el evento. Inténtalo otra vez.",
    );
  }
}

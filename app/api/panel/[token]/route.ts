import {
  manejarErrorRuta,
  respuestaError,
  respuestaJson,
  respuestaOptions,
} from "@/lib/api-utils";
import { obtenerEventoPorToken } from "@/lib/db";
import { PanelResponse } from "@/lib/schema";

export async function OPTIONS() {
  return respuestaOptions();
}

/**
 * GET /api/panel/[token]
 * Devuelve `{ event, guests, logs }` para el polling en vivo del organizador.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const panel = await obtenerEventoPorToken(token);

    if (!panel) {
      return respuestaError(
        "no_encontrado",
        "No encontramos este evento.",
        404,
      );
    }

    return respuestaJson(PanelResponse.parse(panel), 200);
  } catch (error) {
    return manejarErrorRuta(
      error,
      "No pudimos cargar el estado de tu evento. Inténtalo otra vez.",
    );
  }
}

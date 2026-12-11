import { atenderChatAnfitrion } from "@/lib/agentes/anfitrion";
import {
  manejarErrorRuta,
  respuestaError,
  respuestaJson,
  respuestaOptions,
} from "@/lib/api-utils";
import { obtenerEventoPorToken, verificarTopeLogsEvento } from "@/lib/db";
import { ChatRequest, ChatResponse } from "@/lib/schema";
import { sanitizarTexto } from "@/lib/seguridad";

export const maxDuration = 120;

export async function OPTIONS() {
  return respuestaOptions();
}

/**
 * POST /api/panel/[token]/chat
 * Recibe una instrucción en lenguaje natural del organizador, delega al Agente
 * Anfitrión (que decide en un mismo JSON si es cambio o resumen), registra en `agent_log`
 * y devuelve `{ reply, changes[], whatsapp_text }`.
 */
export async function POST(
  request: Request,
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

    await verificarTopeLogsEvento(panel.event.id);

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return respuestaError(
        "datos_invalidos",
        "Escribe un mensaje para el Anfitrión.",
        400,
      );
    }

    const parsed = ChatRequest.safeParse(rawBody);
    if (!parsed.success) {
      return respuestaError(
        "datos_invalidos",
        "Tu mensaje debe tener entre 1 y 500 caracteres.",
        400,
      );
    }

    const mensajeLimpio = sanitizarTexto(parsed.data.message, 500);
    if (!mensajeLimpio) {
      return respuestaError(
        "datos_invalidos",
        "Escribe un mensaje válido para el Anfitrión.",
        400,
      );
    }

    const respuesta = await atenderChatAnfitrion(mensajeLimpio, panel);

    return respuestaJson(ChatResponse.parse(respuesta), 200);
  } catch (error) {
    return manejarErrorRuta(
      error,
      "No pudimos procesar tu instrucción. Inténtalo otra vez.",
    );
  }
}

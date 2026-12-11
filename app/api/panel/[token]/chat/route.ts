import { NextResponse } from "next/server";
import { atenderChatAnfitrion } from "@/lib/agentes/anfitrion";
import { manejarErrorRuta, respuestaError } from "@/lib/api-utils";
import { obtenerEventoPorToken } from "@/lib/db";
import { ChatRequest, ChatResponse } from "@/lib/schema";

/**
 * POST /api/panel/[token]/chat
 * Recibe una instrucción en lenguaje natural del organizador, delega al Agente
 * Anfitrión (`editor.ts` / `asistente.ts`), registra en `agent_log` y devuelve
 * `{ reply, changes[], whatsapp_text }`.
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

    const respuesta = await atenderChatAnfitrion(parsed.data.message, panel);

    return NextResponse.json(ChatResponse.parse(respuesta), {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return manejarErrorRuta(
      error,
      "No pudimos procesar tu instrucción. Inténtalo otra vez.",
    );
  }
}

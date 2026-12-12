import { disenarYVerificar } from "@/lib/agentes/disenador";
import { verificarEvento } from "@/lib/agentes/verificador";
import {
  manejarErrorRuta,
  respuestaError,
  respuestaJson,
  respuestaOptions,
} from "@/lib/api-utils";
import {
  actualizarEvento,
  limpiarTitulo,
  obtenerEventoPorToken,
  publicarEvento,
  registrarLog,
  verificarTopeLogsEvento,
  type CambiosEvento,
} from "@/lib/db";
import { PublishRequest, PublishResponse } from "@/lib/schema";
import { logErrorServidor, sanitizarTexto } from "@/lib/seguridad";

export const maxDuration = 120;

export async function OPTIONS() {
  return respuestaOptions();
}

/**
 * POST /api/panel/[token]/publish
 * Aplica las respuestas del organizador. Si aún falta información, devuelve
 * `{ published: false, questions }`. Si ya está completo, corre Diseñador + Verificador
 * (con loop de regreso y diseño seguro de respaldo), publica el evento y devuelve `{ published: true, slug }`.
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
        "No pudimos leer tus respuestas. Inténtalo otra vez.",
        400,
      );
    }

    const parsed = PublishRequest.safeParse(rawBody);
    if (!parsed.success) {
      return respuestaError(
        "datos_invalidos",
        "Alguna de tus respuestas tiene un formato inválido. Revísalas e inténtalo otra vez.",
        400,
      );
    }

    const cambios: CambiosEvento = {};
    for (const answer of parsed.data.answers) {
      switch (answer.field) {
        case "title": {
          const tituloLimpio = limpiarTitulo(answer.value);
          if (!tituloLimpio) {
            return respuestaError(
              "datos_invalidos",
              "Escribe un título válido para el evento.",
              400,
            );
          }
          cambios.title = tituloLimpio;
          break;
        }
        case "date":
          cambios.date = answer.value;
          break;
        case "time":
          cambios.time = answer.value;
          break;
        case "address": {
          const direccionLimpia = sanitizarTexto(answer.value, 240);
          if (!direccionLimpia) {
            return respuestaError(
              "datos_invalidos",
              "Escribe una dirección válida para el evento.",
              400,
            );
          }
          cambios.address = direccionLimpia;
          break;
        }
      }
    }

    const eventoConRespuestas =
      Object.keys(cambios).length > 0
        ? await actualizarEvento(panel.event.id, cambios)
        : panel.event;

    // Si ya está publicado (doble toque o reintento), el enlace es el mismo y no se gasta IA.
    if (panel.event.state === "publicado" && panel.event.design) {
      return respuestaJson(
        PublishResponse.parse({ published: true, slug: panel.event.slug }),
        200,
      );
    }

    // `desdeExtractor: false`: acepta respuestas directas del usuario como "Mi casa" o "Casa".
    // Sin respuestas nuevas, el «Todo listo» ya salió al leer el plan: no se repite.
    const { questions } = await verificarEvento(eventoConRespuestas, {
      desdeExtractor: false,
      eventoId: panel.event.id,
      registrarSiListo: Object.keys(cambios).length > 0,
    });

    if (questions.length > 0) {
      const pendiente = PublishResponse.parse({
        published: false,
        questions,
      });
      return respuestaJson(pendiente, 200);
    }

    const design = await disenarYVerificar(
      eventoConRespuestas,
      panel.event.id,
    );

    const slug = await publicarEvento(
      panel.event.id,
      eventoConRespuestas.title,
      design,
    );

    // Solo escribimos "publicada" DESPUÉS de guardar `state: "publicado"` en Supabase.
    try {
      await registrarLog(
        panel.event.id,
        "verificador",
        "fin",
        "Todo coincide. Tu página está publicada",
      );
    } catch (logError) {
      logErrorServidor("publish:log-final", logError);
    }

    const publicado = PublishResponse.parse({
      published: true,
      slug,
    });

    return respuestaJson(publicado, 200);
  } catch (error) {
    return manejarErrorRuta(
      error,
      "No pudimos publicar tu evento. Inténtalo otra vez.",
    );
  }
}

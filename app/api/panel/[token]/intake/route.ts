import {
  extraerEvento,
  resumirExtraccion,
  tienePlanValido,
} from "@/lib/agentes/extractor";
import { verificarEvento } from "@/lib/agentes/verificador";
import {
  MENSAJE_AUDIO_INVALIDO,
  MENSAJE_AUDIO_MUY_GRANDE,
  MENSAJE_AUDIO_NO_ENTENDIDO,
  transcribirNotaDeVoz,
} from "@/lib/agentes/voz";
import {
  manejarErrorRuta,
  respuestaError,
  respuestaJson,
  respuestaOptions,
} from "@/lib/api-utils";
import {
  actualizarEvento,
  obtenerEventoPorToken,
  reemplazarInvitadosDelChat,
  registrarLog,
  verificarTopeLogsEvento,
} from "@/lib/db";
import { resolverFecha } from "@/lib/fechas";
import {
  INTAKE_FIELDS,
  IntakeResponse,
  MAX_UPLOAD_BYTES,
} from "@/lib/schema";
import {
  MAX_TEXTO_ENTRADA,
  detectarAudioValido,
  detectarImagenValida,
  logErrorServidor,
  textoDentroDeLimite,
} from "@/lib/seguridad";

export const maxDuration = 120;

export async function OPTIONS() {
  return respuestaOptions();
}

/**
 * POST /api/panel/[token]/intake
 * Recibe multipart/form-data (`text`, `image` y/o `audio`), transcribe el audio con Gemini
 * si viene una nota de voz, corre Extractor + Verificador, actualiza el borrador existente
 * en Supabase y devuelve `{ event, guests, questions }`.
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

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return respuestaError(
        "datos_invalidos",
        "Envía la información como formulario (texto o imagen).",
        400,
      );
    }

    const campoTexto = formData.get(INTAKE_FIELDS.text);
    const campoImagen = formData.get(INTAKE_FIELDS.image);
    const campoAudio = formData.get(INTAKE_FIELDS.audio);

    const texto = typeof campoTexto === "string" ? campoTexto.trim() : "";
    if (!textoDentroDeLimite(texto)) {
      return respuestaError(
        "datos_invalidos",
        "El texto es demasiado largo (máximo 20,000 caracteres).",
        400,
      );
    }

    let imagenBuffer: Buffer | undefined;
    let mediaType: string | undefined;

    if (campoImagen instanceof Blob && campoImagen.size > 0) {
      if (campoImagen.size > MAX_UPLOAD_BYTES) {
        return respuestaError(
          "archivo_muy_grande",
          "La imagen pesa demasiado. Intenta con una captura más ligera (máx. 4 MB).",
          413,
        );
      }
      imagenBuffer = Buffer.from(await campoImagen.arrayBuffer());
      const tipoDetectado = detectarImagenValida(imagenBuffer);
      if (!tipoDetectado) {
        return respuestaError(
          "datos_invalidos",
          "La imagen debe ser PNG, JPG o WebP.",
          400,
        );
      }
      mediaType = tipoDetectado;
    }

    let audioBuffer: Buffer | undefined;
    if (campoAudio instanceof Blob) {
      if (campoAudio.size === 0) {
        if (!texto && !imagenBuffer) {
          return respuestaError(
            "datos_invalidos",
            MENSAJE_AUDIO_NO_ENTENDIDO,
            400,
          );
        }
      } else {
        if (campoAudio.size > MAX_UPLOAD_BYTES) {
          return respuestaError(
            "archivo_muy_grande",
            MENSAJE_AUDIO_MUY_GRANDE,
            413,
          );
        }
        audioBuffer = Buffer.from(await campoAudio.arrayBuffer());
        if (!detectarAudioValido(audioBuffer)) {
          return respuestaError(
            "datos_invalidos",
            MENSAJE_AUDIO_INVALIDO,
            400,
          );
        }
      }
    }

    if (!texto && !imagenBuffer && !audioBuffer) {
      return respuestaError(
        "datos_invalidos",
        "Sube una captura del chat, graba una nota de voz o escribe los detalles del plan.",
        400,
      );
    }

    let textoFinal = texto;
    if (audioBuffer) {
      const textoDeVoz = await transcribirNotaDeVoz({
        audioBuffer,
        eventoId: panel.event.id,
      });
      textoFinal = [texto, textoDeVoz]
        .filter(Boolean)
        .join("\n")
        .slice(0, MAX_TEXTO_ENTRADA);
    }

    // `registrarFin: false` para escribir `fin` DESPUÉS de guardar invitados en Supabase.
    const extraccion = await extraerEvento({
      texto: textoFinal || undefined,
      imagenBuffer,
      mediaType,
      eventoId: panel.event.id,
      registrarFin: false,
    });

    if (!tienePlanValido(extraccion)) {
      try {
        await registrarLog(
          panel.event.id,
          "extractor",
          "error",
          "No encontré ningún plan en ese contenido",
        );
      } catch (logError) {
        logErrorServidor("intake:log-error", logError);
      }
      return respuestaError(
        "datos_invalidos",
        "No encontramos ningún plan en eso. Di qué van a hacer, cuándo y dónde.",
        400,
      );
    }

    const fechaResuelta = resolverFecha(extraccion.when);

    const eventoActualizado = await actualizarEvento(panel.event.id, {
      title: extraccion.title,
      description: extraccion.description,
      date: fechaResuelta.date,
      time: extraccion.when?.time ?? null,
      end_time: extraccion.when?.end_time ?? null,
      place_name: extraccion.place_name,
      address: extraccion.address,
      bring_items: extraccion.bring_items,
      capacity: extraccion.capacity,
    });

    // Inserta todos los invitados del chat en UN solo insert.
    const guests = await reemplazarInvitadosDelChat(
      panel.event.id,
      extraccion.guests,
    );

    // Escribimos `fin` del Extractor DESPUÉS de guardar los invitados en Supabase.
    try {
      await registrarLog(
        panel.event.id,
        "extractor",
        "fin",
        resumirExtraccion(extraccion),
      );
    } catch (logError) {
      logErrorServidor("intake:log-fin", logError);
    }

    const { questions, horaLimpiada } = await verificarEvento(
      eventoActualizado,
      {
        when: extraccion.when,
        desdeExtractor: true,
        fechaInfo: {
          yaPaso: fechaResuelta.yaPaso,
          noCuadra: fechaResuelta.noCuadra,
          esHoyDudoso: fechaResuelta.esHoyDudoso,
        },
        eventoId: panel.event.id,
      },
    );

    const eventoFinal = horaLimpiada
      ? { ...eventoActualizado, time: null }
      : eventoActualizado;

    const respuesta = IntakeResponse.parse({
      event: eventoFinal,
      guests,
      questions,
    });

    return respuestaJson(respuesta, 200);
  } catch (error) {
    return manejarErrorRuta(
      error,
      "No pudimos leer tu plan. Inténtalo otra vez.",
    );
  }
}

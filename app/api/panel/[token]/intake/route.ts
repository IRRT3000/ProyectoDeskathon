import { NextResponse } from "next/server";
import { extraerEvento } from "@/lib/agentes/extractor";
import { verificarEvento } from "@/lib/agentes/verificador";
import { manejarErrorRuta, respuestaError } from "@/lib/api-utils";
import {
  actualizarEvento,
  obtenerEventoPorToken,
  reemplazarInvitadosDelChat,
} from "@/lib/db";
import { resolverFecha } from "@/lib/fechas";
import {
  INTAKE_FIELDS,
  IntakeResponse,
  MAX_UPLOAD_BYTES,
} from "@/lib/schema";

/**
 * POST /api/panel/[token]/intake
 * Recibe multipart/form-data (`text` y/o `image`), corre Extractor + Verificador,
 * actualiza el borrador existente en Supabase y devuelve `{ event, guests, questions }`.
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

    const texto = typeof campoTexto === "string" ? campoTexto.trim() : "";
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
      mediaType = campoImagen.type || undefined;
    }

    if (!texto && !imagenBuffer) {
      return respuestaError(
        "datos_invalidos",
        "Sube una captura del chat o escribe los detalles del plan.",
        400,
      );
    }

    const extraccion = await extraerEvento({
      texto: texto || undefined,
      imagenBuffer,
      mediaType,
      eventoId: panel.event.id,
    });

    const { date: fechaResuelta } = resolverFecha(extraccion.when);

    const eventoActualizado = await actualizarEvento(panel.event.id, {
      title: extraccion.title,
      description: extraccion.description,
      date: fechaResuelta,
      time: extraccion.when?.time ?? null,
      end_time: extraccion.when?.end_time ?? null,
      place_name: extraccion.place_name,
      address: extraccion.address,
      bring_items: extraccion.bring_items,
      capacity: extraccion.capacity,
    });

    const guests = await reemplazarInvitadosDelChat(
      panel.event.id,
      extraccion.guests,
    );

    const questions = await verificarEvento(eventoActualizado, {
      when: extraccion.when,
      eventoId: panel.event.id,
    });

    const respuesta = IntakeResponse.parse({
      event: eventoActualizado,
      guests,
      questions,
    });

    return NextResponse.json(respuesta, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return manejarErrorRuta(
      error,
      "No pudimos leer tu plan. Inténtalo otra vez.",
    );
  }
}

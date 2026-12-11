import { generateObject } from "ai";
import { registrarLog } from "../db";
import { ejecutarConModelo } from "../modelos";
import { Design, type AgentLog, type Event } from "../schema";
import { revisarDiseno } from "./verificador";

export interface OpcionesDisenador {
  eventoId?: string;
  /** Motivo enviado por el Verificador cuando regresa el diseño. */
  correccion?: string;
}

const INSTRUCCIONES_DISENADOR = `Eres el Agente Diseñador de EVENTO.AI.
Tu trabajo es elegir la identidad visual y textos cortos de la página de un evento en formato JSON (NUNCA escribas HTML ni CSS).

Reglas estrictas:
1. Idioma: español de México natural, cercano y sin tecnicismos.
2. template: elige una de las 3 plantillas:
   - "fiesta": reuniones alegres, carnes asadas, cumpleaños, posadas, celebraciones.
   - "elegante": cenas formales, bodas, aniversarios, graduaciones.
   - "casual": tardes tranquilas, cafés, juegos, juntas relajadas.
3. primary y accent: colores hexadecimales "#RRGGBB" distintos entre sí y con buen contraste para que el texto se lea perfecto en celular.
4. emoji: 1 emoji (máx. 8 caracteres) que represente bien el evento.
5. headline (máx. 80 caracteres): frase corta y con gancho para el encabezado.
6. tagline (máx. 160 caracteres): una frase breve que invite a asistir.
7. NUNCA inventes datos que no estén en el evento y NUNCA contradigas la hora real (por ejemplo, si el evento es a las 17:00 no digas "esta noche").
8. Si recibes una observación del Verificador, corrige exactamente lo que señaló.`;

async function registrarLogSeguro(
  eventoId: string | undefined,
  accion: AgentLog["action"],
  detalle: string,
): Promise<void> {
  if (!eventoId) return;
  try {
    await registrarLog(eventoId, "disenador", accion, detalle);
  } catch (logError) {
    console.warn(
      `[disenador] No se pudo registrar log (${accion}) para evento ${eventoId}:`,
      logError,
    );
  }
}

/**
 * Agente Diseñador: recibe un evento y devuelve únicamente el JSON `Design`
 * (nunca HTML). Escribe `inicio` y `fin` en `agent_log`.
 */
export async function disenarEvento(
  evento: Event,
  opciones: OpcionesDisenador = {},
): Promise<Design> {
  const eventoId = opciones.eventoId ?? evento.id;
  const esCorreccion = Boolean(opciones.correccion);

  await registrarLogSeguro(
    eventoId,
    "inicio",
    esCorreccion
      ? "Corrigiendo el diseño con las observaciones del Verificador"
      : "Eligiendo estilo, colores y textos",
  );

  try {
    const partesPrompt = [
      "Datos del evento:",
      JSON.stringify(
        {
          title: evento.title,
          description: evento.description,
          date: evento.date,
          time: evento.time,
          end_time: evento.end_time,
          place_name: evento.place_name,
          address: evento.address,
          bring_items: evento.bring_items,
        },
        null,
        2,
      ),
    ];

    if (opciones.correccion) {
      partesPrompt.push(
        `Observación del Verificador que DEBES corregir:\n${opciones.correccion}`,
      );
    }

    const { object } = await ejecutarConModelo("disenador", (model) =>
      generateObject({
        model,
        schema: Design,
        schemaName: "Design",
        schemaDescription:
          "Plantilla, colores hexadecimales, emoji y textos cortos del evento.",
        system: INSTRUCCIONES_DISENADOR,
        prompt: partesPrompt.join("\n\n"),
        temperature: 0.4,
      }),
    );

    const diseno = Design.parse(object);

    await registrarLogSeguro(
      eventoId,
      "fin",
      esCorreccion
        ? "Corregí el diseño"
        : `Estilo ${diseno.template} con colores ${diseno.primary} y ${diseno.accent}`,
    );

    return diseno;
  } catch (error) {
    await registrarLogSeguro(
      eventoId,
      "error",
      "No pude armar el diseño del evento",
    );
    throw error;
  }
}

/**
 * Coordina Diseñador -> Verificador con máximo 1 regreso si el Verificador
 * detecta un error en los textos o colores.
 */
export async function disenarYVerificar(
  evento: Event,
  eventoId: string = evento.id,
): Promise<Design> {
  let diseno = await disenarEvento(evento, { eventoId });
  const revision = await revisarDiseno(evento, diseno, eventoId);

  if (!revision.aprobado) {
    diseno = await disenarEvento(evento, {
      eventoId,
      correccion:
        revision.motivo ??
        "Ajusta los colores y textos para que coincidan con los datos del evento.",
    });

    try {
      await registrarLog(
        eventoId,
        "verificador",
        "fin",
        "Todo coincide. Tu página está publicada",
      );
    } catch (logError) {
      console.warn(
        `[disenarYVerificar] No se pudo registrar log final para evento ${eventoId}:`,
        logError,
      );
    }
  }

  return diseno;
}

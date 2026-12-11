/** Agentes de ejemplo, para trabajar en las pantallas. La versión publicada no los usa. */
import { ErrorLegible } from "@/components/api";
import { publicarEjemplo, TOKEN } from "@/components/ejemplo";
import { bitacoraFalsa, eventoFalso, intakeFalso } from "@/lib/datos-falsos";
import type { Answer, PublishResponse } from "@/lib/schema";
import type { Borrador, Opciones, Plan } from "./api";
import { esperar } from "./seguir";

export async function leerPlan(
  plan: Plan,
  { signal, alAvanzar }: Opciones,
): Promise<Borrador> {
  // Con una nota de voz, el Extractor primero escucha (así lo dice la ruta de Ricardo).
  const hastaLaPregunta = bitacoraFalsa
    .slice(0, 4)
    .map((l, i) =>
      i === 0 && plan.tipo === "audio" ? { ...l, detail: "Escuchando tu nota de voz…" } : l,
    );
  for (const [i, log] of hastaLaPregunta.entries()) {
    const yaSeSabeQuienVa = hastaLaPregunta
      .slice(0, i + 1)
      .some((l) => l.agent === "extractor" && l.action === "fin");
    alAvanzar({
      bitacora: hastaLaPregunta.slice(0, i + 1),
      invitados: yaSeSabeQuienVa ? intakeFalso.guests : [],
    });
    await esperar(log.action === "inicio" ? 1800 : 1200, signal);
    // Para ver la pantalla de error: escribir "error".
    if (plan.tipo === "texto" && plan.texto.trim().toLowerCase() === "error") {
      throw new ErrorLegible(
        "No encontramos ningún plan en ese texto. Di qué van a hacer, cuándo y dónde.",
      );
    }
  }
  return { ...intakeFalso, adminToken: TOKEN, bitacora: hastaLaPregunta };
}

export async function publicar(
  _adminToken: string,
  respuestas: Answer[],
  { signal, alAvanzar }: Opciones,
): Promise<PublishResponse> {
  const questions = intakeFalso.questions.filter(
    (q) => !respuestas.some((r) => r.field === q.field),
  );
  if (questions.length) return { published: false, questions };
  // Para ver estos casos: contestar "falta" o "error" como lugar.
  if (respuestas.some((r) => r.value.trim().toLowerCase() === "falta")) {
    return { published: false, questions: intakeFalso.questions.filter((q) => q.field === "address") };
  }
  if (respuestas.some((r) => r.value.trim().toLowerCase() === "error")) {
    await esperar(800, signal);
    throw new ErrorLegible("No pudimos publicar tu evento. Inténtalo otra vez.");
  }
  for (let i = 4; i < bitacoraFalsa.length; i++) {
    alAvanzar({ bitacora: bitacoraFalsa.slice(4, i + 1), invitados: intakeFalso.guests });
    await esperar(bitacoraFalsa[i].action === "regreso" ? 2800 : 1400, signal);
  }
  publicarEjemplo(respuestas);
  return { published: true, slug: eventoFalso.slug };
}

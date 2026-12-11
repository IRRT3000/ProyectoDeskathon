import { useMemo } from "react";
import { z } from "zod";
import { leer, recordar, useRecuerdo } from "@/components/memoria";
import { RsvpRequest } from "@/lib/schema";

/** Lo que este celular recuerda: la respuesta y el permiso para cambiarla. */
const Guardado = RsvpRequest.extend({
  rsvp_token: z.string(),
  /** Cuántos iban, aunque ahora diga que no puede: si cambia de opinión, no pierde a sus acompañantes. */
  cuantos: RsvpRequest.shape.party_size.optional(),
});
export type Guardado = z.infer<typeof Guardado>;

const llave = (slug: string) => `evento-ai:respuesta:${slug}`;

export const guardar = (slug: string, respuesta: Guardado) =>
  recordar(llave(slug), JSON.stringify(respuesta));

export function interpretar(texto: string | null): Guardado | null {
  if (!texto) return null;
  try {
    return Guardado.safeParse(JSON.parse(texto)).data ?? null;
  } catch {
    return null;
  }
}

export const leerGuardado = (slug: string) => interpretar(leer(llave(slug)));

export function useGuardado(slug: string): Guardado | null {
  const texto = useRecuerdo(llave(slug));
  return useMemo(() => interpretar(texto), [texto]);
}

/** Al volver a abrir el formulario: qué había contestado antes. */
export function yaTenias({ status, party_size }: Pick<Guardado, "status" | "party_size">): string {
  const antes =
    status === "si"
      ? party_size > 1
        ? `Ya tienes lugar para ${party_size}.`
        : "Ya tienes tu lugar."
      : status === "talvez"
        ? "Dijiste que tal vez."
        : "Dijiste que no puedes.";
  return `${antes} Cambia lo que quieras.`;
}

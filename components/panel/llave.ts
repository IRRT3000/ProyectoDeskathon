import { useMemo } from "react";
import { z } from "zod";
import { leer, olvidar, recordar, useRecuerdo } from "@/components/memoria";

/**
 * La llave del panel: quien la tenga puede cambiar el evento. Se queda en el celular de quien
 * organiza para enseñarle "Ir a mi panel" en la página de su evento y en el inicio.
 */
const llave = (slug: string) => `evento-ai:panel:${slug}`;
/** El último evento que publicó este celular. Sin la llave, que solo se guarda una vez. */
const ULTIMO = "evento-ai:ultimo";
const Ultimo = z.object({ slug: z.string().min(1), titulo: z.string().min(1) });

export const guardarLlave = (slug: string, adminToken: string) => recordar(llave(slug), adminToken);

export const useLlave = (slug: string) => useRecuerdo(llave(slug));

export const recordarUltimo = (slug: string, titulo: string) =>
  recordar(ULTIMO, JSON.stringify({ slug, titulo }));

export function interpretarUltimo(texto: string | null) {
  try {
    return Ultimo.safeParse(JSON.parse(texto ?? "")).data ?? null;
  } catch {
    return null;
  }
}

/** El evento que se publicó hace un momento. Solo en memoria: al recargar ya no es novedad. */
let recien: string | null = null;
export const marcarRecien = (slug: string) => void (recien = slug);
/** Ya pasó por su panel: la noticia de que se publicó dejó de ser noticia. */
export const yaNoEsRecien = () => void (recien = null);
export const esRecien = (slug: string) => recien === slug;

export const leerUltimo = () => interpretarUltimo(leer(ULTIMO));

/** El panel de su último evento, para volver a él desde el inicio. */
export function useUltimoPanel(): { titulo: string; token: string } | null {
  const texto = useRecuerdo(ULTIMO);
  const ultimo = useMemo(() => interpretarUltimo(texto), [texto]);
  const token = useRecuerdo(llave(ultimo?.slug ?? ""));
  return ultimo && token ? { titulo: ultimo.titulo, token } : null;
}

/** La llave ya no abre nada: se quita para no ofrecer un enlace roto. */
export function olvidarPanel(token: string) {
  const ultimo = leerUltimo();
  if (ultimo && leer(llave(ultimo.slug)) === token) {
    olvidar(llave(ultimo.slug));
    olvidar(ULTIMO);
  }
}

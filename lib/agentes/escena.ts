import type { Escena, Event } from "../schema";

/**
 * Qué escena 3D le toca a un evento según sus palabras. Sin IA ni servidor:
 * la usan el Verificador, el Diseñador y la vista previa del celular.
 */

function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

export const NOMBRE_ESCENA: Record<Escena, string> = {
  asada: "carne asada",
  cumple: "cumpleaños",
  posada: "posada",
  peda: "reunión con cheves",
  partido: "la reta",
  gala: "gala",
};

export const OTRO_DEPORTE_O_JUEGO =
  /\b(basquet|basquetbol|basketball|fifa|domino|padel|tenis|voleibol|beisbol)\b/;

function esPartidoPorTv(texto: string): boolean {
  if (!texto || OTRO_DEPORTE_O_JUEGO.test(texto)) return false;
  return (
    /\bver\s+(?:la\s+final|el\s+clasico|el\s+partido|el\s+futbol|el\s+juego)\b/.test(
      texto,
    ) ||
    /\b(?:la\s+final|el\s+clasico|partido\s+de\s+mexico)\b.*\b(?:tele|tv|television)\b/.test(
      texto,
    ) ||
    /\b(?:tele|tv|television)\b.*\b(?:la\s+final|el\s+clasico|partido)\b/.test(
      texto,
    )
  );
}

function escenaSegunTexto(original: string | null): Escena | undefined {
  const texto = normalizarTexto(original ?? "");
  if (!texto) return undefined;
  if (
    /\b(bodas?|nos casamos|se casan|gala|cena formal|graduacion(?: elegante)?|etiqueta)\b/.test(
      texto,
    )
  ) {
    return "gala";
  }
  if (/\b(cumpleanos|cumple|bday|birthday|pastel)\b/.test(texto)) {
    return "cumple";
  }
  if (
    /\b(posadas?|fiesta navidena|navidad|naviden[ao]s?|nochebuena)\b/.test(texto)
  ) {
    return "posada";
  }
  if (
    !OTRO_DEPORTE_O_JUEGO.test(texto) &&
    /\b(retas?|cascaritas?|canchas?|fut\s*7|fut\s*5|futbolito|fut(?:bol)?\s+rapido|torneo(?:\s+de\s+fut(?:bol)?)?|jugar\s+fut(?:bol)?|partido\s+en\s+(?:la\s+)?cancha)\b/.test(
      texto,
    )
  ) {
    return "partido";
  }
  if (/\b(carne asada|carnita asada|parrillada|asado)\b/.test(texto)) {
    return "asada";
  }
  if (
    /\b(peda|pedita|cheves?|pisto|pistear|caguamas?|precopeo|cervezas?)\b/.test(
      texto,
    )
  ) {
    return "peda";
  }
  return undefined;
}

/** Detecta la escena 3D esperada según el contexto del evento (el título manda). */
export function detectarEscenaEvento(
  evento: Pick<Event, "title" | "description"> & { bring_items?: string[] },
): Escena | undefined {
  const porTitulo = escenaSegunTexto(evento.title);
  if (porTitulo) return porTitulo;
  const contexto = [evento.description, ...(evento.bring_items ?? [])]
    .filter(Boolean)
    .join(" ");
  const porContexto = escenaSegunTexto(contexto);
  if (porContexto) return porContexto;

  const todo = normalizarTexto(
    [evento.title, evento.description, ...(evento.bring_items ?? [])]
      .filter(Boolean)
      .join(" "),
  );
  if (esPartidoPorTv(todo)) return "asada";
  return undefined;
}

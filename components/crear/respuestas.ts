import { Answer, type Question, type QuestionField } from "@/lib/schema";

/** `opcion`: la sugerencia elegida u "otra". `escrito`: lo que puso en el campo. */
export type Valor = { opcion: string | null; escrito: string };
export type Contestado = Partial<Record<QuestionField, Valor>>;

export const OTRA = "otra";
export const SIN_CONTESTAR: Valor = { opcion: null, escrito: "" };

const FALTA: Record<QuestionField, string> = {
  title: "el nombre del evento",
  date: "la fecha",
  time: "la hora",
  address: "el lugar",
};

function respuesta(pregunta: Question, valor: Valor = SIN_CONTESTAR) {
  const escribe = !pregunta.suggestions.length || valor.opcion === OTRA;
  // Una opción elegida antes ya no cuenta si la pregunta volvió con otras sugerencias.
  const value = escribe
    ? valor.escrito
    : opcionesDe(pregunta).find((s) => s.value === valor.opcion)?.value;
  return Answer.safeParse({ field: pregunta.field, value });
}

const deMadrugada = (hora: string) => hora < "06:00";

/** Nadie hace una carne asada a las 5 de la mañana: esa hora solo sale si es la única. */
export function opcionesDe({ field, suggestions }: Question) {
  if (field !== "time") return suggestions;
  const deDia = suggestions.filter((s) => !deMadrugada(s.value));
  return deDia.length ? deDia : suggestions;
}

/** Separa lo que ya se puede enviar de lo que falta contestar. */
export function revisar(preguntas: Question[], contestado: Contestado) {
  const respuestas: Answer[] = [];
  const faltan: QuestionField[] = [];
  for (const pregunta of preguntas) {
    const r = respuesta(pregunta, contestado[pregunta.field]);
    if (r.success) respuestas.push(r.data);
    else faltan.push(pregunta.field);
  }
  return { respuestas, faltan };
}

/** Las preguntas de antes, con las nuevas en su lugar o al final. */
export function juntar(antes: Question[], nuevas: Question[]): Question[] {
  const por = new Map(antes.map((q) => [q.field, q]));
  for (const q of nuevas) por.set(q.field, q);
  return [...por.values()];
}

/** ["time", "address"] → "Falta contestar la hora y el lugar." */
export function avisoDeFalta(faltan: QuestionField[]): string {
  const lista = new Intl.ListFormat("es-MX", { type: "conjunction" });
  return `Falta contestar ${lista.format(faltan.map((f) => FALTA[f]))}.`;
}

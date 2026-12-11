/** El evento, listo para el calendario de cada quien. */
import type { PublicEvent } from "@/lib/schema";

type Evento = Pick<
  PublicEvent,
  "title" | "date" | "time" | "end_time" | "timezone" | "address" | "bring_items"
>;

const soloNumeros = (s: string) => s.replace(/[-:]/g, "");

/** "2026-12-19" → "2026-12-20" */
function diaSiguiente(date: string): string {
  const dia = new Date(`${date}T00:00:00Z`);
  dia.setUTCDate(dia.getUTCDate() + 1);
  return dia.toISOString().slice(0, 10);
}

/** Empieza y termina, en la hora del lugar. Sin hora de fin no se inventa una: son iguales. */
function horario({ date, time, end_time }: Evento) {
  const fin = end_time ?? time;
  return { desde: { date, time }, hasta: { date: fin < time ? diaSiguiente(date) : date, time: fin } };
}

/** La hora del lugar, en UTC: "20261219T230000Z". */
function enUtc({ date, time }: { date: string; time: string }, timeZone: string): string {
  const comoSiFueraUtc = Date.parse(`${date}T${time}:00Z`);
  /** Cuántos milisegundos va adelantado el lugar respecto a UTC en ese instante. */
  const desfase = (instante: number) => {
    const partes = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    }).formatToParts(instante);
    const n = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value);
    return Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute")) - instante;
  };
  // Dos vueltas: la segunda corrige si hay cambio de horario ese día.
  const casi = comoSiFueraUtc - desfase(comoSiFueraUtc);
  const instante = comoSiFueraUtc - desfase(casi);
  return `${soloNumeros(new Date(instante).toISOString().slice(0, 19))}Z`;
}

const notas = ({ bring_items }: Evento, enlace: string) =>
  [bring_items.length > 0 && `Qué llevar: ${bring_items.join(", ")}`, enlace]
    .filter(Boolean)
    .join("\n");

/** Abre Google Calendar con todo lleno; la persona solo guarda. */
export function enlaceCalendario(evento: Evento, enlace: string): string {
  const { desde, hasta } = horario(evento);
  const cuando = [desde, hasta].map(({ date, time }) => `${soloNumeros(date)}T${soloNumeros(time)}00`);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE",
    text: evento.title,
    dates: cuando.join("/"),
    ctz: evento.timezone,
    location: evento.address,
    details: notas(evento, enlace),
  })}`;
}

const escapar = (s: string) =>
  s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r\n|\r|\n/g, "\\n");

/** El formato pide renglones de 75 bytes como máximo. Lo que sobra sigue abajo, con un espacio. */
function doblar(renglon: string): string {
  const partes: string[] = [];
  let parte = "";
  let bytes = 0;
  for (const letra of renglon) {
    const mide = new TextEncoder().encode(letra).length;
    if (bytes + mide > 74) {
      partes.push(parte);
      parte = "";
      bytes = 0;
    }
    parte += letra;
    bytes += mide;
  }
  return [...partes, parte].join("\r\n ");
}

/** Archivo .ics: lo abren el calendario del iPhone y los de computadora. */
export function archivoCalendario(evento: Evento, enlace: string, ahora = new Date()): string {
  const { desde, hasta } = horario(evento);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EVENTO.AI//ES",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    // Siempre el mismo: si cambia la hora y lo guarda otra vez, no se duplica.
    `UID:${escapar(enlace)}`,
    `DTSTAMP:${soloNumeros(ahora.toISOString().slice(0, 19))}Z`,
    `DTSTART:${enUtc(desde, evento.timezone)}`,
    evento.end_time && `DTEND:${enUtc(hasta, evento.timezone)}`,
    `SUMMARY:${escapar(evento.title)}`,
    `LOCATION:${escapar(evento.address)}`,
    `DESCRIPTION:${escapar(notas(evento, enlace))}`,
    `URL:${enlace}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .filter((r) => typeof r === "string")
    .map(doblar)
    .join("\r\n");
}

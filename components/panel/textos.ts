import { fechaLarga, horaCorta, lugar } from "@/components/evento/formato";
import { countGuests, type Event, type Guest } from "@/lib/schema";

/** Lo que dice el panel. Aquí se decide quién ya es seguro y a quién hay que recordarle. */

export const confirmo = (g: Guest) => g.status === "si" && g.source === "web";
export const falta = (g: Guest) => g.status === "si" && g.source === "chat";
export const duda = (g: Guest) => g.status === "talvez";

const lista = new Intl.ListFormat("es-MX", { type: "conjunction" });
export const enLista = (nombres: string[]) => lista.format(nombres);

/** "Mariana con 1 más" */
export const conSuGente = ({ name, party_size }: Pick<Guest, "name" | "party_size">) =>
  party_size > 1 ? `${name} con ${party_size - 1} más` : name;

const personas = (invitados: Guest[]) => invitados.reduce((n, g) => n + g.party_size, 0);

export function titular(invitados: Guest[]): string {
  const { attending } = countGuests(invitados);
  if (!invitados.length) return "Todavía no contesta nadie";
  if (!attending) return "Todavía no va nadie";
  return attending === 1 ? "Va 1 persona" : `Van ${attending} personas`;
}

/** Va bajo el titular. Cuenta personas, igual que el número grande. */
export function comoVan(invitados: Guest[]): string | null {
  const ya = personas(invitados.filter(confirmo));
  const faltan = personas(invitados.filter(falta));
  if (!ya && !faltan) return null;
  if (!ya) return "Nadie ha confirmado todavía";
  if (!faltan) return ya === 1 ? "Ya confirmó" : `Ya confirmaron los ${ya}`;
  return `${ya} ya ${ya === 1 ? "confirmó" : "confirmaron"} y ${faltan} sin confirmar`;
}

/** "Sofi dijo que tal vez. Luis no puede ir." */
export function losDemas(invitados: Guest[]): string | null {
  const dudan = invitados.filter(duda).map((g) => g.name);
  const no = invitados.filter((g) => g.status === "no").map((g) => g.name);
  const frases = [
    dudan.length && `${enLista(dudan)} ${dudan.length > 1 ? "dijeron" : "dijo"} que tal vez.`,
    no.length && `${enLista(no)} no ${no.length > 1 ? "pueden" : "puede"} ir.`,
  ].filter(Boolean);
  return frases.join(" ") || null;
}

type Datos = Pick<Event, "title" | "date" | "time" | "place_name" | "address">;

const cuando = ({ date, time }: Datos) =>
  [date && fechaLarga(date), time && horaCorta(time)].filter(Boolean).join(", ");

/** Los renglones del recordatorio, sin el enlace. Vacío = no hay a quién recordarle. */
export function recordatorio(evento: Datos, invitados: Guest[]): { a?: string; texto: string }[] {
  const faltan = invitados.filter(falta).map((g) => g.name);
  const dudan = invitados.filter(duda).map((g) => g.name);
  if (!faltan.length && !dudan.length) return [];
  return [
    ...(faltan.length
      ? [{ a: enLista(faltan), texto: faltan.length > 1 ? "¿confirman que van?" : "¿confirmas que vas?" }]
      : []),
    ...(dudan.length
      ? [{ a: enLista(dudan), texto: dudan.length > 1 ? "¿ya saben si van?" : "¿ya sabes si vas?" }]
      : []),
    { texto: [evento.title, cuando(evento)].filter(Boolean).join(", ") },
  ];
}

export function invitacion(evento: Datos): string {
  const donde = evento.address && lugar(evento.place_name, evento.address).nombre;
  return [evento.title, [cuando(evento), donde].filter(Boolean).join(", ")]
    .filter(Boolean)
    .join("\n");
}

/** La dirección pública. Nunca sale de la dirección de la pantalla: ahí va la llave del panel. */
export const enlacePublico = (origen: string, slug: string) => `${origen}/e/${slug}`;

export const porWhatsApp = (texto: string, enlace: string) =>
  `https://wa.me/?text=${encodeURIComponent(`${texto}\n${enlace}`)}`;

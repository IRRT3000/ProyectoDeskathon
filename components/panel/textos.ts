import { fechaLarga, horaCorta, lugar, plano } from "@/components/evento/formato";
import { construirEnlaceEvento, reemplazarLocalhostEnTexto } from "@/lib/url";
import { corto } from "@/components/mesa/acomodo";
import { countGuests, type ChatResponse, type Event, type Guest } from "@/lib/schema";

/** Lo que dice el panel. Aquí se decide quién ya es seguro y a quién hay que recordarle. */

type Respuesta = Pick<Guest, "status" | "source">;
export const confirmo = (g: Respuesta) => g.status === "si" && g.source === "web";
export const falta = (g: Respuesta) => g.status === "si" && g.source === "chat";
export const duda = (g: Respuesta) => g.status === "talvez";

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
  // "Van 7" y "nadie ha confirmado" parecía contradecirse: se dice de dónde salen los 7.
  if (!ya) {
    return invitados.filter(falta).length === 1
      ? "Lo dijo en el chat. Falta que confirme."
      : "Lo dijeron en el chat. Falta que confirmen.";
  }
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

type Datos = Pick<Event, "title" | "date" | "time" | "place_name" | "address" | "rsvp_open">;

const cuando = ({ date, time }: Datos) =>
  [date && fechaLarga(date), time && horaCorta(time)].filter(Boolean).join(", ");

/** Los renglones del recordatorio, sin el enlace. Vacío = no hay a quién recordarle. */
export function recordatorio(evento: Datos, invitados: Guest[]): { a?: string; texto: string }[] {
  const pendientes = invitados.filter(falta);
  const faltan = pendientes.map((g) => g.name);
  const dudan = invitados.filter(duda).map((g) => g.name);
  const pregunta =
    faltan.length > 1
      ? "¿confirman que van?"
      : pendientes[0]?.party_size > 1
        ? "¿confirmas que van?"
        : "¿confirmas que vas?";
  if (!faltan.length && !dudan.length) return [];
  return [
    ...(faltan.length
      ? [{ a: enLista(faltan), texto: pregunta }]
      : []),
    ...(dudan.length
      ? [{ a: enLista(dudan), texto: dudan.length > 1 ? "¿ya saben si van?" : "¿ya sabes si vas?" }]
      : []),
    { texto: [evento.title, cuando(evento)].filter(Boolean).join(", ") },
  ];
}

export function invitacion(evento: Datos): string {
  const donde = evento.address && lugar(evento.place_name, evento.address).nombre;
  return [evento.title, [cuando(evento), donde].filter(Boolean).join(", "), evento.rsvp_open && "Confirma aquí:"]
    .filter(Boolean)
    .join("\n");
}

const LARGO = 22;
const recortar = (nombre: string) =>
  nombre.length > LARGO ? `${nombre.slice(0, LARGO - 1).trimEnd()}…` : nombre;

/** "Beto, Chuy y 2 más": tres nombres como máximo, y menos si son largos. */
function resumir(nombres: string[]): string {
  let caben = nombres.length > 3 ? 2 : nombres.length;
  while (caben > 1 && nombres.slice(0, caben).join("").length > LARGO) caben--;
  const primeros = nombres.slice(0, caben).map(recortar);
  return enLista(caben < nombres.length ? [...primeros, `${nombres.length - caben} más`] : primeros);
}

/** "Ya son 6 de 8." No se parte en dos renglones. */
function cuenta(invitados: Guest[]): string {
  const { attending } = countGuests(invitados);
  const ya = personas(invitados.filter(confirmo));
  if (attending === 1) return "";
  const texto =
    ya === attending ? `Ya son los ${ya}.` : `${ya === 1 ? "Ya es" : "Ya son"} ${ya} de ${attending}.`;
  return ` ${texto.replaceAll(" ", "\u00a0")}`;
}

/** Quién acaba de confirmar en la página y cuántos van con eso. `null` = nadie nuevo. */
export function noticia(antes: Guest[], ahora: Guest[], ausente: boolean): string | null {
  const ya = new Set(antes.filter(confirmo).map((g) => g.id));
  const nuevos = ahora.filter((g) => confirmo(g) && !ya.has(g.id));
  if (!nuevos.length) return null;
  const van = ahora.filter((g) => g.status === "si").map((g) => ({ nombre: g.name }));
  const quienes = resumir(nuevos.map((g) => corto(g.name, van)));
  const otros = nuevos[0].party_size - 1;
  const frase = ausente
    ? `Mientras no estabas: ${quienes}`
    : nuevos.length > 1
      ? `Confirmaron ${quienes}`
      : `${quienes} confirmó${otros ? ` con ${otros} más` : ""}`;
  return `${frase}.${cuenta(ahora)}`;
}

/** Cambió el lugar pero no la dirección: el mapa seguiría llevando al de antes. `null` = todo bien. */
export function direccionDeAntes(
  { changes: cambios, reply }: Pick<ChatResponse, "changes" | "reply">,
  { address }: Pick<Event, "address">,
): { direccion: string; yaLoDijo: boolean } | null {
  const nuevo = cambios.find((c) => c.label === "Lugar");
  if (!nuevo || !address || cambios.some((c) => c.label === "Dirección")) return null;
  // El Anfitrión guardó el lugar nuevo como dirección mientras le dan la buena, y ya la pidió.
  if (plano(address.trim()) === plano(nuevo.after.trim())) return { direccion: address, yaLoDijo: true };
  // La dirección ya es la de ese lugar.
  const ya =plano(address).startsWith(plano(nuevo.after).replace(/^(?:el|la|los|las) /, ""));
  if (ya) return null;
  // Si el Anfitrión ya aclaró que no la cambió, no se repite; el botón para escribirla sí sale.
  // Si la está pidiendo, el mapa ya no lleva a la de antes: la pantalla tarda un momento en saberlo.
  const yaLoDijo =
    plano(reply).includes(plano(address)) ||
    /cual es la direccion|direccion[^.]*\b(?:sigue|igual|misma|no cambi)/.test(plano(reply));
  return { direccion: address, yaLoDijo };
}

/** El Anfitrión a veces escribe "9:00 PM" o "21:00"; en toda la página se lee "9:00 p.m.". */
export const horasClaras = (texto: string) =>
  texto
    // "7:00 PM (19:00)": es la misma hora dos veces.
    .replace(/([ap]\.?\s?m\.?) \(\d{1,2}:\d\d(?:\s?(?:hrs?|horas|h)\.?)?\)/gi, "$1")
    // "de 12:00 a 17:00": si termina en 24 horas, también empieza en 24 horas.
    .replace(
      /\b(\d{1,2}:[0-5]\d)(?= (?:a|-|–) (?:1[3-9]|2[0-3]):[0-5]\d(?!\s?[ap]\.?\s?m(?!\p{L})))/giu,
      (hora) => horaCorta(hora),
    )
    .replace(
      /\b((?:1[3-9]|2[0-3]|00):[0-5]\d)\b(?!:|\s?[ap]\.?\s?m(?!\p{L}))(?:\s?(?:hrs?|horas|h)\b)?\.?/giu,
      (_, hora: string) => horaCorta(hora),
    )
    .replace(/(\d)\s?([ap])(?:m|\.\s?m)(?!\p{L})\.?/giu, (_, n: string, cual: string) => `${n} ${cual.toLowerCase()}.m.`);

/** La dirección pública. Nunca sale de la dirección de la pantalla ni usa localhost. */
export const enlacePublico = (origen: string, slug: string) =>
  construirEnlaceEvento(slug, origen);

export const porWhatsApp = (texto: string, enlace: string) =>
  `https://wa.me/?text=${encodeURIComponent(`${reemplazarLocalhostEnTexto(texto)}\n${reemplazarLocalhostEnTexto(enlace)}`)}`;

/** Ideas para tocar debajo del cuadro: al tocar una, se escribe tal cual. */
export const EJEMPLOS = ["Cámbialo a las 7", "Agrega dónde estacionarse"] as const;

/** Los ejemplos para este evento: si ya es a las 7 en punto, sugiere una hora después. */
export function ejemplosPara(hora: string | null | undefined): readonly string[] {
  const [h, m] = (hora ?? "").split(":").map(Number);
  if (h % 12 !== 7 || m !== 0) return EJEMPLOS;
  return ["Cámbialo a las 8", EJEMPLOS[1]];
}

/**
 * Se ven con el cuadro vacío, y no al repartir, cuando falta la dirección ni junto a la
 * respuesta a una pregunta: ahí no sirven.
 */
export const verEjemplos = (
  texto: string,
  { repartir = false, pendiente = false, respuesta = false } = {},
) => !texto.trim() && !repartir && !pendiente && !respuesta;

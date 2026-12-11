/** El clima del día de la fiesta, con Open-Meteo (gratis y sin llave). Solo se manda la ciudad. */
import { diasEntre } from "./faltan";

/** El pronóstico llega hasta 16 días, contando hoy. */
export const DIAS_DE_PRONOSTICO = 16;
/** Desde aquí se avisa que puede llover. */
export const LLUVIA_PROBABLE = 40;

export type Clima = {
  /** Temperatura máxima, redondeada. */
  grados: number;
  cielo: "sol" | "nubes" | "lluvia";
  /** "soleado", "algo nublado"… */
  palabras: string;
  /** Probabilidad de lluvia, de 0 a 100. */
  lluvia: number;
};

/**
 * Estados que no son también el nombre de su ciudad: buscarlos daría un pueblo cualquiera.
 * Querétaro, Puebla, Oaxaca y los demás que sí son ciudad se quedan fuera de esta lista.
 * "Centro" tampoco sirve: es la colonia, y en el buscador es un municipio de Tabasco.
 */
const NO_ES_CIUDAD = [
  "baja california",
  "baja california sur",
  "chiapas",
  "coahuila",
  "guanajuato",
  "guerrero",
  "hidalgo",
  "jalisco",
  "estado de mexico",
  "edomex",
  "edo. mex.",
  "edo mex",
  "michoacan",
  "morelos",
  "nayarit",
  "nuevo leon",
  "quintana roo",
  "san luis potosi",
  "sinaloa",
  "sonora",
  "tabasco",
  "tamaulipas",
  "veracruz",
  "yucatan",
  "mexico",
  "mx",
  "jal",
  "jal.",
  "n.l.",
  "nl",
  "qro",
  "qro.",
  "gto",
  "gto.",
  "mich",
  "mich.",
  "pue",
  "pue.",
  "ver",
  "ver.",
  "chih",
  "chih.",
  "son",
  "son.",
  "centro",
  "zona centro",
];

const sinAcentos = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

/**
 * Dónde buscar la ciudad, de la más probable a la menos: los pedazos después de la primera coma,
 * del último hacia atrás, sin estados, códigos postales ni calles con número.
 * "Parque Metropolitano, Zapopan, Jalisco" → ["Zapopan"]. Sin coma no hay ciudad.
 */
export function ciudadesDe(direccion: string): string[] {
  const pedazos = direccion.split(",").map((p) => p.trim());
  return pedazos
    .slice(1)
    .reverse()
    .map((p) => p.replace(/^(c\.?\s?p\.?|col\.?|colonia)\s+/i, "").trim())
    .filter((p) => p.length > 1 && !/\d/.test(p) && !NO_ES_CIUDAD.includes(sinAcentos(p)))
    .slice(0, 2);
}

/** Si ese día ya tiene pronóstico: de hoy a 15 días más. */
export const hayPronostico = (hoy: string, fecha: string) => {
  const dias = diasEntre(hoy, fecha);
  return dias >= 0 && dias < DIAS_DE_PRONOSTICO;
};

/** Códigos del clima de la Organización Meteorológica Mundial, en palabras. */
export function cieloDe(codigo: number): Pick<Clima, "cielo" | "palabras"> {
  if (codigo === 0) return { cielo: "sol", palabras: "soleado" };
  if (codigo <= 2) return { cielo: "sol", palabras: "algo nublado" };
  if (codigo === 3) return { cielo: "nubes", palabras: "nublado" };
  if (codigo === 45 || codigo === 48) return { cielo: "nubes", palabras: "con neblina" };
  if (codigo >= 95) return { cielo: "lluvia", palabras: "con tormenta" };
  if (codigo >= 71 && codigo <= 77) return { cielo: "nubes", palabras: "con nieve" };
  return { cielo: "lluvia", palabras: "con lluvia" };
}

type Lugar = { latitude: number; longitude: number };
type Pronostico = {
  daily?: {
    weather_code?: (number | null)[];
    temperature_2m_max?: (number | null)[];
    precipitation_probability_max?: (number | null)[];
  };
};

const guardados = new Map<string, Promise<Clima | null>>();

/** El clima de ese día, o `null` si no se encuentra la ciudad o el servicio falla. Nunca lanza error. */
export function pedirClima(direccion: string, fecha: string, zona: string): Promise<Clima | null> {
  const clave = `${direccion}|${fecha}`;
  let pedido = guardados.get(clave);
  if (!pedido) {
    pedido = buscar(direccion, fecha, zona).catch(() => null);
    guardados.set(clave, pedido);
  }
  return pedido;
}

async function buscar(direccion: string, fecha: string, zona: string): Promise<Clima | null> {
  for (const ciudad of ciudadesDe(direccion)) {
    const lugar = await encontrar(ciudad);
    if (!lugar) continue;
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude: lugar.latitude.toFixed(3),
      longitude: lugar.longitude.toFixed(3),
      daily: "weather_code,temperature_2m_max,precipitation_probability_max",
      timezone: zona,
      start_date: fecha,
      end_date: fecha,
    }).toString();
    const { daily } = (await pedirJson(url)) as Pronostico;
    const codigo = daily?.weather_code?.[0];
    const grados = daily?.temperature_2m_max?.[0];
    if (typeof codigo !== "number" || typeof grados !== "number") return null;
    return {
      grados: Math.round(grados),
      lluvia: daily?.precipitation_probability_max?.[0] ?? 0,
      ...cieloDe(codigo),
    };
  }
  return null;
}

async function encontrar(ciudad: string): Promise<Lugar | null> {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({
    name: ciudad,
    count: "1",
    language: "es",
    countryCode: "MX",
  }).toString();
  const { results } = (await pedirJson(url)) as { results?: Lugar[] };
  const lugar = results?.[0];
  return lugar && typeof lugar.latitude === "number" ? lugar : null;
}

/** Si tarda más de 6 segundos, se rinde: el clima es un detalle, no debe colgar nada. */
async function pedirJson(url: URL): Promise<unknown> {
  const respuesta = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!respuesta.ok) throw new Error(`Open-Meteo respondió ${respuesta.status}`);
  return respuesta.json();
}

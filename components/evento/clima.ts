/** El clima del día de la fiesta, con Open-Meteo (gratis y sin llave). Solo se manda la ciudad. */
import { diasEntre } from "./faltan";

/** El pronóstico llega hasta 16 días, contando hoy. */
export const DIAS_DE_PRONOSTICO = 16;
/** Desde aquí se avisa que puede llover. */
export const LLUVIA_PROBABLE = 40;

export type Clima = {
  /** Temperatura a la hora de la fiesta (o la máxima del día, si no hay), redondeada. */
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

/** Calles, avenidas y caminos: nunca se mandan, aunque no lleven número. */
const ES_CALLE =
  /^(calle|c\.|av\.?|avenida|blvd\.?|boulevard|bulevar|calz\.?|calzada|priv\.?|privada|andador|cerrada|carr\.?|carretera|camino|km|prol\.?|prolongacion|prolongación|circuito|paseo)(\s|$)/i;

/** Nombres de un sitio, no de una ciudad: "Casa de Beto, Nuevo León" no se manda. */
const ES_LUGAR =
  /^(casa|salon|salón|parque|jardin|jardín|quinta|terraza|rancho|hacienda|club|restaurante|bar|depa|departamento|oficina|escuela|iglesia|hotel|playa|cancha|local)\b/i;

const limpiar = (pedazos: string[]) =>
  pedazos
    .map((p) => p.replace(/^(c\.?\s?p\.?|col\.?|colonia)\s+/i, "").trim())
    .filter(
      (p) =>
        p.length > 1 && !/\d/.test(p) && !ES_CALLE.test(p) && !NO_ES_CIUDAD.includes(sinAcentos(p)),
    );

/**
 * Dónde buscar la ciudad, de la más probable a la menos: los pedazos después de la primera coma,
 * del último hacia atrás, sin estados, códigos postales ni calles.
 * "Parque Metropolitano, Zapopan, Jalisco" → ["Zapopan"]. Si lo demás era el estado, se usa el
 * primer pedazo: "Monterrey, N.L." → ["Monterrey"]. Sin coma no se manda nada ("el parque").
 */
export function ciudadesDe(direccion: string): string[] {
  const pedazos = direccion.split(",").map((p) => p.trim());
  if (pedazos.length < 2) return [];
  const resto = limpiar(pedazos.slice(1).reverse());
  if (resto.length) return resto.slice(0, 2);
  // Solo si lo demás era el estado ("Monterrey, N.L."); "Casa de Beto, Calle Hidalgo" no.
  const soloEstado = pedazos.slice(1).every((p) => NO_ES_CIUDAD.includes(sinAcentos(p)));
  return soloEstado && !ES_LUGAR.test(pedazos[0]) ? limpiar(pedazos.slice(0, 1)) : [];
}

/** Si ese día ya tiene pronóstico: de hoy a 15 días más. */
export const hayPronostico = (hoy: string, fecha: string) => {
  const dias = diasEntre(hoy, fecha);
  return dias >= 0 && dias < DIAS_DE_PRONOSTICO;
};

/** Códigos del clima de la Organización Meteorológica Mundial, en palabras. */
export function cieloDe(codigo: number, deNoche = false): Pick<Clima, "cielo" | "palabras"> {
  if (codigo === 0) return { cielo: "sol", palabras: deNoche ? "despejado" : "soleado" };
  if (codigo <= 2) return { cielo: "sol", palabras: "algo nublado" };
  if (codigo === 3) return { cielo: "nubes", palabras: "nublado" };
  if (codigo === 45 || codigo === 48) return { cielo: "nubes", palabras: "con neblina" };
  if (codigo >= 95) return { cielo: "lluvia", palabras: "con tormenta" };
  if (codigo >= 71 && codigo <= 77) return { cielo: "nubes", palabras: "con nieve" };
  if (codigo >= 51 && codigo <= 57) return { cielo: "nubes", palabras: "con llovizna" };
  return { cielo: "lluvia", palabras: "con lluvia" };
}

type Lugar = { latitude: number; longitude: number; population?: number; admin1?: string };
type Pronostico = {
  daily?: {
    weather_code?: (number | null)[];
    temperature_2m_max?: (number | null)[];
    precipitation_probability_max?: (number | null)[];
  };
  hourly?: { temperature_2m?: (number | null)[] };
};

/** Así se escriben a veces y así las conoce el buscador. */
const OTRO_NOMBRE: Record<string, string> = {
  cdmx: "ciudad de mexico",
  df: "ciudad de mexico",
  "d.f.": "ciudad de mexico",
  queretaro: "santiago de queretaro",
  gdl: "guadalajara",
  mty: "monterrey",
  // En la zona de Monterrey "San Pedro" es San Pedro Garza García. Si la dirección dice otro
  // estado (San Pedro Tlaquepaque, Jalisco), el filtro por estado lo descarta y no sale clima.
  "san pedro": "san pedro garza garcia",
};

/** Abreviaturas de estado → cómo empieza su nombre en el buscador ("Estado de Nuevo León"). */
const ESTADO: Record<string, string> = {
  jal: "jalisco",
  "jal.": "jalisco",
  "n.l.": "nuevo leon",
  nl: "nuevo leon",
  qro: "queretaro",
  "qro.": "queretaro",
  gto: "guanajuato",
  "gto.": "guanajuato",
  mich: "michoacan",
  "mich.": "michoacan",
  pue: "puebla",
  "pue.": "puebla",
  ver: "veracruz",
  "ver.": "veracruz",
  chih: "chihuahua",
  "chih.": "chihuahua",
  son: "sonora",
  "son.": "sonora",
  edomex: "mexico",
  "edo. mex.": "mexico",
  "edo mex": "mexico",
  "estado de mexico": "mexico",
  coahuila: "coahuila",
};
const ESTADOS = [
  "aguascalientes",
  "baja california sur",
  "baja california",
  "campeche",
  "chiapas",
  "chihuahua",
  "coahuila",
  "colima",
  "durango",
  "guanajuato",
  "guerrero",
  "hidalgo",
  "jalisco",
  "michoacan",
  "morelos",
  "nayarit",
  "nuevo leon",
  "oaxaca",
  "puebla",
  "queretaro",
  "quintana roo",
  "san luis potosi",
  "sinaloa",
  "sonora",
  "tabasco",
  "tamaulipas",
  "tlaxcala",
  "veracruz",
  "yucatan",
  "zacatecas",
];

/** El estado que dice la dirección, si lo dice en su último pedazo: "…, Zapopan, Jal." → "jalisco". */
export function estadoDe(direccion: string): string | null {
  const ultimo = sinAcentos(direccion.split(",").at(-1) ?? "");
  return ESTADO[ultimo] ?? ESTADOS.find((e) => ultimo === e) ?? null;
}

/** Lugares con menos gente que esto suelen ser un homónimo: mejor no mostrar clima. */
const POBLACION_MINIMA = 20_000;
/** Todo el clima, con las dos búsquedas, en menos de esto; si no, no se muestra. */
const ESPERA_MAXIMA_MS = 8000;

const guardados = new Map<string, Promise<Clima | null>>();

/**
 * El clima de ese día a esa hora, o `null` si no se encuentra la ciudad, el servicio falla o tarda.
 * Nunca lanza error.
 */
export function pedirClima(
  direccion: string,
  fecha: string,
  hora: string,
  zona: string,
): Promise<Clima | null> {
  const clave = `${direccion}|${fecha}|${hora}|${zona}`;
  let pedido = guardados.get(clave);
  if (!pedido) {
    const tarde = new Promise<null>((listo) => setTimeout(() => listo(null), ESPERA_MAXIMA_MS));
    pedido = Promise.race([buscar(direccion, fecha, hora, zona), tarde]).catch(() => null);
    guardados.set(clave, pedido);
  }
  return pedido;
}

async function buscar(
  direccion: string,
  fecha: string,
  hora: string,
  zona: string,
): Promise<Clima | null> {
  for (const ciudad of ciudadesDe(direccion)) {
    const lugar = await encontrar(ciudad, estadoDe(direccion));
    if (!lugar) continue;
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude: lugar.latitude.toFixed(3),
      longitude: lugar.longitude.toFixed(3),
      daily: "weather_code,temperature_2m_max,precipitation_probability_max",
      hourly: "temperature_2m",
      timezone: zona,
      start_date: fecha,
      end_date: fecha,
    }).toString();
    const { daily, hourly } = (await pedirJson(url)) as Pronostico;
    const codigo = daily?.weather_code?.[0];
    const aLaHora = hourly?.temperature_2m?.[Number(hora.slice(0, 2))];
    const grados = typeof aLaHora === "number" ? aLaHora : daily?.temperature_2m_max?.[0];
    if (typeof codigo !== "number" || typeof grados !== "number") return null;
    return {
      grados: Math.round(grados),
      lluvia: daily?.precipitation_probability_max?.[0] ?? 0,
      ...cieloDe(codigo, hora >= "19:00" || hora < "06:00"),
    };
  }
  return null;
}

async function encontrar(ciudad: string, estado: string | null): Promise<Lugar | null> {
  // El buscador no encuentra "Mérida" con acento, pero sí "merida".
  const nombre = OTRO_NOMBRE[sinAcentos(ciudad)] ?? sinAcentos(ciudad);
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({
    name: nombre,
    count: "10",
    language: "es",
    countryCode: "MX",
  }).toString();
  const { results } = (await pedirJson(url)) as { results?: Lugar[] };
  // De los homónimos, el más grande: "San Pedro" es San Pedro Garza García, no un pueblo.
  const lugar = (results ?? [])
    .filter((r) => typeof r.latitude === "number" && (r.population ?? 0) >= POBLACION_MINIMA)
    .filter(
      (r) =>
        !estado ||
        sinAcentos(r.admin1 ?? "")
          .replace(/^estado de /, "")
          .startsWith(estado),
    )
    .sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0];
  return lugar ?? null;
}

/** Si tarda más de 6 segundos, se rinde: el clima es un detalle, no debe colgar nada. */
async function pedirJson(url: URL): Promise<unknown> {
  const respuesta = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!respuesta.ok) throw new Error(`Open-Meteo respondió ${respuesta.status}`);
  return respuesta.json();
}

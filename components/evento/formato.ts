/** Textos de fecha, hora y lugar. La fecha y la hora ya son locales: no se convierten. */

/** "2026-12-19" → "sábado 19 de diciembre" */
export function fechaLarga(date: string): string {
  const [anio, mes, dia] = date.split("-").map(Number);
  // Se arma y se lee en UTC para que la zona horaria del celular no la mueva de día.
  const partes = new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).formatToParts(new Date(Date.UTC(anio, mes - 1, dia)));
  const parte = (tipo: string) => partes.find((p) => p.type === tipo)?.value;
  return `${parte("weekday")} ${parte("day")} de ${parte("month")}`;
}

/** "sábado 19" → "Sábado 19" */
export const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "17:00" → "5:00 p.m." */
export function horaCorta(time: string): string {
  const [hora, minutos] = time.split(":");
  const h = Number(hora);
  return `${h % 12 || 12}:${minutos} ${h < 12 ? "a.m." : "p.m."}`;
}

/** Sin acentos ni mayúsculas, y del mismo largo que el original. */
export const plano = (s: string) =>
  s.replace(/\p{L}/gu, (letra) => letra.normalize("NFD")[0]).toLowerCase();
/** Nadie escribe así en una invitación: en su lugar va la dirección. */
const DE_QUIEN_INVITA =
  /^(?:la )?casa del? (?:la )?(?:organizador|anfitrion)a?$/;

export const esGenerico = (lugar: string) => DE_QUIEN_INVITA.test(plano(lugar.trim()));

/** Separa el nombre del lugar de su dirección, sin repetirlo. */
export function lugar(placeName: string | null, direccion: string) {
  const nombre = placeName?.trim().normalize();
  const address = direccion.trim().normalize();
  // "El parque" no dice nada nuevo si la dirección ya es "Parque Metropolitano, Zapopan".
  const comun = /^(?:el|la|los|las)\s+(\S+)$/i.exec(nombre ?? "")?.[1];
  // Lo que sigue del nombre en la dirección: "Salón Los Arcos" + "Salon Los Arcos, Vallarta 2000".
  const sigue = nombre && plano(address).startsWith(plano(nombre)) ? address.slice(nombre.length) : null;
  if (
    !nombre ||
    esGenerico(nombre) ||
    (comun && plano(address).startsWith(`${plano(comun)} `)) ||
    // "Casa" y "Casa de Ian, Calle Roble 45": la dirección ya trae el nombre completo.
    (sigue && /^ del? /i.test(sigue))
  ) {
    const [primero, ...resto] = address.split(",");
    return { nombre: primero.trim(), detalle: resto.join(",").trim() || null };
  }
  // "Casa" no parte "Casablanca".
  const resto = sigue === null || /^[\p{L}\p{N}]/u.test(sigue) ? address : sigue.replace(/^[\s,]+/, "");
  // "Cancha del Parque Colomos" + "Parque Colomos, Guadalajara": el parque ya viene en el nombre.
  const partes = resto.split(",");
  while (partes.length > 0 && yaViene(nombre, partes[0])) partes.shift();
  return { nombre, detalle: partes.join(",").trim() || null };
}

/** Si esa parte de la dirección ya está, completa y como palabras, dentro del nombre. */
function yaViene(nombre: string, parte: string): boolean {
  const buscado = plano(parte.trim());
  if (buscado.length < 4) return false;
  const escapado = buscado.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapado}(?:$|[^\\p{L}\\p{N}])`, "u").test(plano(nombre));
}

export function enlaceMapa(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/** El mapa para poner dentro de la página. */
export function mapaChico(address: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=15&output=embed&hl=es`;
}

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

/** Separa el nombre del lugar de su dirección, sin repetirlo. */
export function lugar(placeName: string | null, address: string) {
  const nombre = placeName?.trim();
  // "El parque" no dice nada nuevo si la dirección ya es "Parque Metropolitano, Zapopan".
  const comun = /^(?:el|la|los|las)\s+(\S+)$/i.exec(nombre ?? "")?.[1].toLowerCase();
  if (!nombre || (comun && address.toLowerCase().startsWith(`${comun} `))) {
    const [primero, ...resto] = address.split(",");
    return { nombre: primero.trim(), detalle: resto.join(",").trim() || null };
  }
  const resto = address.toLowerCase().startsWith(nombre.toLowerCase())
    ? address.slice(nombre.length).replace(/^[\s,]+/, "")
    : address;
  return { nombre, detalle: resto || null };
}

export function enlaceMapa(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/** El mapa para poner dentro de la página. */
export function mapaChico(address: string): string {
  return `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=15&output=embed&hl=es`;
}

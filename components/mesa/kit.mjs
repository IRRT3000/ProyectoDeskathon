/**
 * Kit "Mesa": la fiesta vista desde arriba, en SVG.
 * Funciones puras, sin dependencias: mismos datos, mismo dibujo.
 *
 * Las piezas sueltas (mantel, silla, persona, plato, centro) devuelven un fragmento <g> con el
 * origen en su centro; se meten en un <svg> con lienzo(). mesa() y opcion() ya devuelven el <svg>.
 * Todo lugar mira hacia arriba (-y): la orilla de la mesa queda en y = -SILLA.
 */

export const COLOR = {
  piso: "#9AD3C6", sombraPiso: "#6FB5A6", tinta: "#12332E", blanco: "#FFFFFF",
  rosa: "#B8124F", hule: "#FFC72C", flor: "#D81B60",
};
const PIEL = ["#EBC09A", "#D9A37A", "#B97A52", "#8A5535"];
const FONDO = 132, PASO = 66, SILLA = 30, MAX = 10;
const PLATO = 17, PLATO_Y = 23; // radio y distancia a la orilla: dejan 52 libres en medio
const LETRA = "Alegreya Sans, Gill Sans, sans-serif";

/** Los nombres vienen del chat y del formulario publico: nunca entran crudos al SVG. */
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const color = (c, otro) => (/^#[0-9a-f]{6}$/i.test(c) ? c : otro);

// ---------- color ----------
const r1 = (n) => String(Math.round(n * 10) / 10);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (a) => "#" + a.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
const mezcla = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
export function luminancia(h) {
  const [r, g, b] = rgb(h).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contraste(a, b) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
/** Blanco o tinta: el que mejor se lea sobre ese color. */
export const textoSobre = (c) => (contraste(c, COLOR.blanco) >= contraste(c, COLOR.tinta) ? COLOR.blanco : COLOR.tinta);
/**
 * Fondo y texto de un boton a partir de cualquier color. Si ni blanco ni tinta llegan a 4.5:1,
 * mueve el fondo lo minimo, hacia oscuro o hacia claro. El mantel se queda con el color original.
 */
export function colorBoton(primary) {
  const c = color(primary, COLOR.rosa);
  for (let i = 0; i <= 100; i++) for (const hacia of ["#000000", "#FFFFFF"]) {
    const fondo = i ? mezcla(c, hacia, i / 100) : c, texto = textoSobre(fondo);
    if (contraste(fondo, texto) >= 4.5) return { fondo, texto };
  }
}
function tono(h) {
  const [r, g, b] = rgb(h).map((v) => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m;
  if (!d) return [0, 0];
  const t = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [t * 60, d / M];
}
/** Un paso mas oscuro sin ensuciar: los amarillos se van a naranja, no a gris. */
function hondo(c, t) {
  const [h, s] = tono(c);
  return mezcla(c, h > 35 && h < 70 && s > 0.35 ? "#E06A00" : s < 0.2 ? "#5B6B67" : mezcla(c, "#000000", 0.75), t);
}

/** Colores del hule a partir de los dos del evento; aguanta pares iguales, muy claros o muy oscuros. */
function paleta(primary, accent) {
  const L = luminancia(primary), La = luminancia(accent), [h] = tono(primary);
  const oscuro = L < 0.05, claro = L > 0.66;
  return {
    cuadro: oscuro ? mezcla(primary, "#FFFFFF", 0.1) : hondo(primary, claro ? 0.2 : 0.24),
    hoja: oscuro ? mezcla(primary, "#FFFFFF", 0.3) : L > 0.3 && !(h > 75 && h < 190) ? "#2E8B57" : mezcla(primary, "#000000", 0.42),
    borde: La > 0.6 && L > 0.45 ? hondo(accent, 0.62) : COLOR.blanco,
    boton: contraste(primary, accent) < 1.3 ? COLOR.blanco : primary,
    costura: claro ? hondo(primary, 0.55) : COLOR.blanco,
  };
}

// ---------- piezas ----------
const puntos = (p) => p.map(([x, y]) => `M${r1(x)},${r1(y)}h0`).join("");
const aro = (n, r, g0 = 0) => Array.from({ length: n }, (_, i) => { const a = ((g0 + (i * 360) / n) * Math.PI) / 180; return [Math.sin(a) * r, -Math.cos(a) * r]; });
const t = (x, y, r = 0, s = 1) => `transform="translate(${r1(x)} ${r1(y)})${r ? ` rotate(${r1(r)})` : ""}${s !== 1 ? ` scale(${s})` : ""}"`;
const trazo = (d, c, w, mas = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${mas}/>`;
const disco = (r, c, x = 0, y = 0) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${c}"/>`;
const SOMBRA = 'fill="#0B2A26" fill-opacity=".26"';

/** Fragmentos -> <svg>. Sin `etiqueta` queda oculto para lectores de pantalla. */
export function lienzo(dentro, { ancho, alto, vista = `0 0 ${ancho} ${alto}`, etiqueta = "", estilo = "display:block" }) {
  return `<svg ${etiqueta ? `role="img" aria-label="${esc(etiqueta)}"` : 'aria-hidden="true"'} width="${ancho}" height="${alto}" viewBox="${vista}" stroke-linecap="round" stroke-linejoin="round" style="${estilo}">${dentro}</svg>`;
}

function patron(id, primary, accent) {
  const c = paleta(primary, accent), flor = puntos(aro(6, 10));
  return `<pattern id="${id}" width="76" height="76" patternUnits="userSpaceOnUse" patternTransform="translate(6 10)">` +
    `<path d="M0,0h76v76h-76z" fill="${primary}"/><path d="M0,0h38v38h-38zM38,38h38v38h-38z" fill="${c.cuadro}" fill-opacity=".5"/><path d="M0,0h38v38h-38z" fill="${c.cuadro}"/>` +
    `<g ${t(19, 30)}><path id="${id}h" d="M0,-9C9,-14 11,-22 0,-29C-11,-22 -9,-14 0,-9Z" fill="${c.hoja}" transform="rotate(28)"/><use href="#${id}h" transform="rotate(124)"/>` +
    trazo(flor, c.borde, 16.6) + trazo(flor, accent, 12) + disco(6.4, c.borde) + disco(3.6, c.boton) + "</g>" +
    `<g ${t(57, 59, 14)}>` + disco(14, c.borde) + disco(11.6, accent) + trazo("M11,0H-11M7.8,7.8L-7.8,-7.8M0,11V-11M-7.8,7.8L7.8,-7.8", c.borde, 1.8) + "</g></pattern>";
}

/** Mantel de hule con flores y citricos, orilla blanca y costura. Origen en su esquina superior izquierda. */
export function mantel(primary = COLOR.hule, accent = COLOR.flor, { ancho = 276, alto = FONDO, id = `hule${primary}${accent}`.replace(/#/g, "") } = {}) {
  const c = paleta(primary, accent), caja = (d, f, mas = "") => `<rect x="${d}" y="${d}" width="${r1(ancho - 2 * d)}" height="${r1(alto - 2 * d)}" fill="${f}"${mas}/>`;
  return `<defs>${patron(id, primary, accent)}</defs><path d="M5.6,7h${r1(ancho)}v${r1(alto)}h${r1(-ancho)}z" fill="${COLOR.sombraPiso}"/>` +
    caja(0, COLOR.blanco) + caja(4, `url(#${id})`) + caja(7, "none", ` stroke="${c.costura}" stroke-width="1.6" stroke-linecap="butt" stroke-dasharray="5 4"`);
}

const SILLA_SOMBRA = `<path d="M-27,-13Q-27,-17 -23.5,-17Q-20,-17 -20,-13L-19,-19Q0,-23 19,-19L20,-13Q20,-17 23.5,-17Q27,-17 27,-13L28,20Q27,35 0,35Q-27,35 -28,20Z" fill="${COLOR.sombraPiso}"/>`;
const SILLA_FORMA = '<path d="M-23,-10L23,-10L24,22Q0,30 -24,22Z" fill="#7DBDAF"/><path d="M-18,-19Q0,-23 18,-19L19.5,17Q0,21 -19.5,17Z" fill="#FFF"/>' +
  trazo("M-11,-10L-11.9,9M-5.5,-10L-5.9,9M0,-10V9M5.5,-10L5.9,9M11,-10L11.9,9", "#BFD6D0", 2.4) +
  trazo("M-23.5,-13L-24,20Q-22,30.5 0,30.5Q22,30.5 24,20L23.5,-13", "#BFD6D0", 9.4) + trazo("M-23.5,-13.5L-24,19Q-22,29 0,29Q22,29 24,19L23.5,-13.5", "#FFF", 7.6) +
  trazo("M-12,26.9L-12.5,29M-6,27.2L-6.2,29.6M0,27.6V30.2M6,27.2L6.2,29.6M12,26.9L12.5,29", "#BFD6D0", 2);

/** Silla blanca de plastico con su sombra dura. El respaldo queda abajo. */
export const silla = () => `<g><g ${t(5, 6.5)}>${SILLA_SOMBRA}</g>${SILLA_FORMA}</g>`;

// La piel llega por fill/stroke heredados y la camisa por currentColor: asi un solo cuerpo sirve para todos con <use>.
const CUERPO = '<path d="M-23.5,-13Q-23,-20 -17,-27M23.5,-13Q23,-20 17,-27" fill="none" stroke-width="7"/><path d="M-16.5,-28h0M16.5,-28h0" stroke-width="9.2"/>' +
  '<path d="M-18,1Q-25,-5 -23.5,-13M18,1Q25,-5 23.5,-13" fill="none" stroke="currentColor" stroke-width="11"/>' +
  '<path d="M-22,-5Q-12,-11 0,-11Q12,-11 22,-5Q26,3 20,9Q10,14 0,14Q-10,14 -20,9Q-26,3 -22,-5Z" fill="currentColor" stroke="none"/>' +
  trazo("M-9,11Q0,14 9,11", "#000", 2.4, ' stroke-opacity=".22"');
const CUERPO_SOMBRA = `<g opacity=".24" fill="none" stroke="#0B2A26"><path d="M-20,0Q-27,-14 -18,-25M20,0Q27,-14 18,-25" stroke-width="9"/><path d="M-14,1H14" stroke-width="22"/></g>`;
const CARA = '<path d="M-13,-6.500v3M13,-6.500v3" stroke-width="5"/><path d="M-2.600,-16Q0,-21.500 2.600,-16Z" stroke="none"/>';

const NEGRO = ["#1B1512", "#4A3A31"], CAFE = ["#4A2A18", "#7A4B2E"], CASTANO = ["#6B3A1E", "#9A5E38"], CANAS = ["#D9D6CE", "#A9A69D"];
const mechas = "M3,-17Q1,-8 2,0M-4,-15Q-9,-8 -7,1M8,-13Q9,-6 7,2";
const copa = ([c, l], r = 13) => disco(r, c, 0, -5) + trazo(mechas, l, 1.5);
const largo = ([c, l]) => [`<path d="M-13,-4Q-15,14 -8,18Q0,21 8,18Q15,14 13,-4Z" fill="${c}"/>`, copa([c, l]) + trazo("M-6,6L-5,15M0,6V17M6,6L5,15", l, 1.5)];
const chino = ([c, l], r) => ["", trazo(puntos(aro(9, r, 20).map(([x, y]) => [x, y - 5])), c, 10.4) + disco(r, c, 0, -5) + trazo("M-5,-9q2,-3 4,0M3,-5q2,-3 4,0M-5,0q2,-3 4,0M2,3q2,-3 4,0", l, 1.6)];

/** detras va sobre la espalda y bajo las orejas; arriba es la cabeza vista desde el techo. */
const GENTE = {
  largo: { piel: 1, camisa: "#2450C8", pelo: largo(NEGRO) },
  corto: { piel: 2, camisa: "#D9531E", pelo: ["", copa(NEGRO)] },
  colitas: { piel: 0, camisa: "#F2A413", chico: true, pelo: [`<ellipse cx="-15" cy="5" rx="5" ry="7.500" fill="${CAFE[0]}" transform="rotate(24 -15 5)"/><ellipse cx="15" cy="5" rx="5" ry="7.500" fill="${CAFE[0]}" transform="rotate(-24 15 5)"/>` + trazo("M-12.500,0h0M12.500,0h0", "#FFF", 4.4), copa(CAFE) + trazo("M0,-17V7", PIEL[0], 1.2)] },
  chongo: { piel: 1, camisa: "#0F8A7C", pelo: ["", copa(NEGRO) + disco(8, "#0E0A08", 1, 6.5) + disco(6.8, NEGRO[0], 1, 5) + trazo("M-2,4Q1,1 4,5Q2,8 0,6", NEGRO[1], 1.4)] },
  gorra: { piel: 1, camisa: "#D43F5E", pelo: ["", '<path d="M-10.500,-11Q-11,-25 0,-25.500Q11,-25 10.500,-11Z" fill="#AFAFAC"/>' + disco(13, "#F4F4F0", 0, -5) + trazo("M0,-17.500V7.500M-11.500,-11Q0,-4 11.500,-11M-11.500,1Q0,-6 11.500,1", "#AFAFAC", 1.3) + disco(2, "#FFF", 0, -5)] },
  castano: { piel: 0, camisa: "#E86AA0", pelo: largo(CASTANO) },
  chino: { piel: 2, camisa: "#2B3F63", pelo: chino(NEGRO, 9.5) },
  calvo: { piel: 1, camisa: "#7A9C2E", pelo: ["", disco(13, "#8A8F8E", 0, -5) + `<ellipse cx="0" cy="-7.500" rx="9.500" ry="10" fill="${PIEL[1]}"/>` + trazo("M-4,-13Q-1,-15.500 3,-14.500", "#FFF", 1.8, ' stroke-opacity=".45"')] },
  sombrero: { piel: 2, camisa: "#8C2F39", pelo: ["", '<ellipse cx="0" cy="-4" rx="21" ry="20" fill="#C9973F"/><ellipse cx="0" cy="-6" rx="21" ry="19.500" fill="#F0D08C"/>' + trazo("M-17,-6A17,15.500 0 0 1 17,-6", "#DDB566", 1.4) + '<ellipse cx="2.500" cy="-3.500" rx="11" ry="12.500" fill="#C9973F"/><ellipse cx="0" cy="-6" rx="11" ry="12.500" fill="#B8124F"/><ellipse cx="0" cy="-6.500" rx="9.200" ry="10.500" fill="#F9E6B4"/>' + trazo("M0,-14V0", "#D9AE5F", 3) + trazo("M-4.500,-13Q-6,-9 -5,-6M4.500,-13Q6,-9 5,-6", "#DDB566", 1.6)] },
  nino: { piel: 2, camisa: "#3B7DD8", chico: true, pelo: ["", copa(NEGRO) + trazo("M-2,-7q3,-3 5,1", NEGRO[1], 1.6)] },
  afro: { piel: 3, camisa: "#F2C230", pelo: chino(["#241A15", "#57443A"], 11.5) },
  canas: { piel: 1, camisa: "#7B4FA3", pelo: [`<path d="M-15,-6Q-17,8 -9,11Q0,14 9,11Q17,8 15,-6Z" fill="${CANAS[0]}"/>`, copa(CANAS, 13.5)] },
  trenza: { piel: 3, camisa: "#1E8FC4", pelo: [trazo("M0,8h0M0,13.500h0", NEGRO[0], 9) + trazo("M0,18.500h0", NEGRO[0], 6.5) + trazo("M0,16.200h0", "#D81B60", 5), copa(NEGRO)] },
};
/** Nombres validos de `variante`. El orden es el que se usa cuando solo se sabe cuantas personas van. */
export const VARIANTES = ["largo", "gorra", "chongo", "chino", "castano", "sombrero", "colitas", "calvo", "afro", "corto", "canas", "nino", "trenza"];
const dePersona = (v) => GENTE[typeof v === "number" ? VARIANTES[v % VARIANTES.length] : v] ?? GENTE.corto;

/** Persona sentada vista desde arriba, con las manos en la orilla de la mesa. `variante`: nombre o indice. */
export function persona(variante, { camisa, piel, cuerpo = CUERPO, sombra = CUERPO_SOMBRA, giro = 0 } = {}) {
  const p = dePersona(variante), c = PIEL[piel ?? p.piel];
  // la sombra cae siempre hacia abajo a la derecha, aunque la persona este girada
  const a = (-giro * Math.PI) / 180, sx = 3.2 * Math.cos(a) - 4.5 * Math.sin(a), sy = 3.2 * Math.sin(a) + 4.5 * Math.cos(a);
  return `<g${p.chico ? ' transform="translate(0 -5) scale(.82)"' : ""} fill="${c}" stroke="${c}" color="${camisa ?? p.camisa}"><g ${t(sx, sy)}>${sombra}</g>${cuerpo}<g stroke="none">${p.pelo[0]}</g>${CARA}<g stroke="none">${p.pelo[1]}</g></g>`;
}

// ---------- comida ----------
const CARNE = '<path d="M-14,-5C-12,-12 -2,-10 5,-11C14,-12 18,-3 14,4C10,11 2,7 -5,10C-14,12 -17,3 -14,-5Z" fill="#F0B08A"/><path d="M-11.500,-4C-9,-9 -1,-7.500 5,-8.500C12,-9 15,-2 11.500,3C8,8 1,5 -5,7.500C-11,9 -14,2 -11.500,-4Z" fill="#7A2F1C"/>' + trazo("M-7,-6L-9,5M-1,-7L-3,6M5,-8L3,5M10,-6L9,3", "#3C130B", 2);
const LIMON = disco(8, "#3F8F2F") + disco(6.8, "#F3F8CF") + disco(5.8, "#B7D94C") + trazo("M5.800,0H-5.800M4,4L-4,-4M0,5.800V-5.800M-4,4L4,-4", "#F3F8CF", 1.1);
const TOTOPO = '<path d="M-7,5L7,5L0,-7Z" fill="#F3BE4E" stroke="#C98A1B" stroke-width="1.400"/>';
const vaso = (c) => `<circle cx="3.600" cy="4.500" r="9" ${SOMBRA}/>` + disco(9, "#FFF") + disco(7, c) + '<path d="M-5,-2l4,-3l3,4l-4,3zM1,2l4,-1l1,4l-4,1z" fill="#FFF" fill-opacity=".65" stroke="none"/>';
const COMIDA = {
  vacio: "",
  taco: disco(11.5, "#F6DFA4") + trazo("M-6,-5h1M4,-7h1M7,2h1M-3,7h1M-8,3h1", "#C98A3C", 2.4) + `<g ${t(0, 0, -30, 0.5)}>${CARNE}</g>` + trazo("M-4,-1h2M3,3h1", "#4E9A3A", 2.6),
  corte: `<g ${t(-3, -2, 10, 0.66)}>${CARNE}</g><path d="M4,10a5,5 0 0 0 8,-6z" fill="#B7D94C" stroke="#3F8F2F" stroke-width="1.400"/><ellipse cx="8" cy="-7" rx="4" ry="3" fill="#C3261C"/>`,
  rebanada: '<path d="M-9,-7H9V8H-9Z" fill="#EF7FA3"/><path d="M-9,-7H9V2H-9Z" fill="#FFE3EA"/><path d="M-9,3.500H9M-9,6.500H9" stroke="#FFF1E0" stroke-width="1.500" stroke-linecap="butt"/>' + trazo("M-7,-5.500h0M-2.300,-5.500h0M2.400,-5.500h0M7,-5.500h0", "#EF7FA3", 4) + disco(3.2, "#C3261C", 0, -1.5) + trazo("M-1,-2.500h0", "#F7A08F", 1.4),
  botana: `<g ${t(-5, -3, 20, 0.85)}>${TOTOPO}</g><g ${t(6, -5, 95, 0.85)}>${TOTOPO}</g><g ${t(-2, 7, 160, 0.85)}>${TOTOPO}</g>` + disco(4.6, "#86B04A", 6, 6),
};
/** Plato blanco. `contenido`: 'vacio' | 'taco' | 'corte' | 'rebanada' | 'botana', o un texto corto como "+4". */
export function plato(contenido = "vacio", { radio = PLATO, sombra = true } = {}) {
  const k = radio / 18.5, dentro = COMIDA[contenido], txt = String(contenido);
  return `<g>${sombra ? platoSombra(radio) : ""}` + disco(radio, "#FFF") + disco(r1(13.7 * k), "#E3EDEA") + `<circle cy="${r1(0.6 * k)}" r="${r1(12.8 * k)}" fill="#FFF"/>` +
    (dentro === undefined ? `<text y="${r1(radio * 0.36)}" text-anchor="middle" font-family="${LETRA}" font-size="${r1(radio * (txt.length > 2 ? 0.92 : 1.1))}" font-weight="900" fill="${COLOR.tinta}">${esc(txt)}</text>` : dentro && `<g transform="scale(${r1(k * 100) / 100})">${dentro}</g>`) + "</g>";
}
/** Va aparte para que el plato pueda girar y la sombra siga cayendo abajo a la derecha. */
const platoSombra = (radio) => `<circle cx="${r1(radio * 0.173)}" cy="${r1(radio * 0.216)}" r="${radio}" ${SOMBRA}/>`;

const tazon = (r, borde, d, dentro) => `<circle cx="4" cy="5" r="${r}" ${SOMBRA}/>` + disco(r, borde) + disco(r - 3.5, d) + dentro;
const SALSA = tazon(14, "#3C4644", "#252D2C", disco(9.6, "#C3261C", 0.6, 0.8) + trazo("M-4,-3l1,-1M3,-5h1M5,3l-1,1M-2,5h1", "#5FAE45", 2) + trazo("M0,0h0M-3,3h0M4,-1h0", "#FFE9B8", 1.8));
const CENTRO = {
  asador: () => {
    const brasas = Array.from({ length: 15 }, (_, i) => [-50 + i * 7.1, ((i * 37) % 23) - 11]);
    const rejas = Array.from({ length: 17 }, (_, i) => `M${r1(-50 + i * 6.25)},-19V19`).join("");
    return `<rect x="-54" y="-18" width="118" height="50" rx="8" ${SOMBRA}/>` + trazo("M-61,0H61", "#8B9693", 14) + trazo("M-60,0H60", COLOR.sombraPiso, 6) +
      '<rect x="-59" y="-25" width="118" height="50" rx="8" fill="#2B3331"/><rect x="-54" y="-20" width="108" height="40" rx="4" fill="#14191A"/>' +
      trazo(puntos(brasas.filter((_, i) => i % 3 === 0)), "#F2641A", 13) + trazo(puntos(brasas.filter((_, i) => i % 3 === 1)), "#B8330F", 12) + trazo(puntos(brasas.filter((_, i) => i % 3 === 2)), "#4A2019", 11) + trazo(puntos(brasas.filter((_, i) => i % 3 === 0)), "#FFC247", 4) +
      trazo(rejas, "#A9B5B2", 1.7) + `<g ${t(-35, -3, 5)}>${CARNE}</g><g ${t(-1, -7, 165, 0.95)}>${CARNE}</g><g ${t(34, 3, -18)}>${CARNE}</g>` + trazo("M0,13l14,-2M0,13l13,3", "#4E9A3A", 3) + '<ellipse cx="-3" cy="13" rx="5.500" ry="4.200" fill="#FFF"/>';
  },
  pastel: () => `<circle cx="5" cy="6.500" r="34" ${SOMBRA}/>` + trazo(puntos(aro(16, 30)), "#FFF", 9) + disco(30, "#FFF") + disco(27, "#EF7FA3") + disco(24.5, "#FFF1E0") + trazo(puntos(aro(14, 23.5)), "#EF7FA3", 7) +
    trazo(puntos(aro(7, 15.5, 12)), "#C3261C", 6.4) + trazo(puntos(aro(7, 15.5, 12).map(([x, y]) => [x - 1, y - 1])), "#F7A08F", 1.6) +
    trazo("M-6,-3v7M1,-6v7M8,-2v7", "#2450C8", 3.2) + trazo("M-6,-5h0M1,-8h0M8,-4h0", "#F2641A", 6) + trazo("M-6,-5h0M1,-8h0M8,-4h0", "#FFE08A", 2.8),
  botana: () => `<g ${t(-28, 1)}>${tazon(25, "#C98A3C", "#8F5A1E", [[-9, -7, 10], [4, -10, 80], [10, 2, 140], [-8, 7, 200], [3, 10, 30], [0, -1, 100]].map(([x, y, g]) => `<g ${t(x, y, g)}>${TOTOPO}</g>`).join(""))}</g>` +
    `<g ${t(19, -8)}>${tazon(16, "#3C4644", "#252D2C", disco(11.5, "#86B04A") + trazo("M-6,-2q4,-6 9,-2M-4,4q4,3 8,-1", "#B4D071", 2.4) + trazo("M-2,1h0M5,3h0", "#C3261C", 2.8))}</g>` +
    `<g ${t(45, 10)}>${tazon(15, "#FFF", "#D7E4E0", trazo(puntos([...aro(6, 7), [0, 0]]), "#E9B872", 6.5) + trazo(puntos(aro(4, 4, 30)), "#C98A3C", 1.8))}</g>`,
};
const CARTA = { asador: ["taco", "corte"], pastel: ["rebanada"], botana: ["botana"] };
const MEDIO = { asador: 66, pastel: 36, botana: 62 };
// silueta de cada centro, para que no pise platos: circulos [x, y, r] o medio rectangulo [ancho, alto]
const SILUETA = { asador: { caja: [67, 25] }, pastel: { discos: [[0, 0, 34.5]] }, botana: { discos: [[-28, 1, 25], [19, -8, 16], [45, 10, 15]] } };
/** Espacio que queda entre el centro puesto en (x, y) a escala e y el estorbo mas cercano. */
function holgura(tipo, x, y, e, estorbos) {
  const { caja, discos } = SILUETA[tipo];
  return Math.min(...estorbos.map(([a, b, r]) => (caja
    ? Math.hypot(Math.max(0, Math.abs(a - x) - caja[0] * e), Math.max(0, Math.abs(b - y) - caja[1] * e)) - r
    : Math.min(...discos.map(([u, v, q]) => Math.hypot(a - x - u * e, b - y - v * e) - q * e - r)))));
}
/** Lo que va en medio: 'asador' (🔥), 'pastel' (🎂) o 'botana' (cualquier otro emoji). */
export const centro = (tipo = "botana") => `<g>${(CENTRO[tipo] ?? CENTRO.botana)()}</g>`;
export const centroDeEmoji = (emoji) => (emoji === "🔥" ? "asador" : emoji === "🎂" ? "pastel" : "botana");

// ---------- mesa ----------
/** Piezas repetidas en <defs>, para dibujar lugares con <use>. `id` debe ser unico en la pagina. */
export function juego(id) {
  return {
    defs: `<defs><g id="${id}q">${SILLA_SOMBRA}</g><g id="${id}s">${SILLA_FORMA}</g><g id="${id}b">${CUERPO_SOMBRA}</g><g id="${id}c">${CUERPO}</g></defs>`,
    silla: ({ x, y, giro = 0 }) => `<use href="#${id}q" ${t(x + 5, y + 6.5, giro)}/><use href="#${id}s" ${t(x, y, giro)}/>`,
    persona: ({ x, y, giro = 0 }, p) => `<g ${t(x, y, giro)}>${persona(p.variante, { ...p, giro, cuerpo: `<use href="#${id}c"/>`, sombra: `<use href="#${id}b"/>` })}</g>`,
  };
}

function huella(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return "m" + h.toString(36); }

// ---------- letreros ----------
// ancho aproximado de cada letra (Alegreya Sans 800), en em; va un poco sobrado a proposito
const medir = (s) => [...s].reduce((a, c) => a + (/[ijlíìI.,'’|!]/.test(c) ? 0.3 : /[ ()frt\-]/.test(c) ? 0.36 : /[mwMW…]/.test(c) ? 0.86 : c !== c.toLowerCase() ? 0.66 : /[a-zà-ÿ0-9]/.test(c) ? 0.54 : 1), 0);

/** Textos posibles para un letrero, del mas completo al mas corto: nombre, primer nombre, recortado. */
function versiones(nombre, cuantos, otros) {
  const limpio = nombre.trim().replace(/\s+/g, " "), primero = limpio.split(" ")[0], cola = cuantos > 1 ? ` (${cuantos})` : "";
  const corto = otros.some((o) => o !== limpio && o.split(" ")[0] === primero) ? limpio : primero, v = [limpio, corto], l = [...corto];
  for (let i = l.length - 2; i >= 3; i--) v.push(l.slice(0, i).join("").trimEnd() + "…");
  return [...new Set(v)].map((x) => x + cola);
}

/** Reparte los letreros de un lado: se recorren un poco si el vecino es largo y solo despues se acortan. */
function acomodarLetreros(filas, f, min, max) {
  const hueco = 0.4 * f, corrimiento = PASO * 0.2;
  for (;;) {
    const w = filas.map((r) => medir(r.v[r.i]) * f);
    const c = [0]; for (let i = 1; i < filas.length; i++) c[i] = c[i - 1] + (w[i - 1] + w[i]) / 2 + hueco;
    const b = []; // regresion isotonica: lo menos posible de movimiento sin encimarse
    filas.forEach((r, i) => { b.push([r.x - c[i], 1]); while (b.length > 1 && b.at(-2)[0] > b.at(-1)[0]) { const [q, m] = b.pop(), [p, n] = b.pop(); b.push([(p * n + q * m) / (n + m), n + m]); } });
    const lo = min + w[0] / 2, hi = max - w.at(-1) / 2 - c.at(-1);
    const xs = b.flatMap(([v, n]) => Array(n).fill(v)).map((v, i) => Math.max(lo, Math.min(hi, v)) + c[i]);
    const cabe = lo <= hi && xs.every((x, i) => Math.abs(x - filas[i].x) <= corrimiento + (filas[i].asientos - 1) * PASO * 0.15);
    const largos = filas.map((r, i) => [w[i] / r.asientos, r]).filter(([, r]) => r.i < r.v.length - 1).sort((p, q) => q[0] - p[0]);
    if (cabe || !largos.length) return filas.map((r, i) => ({ x: xs[i], txt: r.v[r.i] }));
    largos[0][1].i++;
  }
}

// ---------- quien se sienta donde ----------
/** Marca a cada persona con su grupo: `grupo` vecinos con el mismo nombre (o todos los seguidos, si no se dice). */
function agrupar(gente) {
  const sale = [];
  for (let i = 0; i < gente.length;) {
    const p = gente[i]; if (!p) { sale.push(p); i++; continue; }
    const g = { nombre: p.nombre, total: p.grupo, gente: [] };
    do { g.gente.push({ ...p, ...gente[i], g }); i++; } while (p.nombre && i < gente.length && gente[i]?.nombre === p.nombre && g.gente.length < (p.grupo ?? Infinity));
    g.total ??= g.gente.length;
    sale.push(...g.gente);
  }
  return sale;
}
/** Cada familia en un solo lado siempre que se pueda; si no cabe, se parte una sola, la mas grande, y en la esquina. */
function sentar(gente, k, cabecera, alFinal) {
  const grupos = [...new Set(gente.map((p) => p.g))].map((g) => g.gente.filter((p) => gente.includes(p)));
  const solos = grupos.filter((g) => g.length === 1).sort((a, b) => (medir(a[0].nombre ?? "") > 4.4) - (medir(b[0].nombre ?? "") > 4.4));
  let mejor = null;
  for (const [rango, punta] of (!cabecera ? [null] : solos.length ? solos : grupos).entries()) {
    const pegado = punta && punta.length > 1 ? punta.slice(1) : null; // el resto de esa familia queda junto a la esquina
    const otros = grupos.filter((g) => g !== punta), lista = pegado ? [pegado, ...otros] : otros;
    for (let m = 0; m < 1 << lista.length; m++) {
      const arriba = lista.filter((_, i) => (m >> i) & 1), abajo = lista.filter((_, i) => !((m >> i) & 1)), falta = k - arriba.flat().length;
      if (falta < 0) continue;
      const parte = falta ? abajo.filter((g) => g !== pegado && g.length > falta).sort((a, b) => b.length - a.length)[0] : null;
      if (falta && !parte) continue;
      const costo = (parte ? 1e4 - parte.length * 10 : 0) + (pegado ? 1e4 : 0) + rango * 1e3 - (parte ? Math.max(falta, parte.length - falta) : 0);
      if (mejor && mejor.costo <= costo) continue;
      const a = arriba.flat(), b = abajo.filter((g) => g !== parte).flat();
      if (parte) { if (alFinal || pegado) { a.push(...parte.slice(0, falta)); b.push(...parte.slice(falta)); } else { a.unshift(...parte.slice(0, falta)); b.unshift(...parte.slice(falta)); } }
      mejor = { costo, orden: [...(punta ? [punta[0]] : []), ...a, ...b] };
    }
  }
  return mejor?.orden ?? gente;
}

/**
 * La mesa completa.
 * personas  numero, o lista de { variante, nombre, grupo, camisa, piel }. `grupo` es cuantos van con ese nombre:
 *           comparten un solo letrero, "Karla (3)". Con nombres, la mesa acomoda a cada familia de un mismo lado.
 *           Un null en la lista deja esa silla vacia y respeta el orden dado.
 * lugares   cuantas sillas hay; las que sobran salen vacias (cargando, error). Por omision, una por persona.
 * tuLugar   'libre' | 'ocupado' | 'ninguno'      centro  'asador' | 'pastel' | 'botana' | null
 * tu        { variante, camisa } cuando esta ocupado
 * letreroLibre  lo que dice la silla separada: "Tu lugar", o en el panel el nombre de quien dijo "tal vez" ("3 tal vez" si son varios)
 * platoLibre    false = la silla separada no tiene plato en la mesa: nadie le aparto lugar
 * platosLibres  false = las sillas vacias no llevan plato (panel sin invitados: ahi un plato vacio quiere decir "lo dijo en el chat")
 * Cada persona puede llevar `servido: false`: su plato sale vacio (lo dijo en el chat, no ha confirmado).
 * Si no caben todos, se dibuja primero a quien ya confirmo.
 */
export function mesa({ personas = 0, lugares, tuLugar = "ninguno", tu = { variante: "corto" }, letreroLibre = "Tu lugar", platoLibre = true, platosLibres = true, primary = COLOR.hule, accent = COLOR.flor, centro: medio = "botana", ancho = 375, alto = 220, letra = 16, etiqueta, id } = {}) {
  primary = color(primary, COLOR.hule); accent = color(accent, COLOR.flor);
  if (medio && !CENTRO[medio]) medio = "botana";
  id ??= huella(JSON.stringify([personas, lugares, tuLugar, tu, primary, accent, medio, ancho, alto, letra, letreroLibre, platoLibre, ...(platosLibres ? [] : [0])]));
  let gente = agrupar(typeof personas === "number" ? Array.from({ length: personas }, (_, i) => ({ variante: i })) : personas);
  if (gente.length > MAX && gente.every(Boolean)) gente = [...gente.filter((p) => p.servido !== false), ...gente.filter((p) => p.servido === false)];
  const todos = [...new Set(gente.filter(Boolean).map((p) => p.g))], van = gente.filter(Boolean).length;
  const n = Math.min(gente.length, MAX), resto = gente.length - n;
  const total = Math.min(MAX, Math.max(n, lugares ?? (tuLugar === "ninguno" || !n ? 2 : 0)));
  const cabecera = total % 2 === 1, k = Math.floor(total / 2), tengo = tuLugar !== "ninguno", conPlato = tuLugar === "ocupado" || (tengo && platoLibre);

  // tamanos, en unidades del dibujo
  const chica = k <= 2 ? 0.74 : 1, D = k ? FONDO : 104;
  const W = Math.max(k * PASO + 16, (medio ? MEDIO[medio] ?? 62 : 40) * 2 * chica + 18 + (cabecera || resto ? 46 : 0) + (tengo ? 46 : 0));
  const nombres = todos.map((g) => (g.nombre ?? "").trim().replace(/\s+/g, " "));
  const punta = cabecera && gente[0]?.nombre ? versiones(gente[0].nombre, gente[0].g.total, nombres) : null;
  const izq = cabecera ? Math.max(72, Math.min(100, punta ? medir(punta[Math.min(1, punta.length - 1)]) * letra + 14 : 0)) : tuLugar === "libre" && letreroLibre !== "Tu lugar" ? 13 : 8, der = tuLugar === "libre" ? (letreroLibre === "Tu lugar" ? 96 : 110) : tengo ? 76 : 14;
  const hayNombres = gente.some((p) => p?.nombre);
  if (hayNombres && n === total && gente.slice(0, n).every(Boolean)) gente = sentar(gente.slice(0, n), k, cabecera, !tengo || cabecera);
  const margen = hayNombres && k ? letra * 1.35 : 0;
  const H = k ? D + 2 * (SILLA + 35) + 12 : Math.max(D, 80) + 44;
  const s = Math.min(Math.max(1, Math.min(1.2, alto / 260)), ancho / (W + izq + der), (alto - 2 * margen) / H);
  const vw = ancho / s, vh = alto / s, ox = (vw - W - izq - der) / 2 + izq, oy = (vh - D) / 2 - (hayNombres ? 0 : 2);

  // lugares: cabecera izquierda, luego arriba y abajo alternados para que pocas personas queden frente a frente
  const x0 = W / 2 - ((k - 1) * PASO) / 2, sitios = [];
  if (cabecera) sitios.push({ x: -SILLA, y: D / 2, giro: 90, lado: "izq", px: 25, py: D / 2 });
  for (let i = 0; i < k; i++) sitios.push({ x: x0 + i * PASO, y: -SILLA, giro: 180, lado: "arriba", px: x0 + i * PASO, py: PLATO_Y });
  for (let i = 0; i < k; i++) sitios.push({ x: x0 + i * PASO, y: D + SILLA, giro: 0, lado: "abajo", px: x0 + i * PASO, py: D - PLATO_Y });
  // con sillas vacias se reparte; si todas se ocupan el orden es el de la lista
  const mio = tuLugar === "libre" ? { x: W + 54, y: D / 2 - 6, giro: -76 } : { x: W + SILLA, y: D / 2, giro: -90 };

  const j = juego(id), o = [], en = (x, y, f, g) => o.push(`<g ${t(x, y, g)}>${f}</g>`);
  o.push(j.defs, ...sitios.map(j.silla));
  if (tengo) o.push(`<g class="mesa-tu">${j.silla(mio)}</g>`);
  o.push(mantel(primary, accent, { ancho: W, alto: D, id: id + "h" }));
  // platos: uno por tipo de comida en defs
  const carta = CARTA[medio] ?? ["vacio"];
  o.push(`<defs>${[...new Set(["vacio", ...carta])].map((c) => `<g id="${id}p${c}">${plato(c, { sombra: false })}</g>`).join("")}<g id="${id}o">${platoSombra(PLATO)}</g>${medio ? `<g id="${id}v">${vaso("#A3123A")}</g><g id="${id}w">${vaso("#F0D9AE")}</g><g id="${id}l"><circle cx="2.400" cy="3" r="8" ${SOMBRA}/>${LIMON}</g>` : ""}</defs>`);
  const usa = (q, x, y, g = 0) => o.push(`<use href="#${id}${q}" ${t(x, y, g)}/>`);
  const servidos = sitios.map((q) => [q.px, q.py, PLATO]);
  if (conPlato) servidos.push([W - 25, D / 2, PLATO]);
  if (resto) servidos.push([29, D / 2, 20]);
  if (medio) {
    // el centro va lo mas grande y lo mas en medio que se pueda sin tocar ningun plato
    let x = W / 2, e = 0.4, puntaje = -9;
    for (let z = chica; z > 0.4; z -= 0.04) for (let d = 0; d <= W / 3; d += 3) for (const u of [W / 2 + d, W / 2 - d]) {
      const valor = z - d * 0.004;
      if (valor > puntaje && u - MEDIO[medio] * z > 9 && u + MEDIO[medio] * z < W - 9 && holgura(medio, u, D / 2, z, servidos) >= 3) { x = u; e = z; puntaje = valor; }
    }
    const ocupa = [...servidos];
    for (let i = 0; i < k - 1; i++) { const u = x0 + (i + 0.5) * PASO; for (const [y, q] of [[17, "vwl"[i % 3]], [D - 19, "lvw"[i % 3]]]) if (holgura(medio, x, D / 2, e, [[u, y, 9]]) >= 2) { usa(q, u, y); ocupa.push([u, y, 9]); } }
    en(x, D / 2, e === 1 ? centro(medio) : `<g transform="scale(${r1(e * 100) / 100})">${centro(medio)}</g>`);
    const extra = (u, y, r, f) => { if (u - r > 9 && u + r < W - 9 && ocupa.every(([a, b, q]) => Math.hypot(a - u, b - y) - q - r >= 2)) f(); };
    const borde = MEDIO[medio] * e;
    if (medio === "pastel") { extra(x - borde - 18, D / 2, 9, () => usa("w", x - borde - 18, D / 2)); extra(x + borde + 14, D / 2, 9, () => usa("v", x + borde + 14, D / 2)); }
    else { extra(x - borde - 19, D / 2, 14, () => en(x - borde - 19, D / 2, SALSA)); extra(x + borde + 14, D / 2, 10, () => usa("l", x + borde + 14, D / 2)); }
  }
  // la sombra no gira con el plato: siempre cae abajo a la derecha
  const sirve = (c, x, y, g) => { usa("o", x, y); usa("p" + c, x, y, g); };
  sitios.forEach((q, i) => (platosLibres || gente[i]) && sirve(gente[i] && gente[i].servido !== false && i < n && medio ? carta[i % carta.length] : "vacio", q.px, q.py, q.lado === "arriba" ? 180 : 0));
  if (conPlato) sirve(tuLugar === "ocupado" ? carta[0] : "vacio", W - 25, D / 2);
  if (resto) en(29, D / 2, plato("+" + resto, { radio: 20 }));
  gente.slice(0, n).forEach((p, i) => p && o.push(`<g class="mesa-persona" style="--i:${i}">${j.persona(sitios[i], p)}</g>`));
  if (tuLugar === "ocupado") o.push(`<g class="mesa-tu">${j.persona(mio, tu)}</g>`);

  // letreros, en pixeles reales
  const f = letra / s, rotulo = (x, y, txt) => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="middle">${esc(txt)}</text>`, textos = [];
  const lados = { izq: [], arriba: [], abajo: [] };
  for (const g of todos) {
    if (!g.nombre) continue;
    const tramos = {};
    gente.slice(0, n).forEach((p, i) => p?.g === g && (tramos[sitios[i].lado] ??= []).push(sitios[i].x));
    const [lado, xs] = Object.entries(tramos).sort((p, q) => q[1].length - p[1].length)[0] ?? [];
    if (lado) lados[lado].push({ x: (xs[0] + xs.at(-1)) / 2, asientos: xs.length, v: versiones(g.nombre, g.total, nombres), i: 0 });
  }
  for (const q of lados.izq) { // a la izquierda de la mesa, sin subirse al mantel
    const cabe = (txt) => medir(txt) * f <= ox - 10, txt = q.v.find(cabe) ?? q.v.at(-1), w = medir(txt) * f;
    textos.push(rotulo(Math.min(q.x, -6 - w / 2), D / 2 + 38 + f * 0.85, txt));
  }
  for (const [lado, y] of [["arriba", -SILLA - 39 - f * 0.2], ["abajo", D + SILLA + 42 + f * 0.85]])
    if (lados[lado].length) acomodarLetreros(lados[lado].sort((p, q) => p.x - q.x), f, 4 - ox, vw - ox - 4).forEach((q) => textos.push(rotulo(q.x, y, q.txt)));
  if (tengo) textos.push(rotulo(mio.x + 4, mio.y + (tuLugar === "libre" ? 46 : 42) + f * 0.8, tuLugar === "libre" ? letreroLibre : "Tú"));
  if (textos.length) o.push(`<g font-family="${LETRA}" font-size="${r1(f)}" font-weight="800" fill="${COLOR.tinta}">${textos.join("")}</g>`);

  const lista = todos.filter((g) => g.nombre).map((g) => g.nombre + (g.total > 1 ? ` (${g.total})` : ""));
  const quien = van ? `con ${van} ${van === 1 ? "persona" : "personas"}` : "vacía";
  etiqueta ??= `Mesa vista desde arriba, ${quien}${tuLugar === "libre" ? (letreroLibre === "Tu lugar" ? " y una silla libre para ti" : ` y una silla separada: ${letreroLibre}`) : tengo ? " y tú en tu lugar" : ""}${lista.length ? ": " + lista.join(", ") : ""}`;
  return lienzo(`<g ${t(ox, oy)}>${o.join("")}</g>`, { ancho, alto, vista: `0 0 ${r1(vw)} ${r1(vh)}`, etiqueta });
}

/**
 * Cuadrito que explica la mesa en la lista del panel: 'confirmo' (plato servido), 'chat' (plato vacio) o 'talvez' (silla separada).
 * Es cuadrado porque se lee; no se toca.
 */
export function muestra(tipo, primary = COLOR.hule, { lado = 48, centro: medio = "botana", id = "mu" + tipo } = {}) {
  primary = color(primary, COLOR.hule);
  const j = juego(id), comida = tipo === "confirmo" ? (CARTA[medio] ?? CARTA.botana)[0] : "vacio";
  return lienzo(tipo === "talvez" ? j.defs + `<g transform="translate(22 22) scale(.66)">${j.silla({ x: 0, y: 0, giro: -76 })}</g>` : `<g transform="translate(23 23)">${plato(comida)}</g>`,
    { ancho: lado, alto: lado, vista: "0 0 48 48", estilo: `display:block;flex:none;background:${tipo === "talvez" ? COLOR.piso : primary}` });
}

/** Dibujo redondo para contestar: 'voy' | 'talvez' | 'nopuedo', con el mantel del evento. Solo en 'voy' hay plato: es el unico que tiene lugar apartado. */
export function opcion(tipo, primary = COLOR.hule, lado = 84, { centro: medio = "botana", id = "op" + tipo } = {}) {
  primary = color(primary, COLOR.hule);
  const j = juego(id), q = { voy: { x: 42, y: 51 }, talvez: { x: 47, y: 56, giro: -28 }, nopuedo: { x: 42, y: 34 } }[tipo], c = paleta(primary, primary).costura;
  const borde = `<path d="M0,0h84v25h-84z" fill="${primary}"/><path d="M0,25h84v4h-84z" fill="#FFF"/>` + trazo("M2,21.500H82", c, 1.4, ' stroke-dasharray="4 4.500"');
  return lienzo(j.defs + `<g transform="translate(4.2 2) scale(.9)">` + j.silla(q) + "</g>" + borde + (tipo === "voy" ? `<g ${t(42, 9, 0, 0.72)}>${plato((CARTA[medio] ?? CARTA.botana)[0], { radio: 18.5 })}</g>` : "") +
    (tipo === "voy" ? `<g transform="translate(4.2 2) scale(.9)">${j.persona(q, { variante: "corto", camisa: "#12897B" })}</g>` : ""), { ancho: lado, alto: lado, vista: "0 0 84 84", estilo: `display:block;border-radius:50%;background:${COLOR.piso}` });
}

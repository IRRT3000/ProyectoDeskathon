import { COLOR, juego, mantel, plato, type Persona } from "@/components/mesa/kit.mjs";
import css from "./crear.module.css";

/** El chat ficticio de pruebas/: cada respuesta se vuelve gente sentada. */
const MENSAJES: { nombre: string; texto: string; color: string; gente: Persona[] }[] = [
  {
    nombre: "Beto",
    texto: "yo jalo",
    color: "#B83A0A",
    gente: [{ variante: "chino", camisa: "#D9531E" }],
  },
  {
    nombre: "Mariana",
    texto: "Siii, vamos mi novio y yo",
    color: "#B8124F",
    gente: [
      { variante: "chongo", camisa: "#D81B60" },
      { variante: "corto", camisa: "#D81B60", piel: 1 },
    ],
  },
  {
    nombre: "Chuy",
    texto: "puestísimo",
    color: "#0B6E63",
    gente: [{ variante: "gorra", camisa: "#0F8A7C" }],
  },
  {
    nombre: "Karla",
    texto: "Voy con los niños, somos 3",
    color: "#2450C8",
    gente: [
      { variante: "colitas", camisa: "#2450C8", piel: 1 },
      { variante: "largo", camisa: "#2450C8" },
      { variante: "nino", camisa: "#2450C8", piel: 1 },
    ],
  },
];

const ESCALA = 0.69;
const SILLA_X = 261;
const ORILLA = SILLA_X + 30 * ESCALA;
const PASO = 40;

function dibujar() {
  const piezas = juego("portada");
  let y = 92;
  let sillas = "";
  let gente = "";
  let platos = "";
  let lazos = "";
  let globos = "";
  for (const m of MENSAJES) {
    const centros = m.gente.map((_, i) => y + PASO * (i + 0.5));
    const medio = y + (PASO * m.gente.length) / 2;
    centros.forEach((c, i) => {
      const lugar = `transform="translate(${SILLA_X} ${c}) scale(${ESCALA})"`;
      sillas += `<g ${lugar}>${piezas.silla({ x: 0, y: 0, giro: 90 })}</g>`;
      gente += `<g ${lugar}>${piezas.persona({ x: 0, y: 0, giro: 90 }, m.gente[i])}</g>`;
      platos += `<use href="#portada-plato" x="${ORILLA + 22}" y="${c}"/>`;
    });
    // El lazo sale del mensaje y abraza a las personas que salieron de él.
    const [a, b] = [centros[0] - 13, centros[centros.length - 1] + 13];
    lazos += `<path d="M40,${medio}H223M230,${a}Q223,${a} 223,${a + 7}V${b - 7}Q223,${b} 230,${b}" fill="none" stroke="${m.color}" stroke-width="3"/>`;
    const ancho = Math.max(m.nombre.length * 7.6, m.texto.length * 5.7) + 22;
    globos += `<rect x="22" y="${medio - 21.5}" width="${ancho}" height="43" fill="#fff"/><text x="32" y="${medio - 5}" font-weight="800" fill="${m.color}">${m.nombre}</text><text x="32" y="${medio + 12.5}">${m.texto}</text>`;
    y += PASO * m.gente.length + 5;
  }
  const fin = y - 1;
  const hoja = `<rect x="20" y="13" width="206" height="${fin - 6}" fill="${COLOR.sombraPiso}"/><rect x="14" y="6" width="206" height="${fin - 6}" fill="#DCE7F0"/><rect x="14" y="6" width="206" height="28" fill="#fff"/><text x="26" y="25.500" font-size="15.500" font-weight="800">Los de siempre</text><rect x="64" y="39" width="148" height="43" fill="#CDEFD3"/><text x="74" y="55.500">Mejor el sábado 19 a</text><text x="74" y="73">las 5, en el parque</text>`;
  // El mantel sigue de largo para llegar a la orilla en pantallas anchas.
  const tabla = `<g transform="translate(${ORILLA} 84)">${mantel(COLOR.hule, COLOR.flor, { ancho: 1600, alto: fin - 80, id: "portada-hule" })}</g>`;
  const defs = `${piezas.defs}<defs><g id="portada-plato">${plato("vacio", { radio: 14 })}</g></defs>`;
  return {
    alto: fin + 10,
    dibujo: defs + hoja + sillas + tabla + platos + gente + lazos + globos,
  };
}

const { alto, dibujo } = dibujar();

export function Portada() {
  return (
    <svg
      className={css.portada}
      viewBox={`0 0 375 ${alto}`}
      role="img"
      aria-label="Un chat de grupo y, junto a cada mensaje, las personas que salieron de él ya sentadas a la mesa: Beto, 1; Mariana, 2; Chuy, 1; Karla, 3"
      fontSize={14.5}
      fill={COLOR.tinta}
      strokeLinecap="round"
      strokeLinejoin="round"
      dangerouslySetInnerHTML={{ __html: dibujo }}
    />
  );
}

"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Familia } from "@/components/mesa/acomodo";
import { Escena } from "@/components/mesa/escena";
import css from "./portada.module.css";

/** El chat ficticio de pruebas/: cada respuesta se vuelve gente sentada. */
const MENSAJES: { nombre: string; texto: string; color: string; personajes: string[] }[] = [
  { nombre: "Beto", texto: "yo jalo", color: "#a83a0c", personajes: ["chino"] },
  {
    nombre: "Mariana",
    texto: "Siii, vamos mi novio y yo",
    color: "#b8124f",
    personajes: ["chongo", "corto"],
  },
  { nombre: "Chuy", texto: "puestísimo", color: "#0b6e63", personajes: ["gorra"] },
  {
    nombre: "Karla",
    texto: "Voy con los niños, somos 3",
    color: "#2450c8",
    personajes: ["largo", "colitas", "nino"],
  },
];
const FAMILIAS: Familia[] = MENSAJES.map(({ nombre, personajes }) => ({
  nombre,
  cuantos: personajes.length,
  personajes,
}));

/** Cada vez más seguidos, como cuando todos contestan. */
const LLEGADA = ["0.26s", "0.47s", "0.64s", "0.78s"];

const SALE = "cubic-bezier(.23,1,.32,1)";
const VUELA = "cubic-bezier(.6,0,.2,1)";

/**
 * El momento de la app: los mensajes del chat vuelan a la mesa y se vuelven personas.
 * `yaVisto`: quien regresa al inicio encuentra la mesa puesta.
 */
export function Portada({ yaVisto }: { yaVisto: boolean }) {
  const caja = useRef<HTMLDivElement>(null);
  const [sentados, setSentados] = useState(yaVisto);

  useEffect(() => {
    if (sentados || !caja.current) return;
    return volar(caja.current, () => setSentados(true));
  }, [sentados]);

  return (
    <div ref={caja} className={css.caja}>
      <Escena
        ambiente="dia"
        gente={FAMILIAS}
        tu="libre"
        entrada={sentados ? undefined : "oculta"}
        alto="100svh - 27.5rem"
        etiqueta="Los mensajes de un chat se convierten en personas sentadas a una mesa: Beto, Mariana con su novio, Chuy y Karla con sus dos niños. Queda una silla libre para ti."
      >
        {!sentados && (
          <div className={css.chat} aria-hidden>
            <p className={css.mio}>Mejor el sábado 19 a las 5, en el parque</p>
            {MENSAJES.map((m, i) => (
              <p key={m.nombre} style={{ "--espera": LLEGADA[i] } as CSSProperties}>
                <b style={{ color: m.color }}>{m.nombre}</b>
                {m.texto}
              </p>
            ))}
          </div>
        )}
      </Escena>
    </div>
  );
}

/** Mueve los globos. Devuelve cómo detenerlo y dejar todo como estaba. */
function volar(caja: HTMLElement, alTerminar: () => void): () => void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const reloj = setTimeout(alTerminar);
    return () => clearTimeout(reloj);
  }
  let vivo = true;
  const animaciones: Animation[] = [];
  const mover = (e: Element, cuadros: Keyframe[], opciones: KeyframeAnimationOptions) =>
    animaciones.push(e.animate(cuadros, { easing: SALE, fill: "both", ...opciones }));
  const esperar = (ms: number) => new Promise((listo) => setTimeout(listo, ms));
  const buscar = <T extends Element>(selector: string) => [...caja.querySelectorAll<T>(selector)];

  async function correr() {
    const [plan, ...globos] = buscar<HTMLElement>(`.${css.chat} > p`);
    // Los globos dan tiempo de que bajen las fotos.
    await Promise.all([
      esperar(1900),
      Promise.race([
        Promise.allSettled(buscar<HTMLImageElement>("img").map((f) => f.decode())),
        esperar(6000),
      ]),
    ]);
    if (!vivo) return;
    mover(plan, [{ opacity: 1 }, { opacity: 0, transform: "translateY(-14px)" }], {
      duration: 240,
      easing: "ease-in",
    });

    for (const [i, globo] of globos.entries()) {
      const [ficha] = buscar<HTMLElement>(`[data-ficha="${i}"]`);
      const [de, a] = [globo.getBoundingClientRect(), ficha.getBoundingClientRect()];
      const x = a.x + a.width / 2 - de.x - de.width / 2;
      const y = a.y + a.height / 2 - de.y - de.height / 2;
      const meta = `translate(${x}px, ${y}px) scale(${a.width / de.width})`;
      globo.style.zIndex = "1";
      mover(
        globo,
        [
          { transform: "none", opacity: 1 },
          {
            transform: `translate(${x * 0.06}px, -12px) scale(1.05)`,
            opacity: 1,
            offset: 0.22,
            easing: VUELA,
          },
          { transform: meta, opacity: 1, offset: 0.9 },
          { transform: meta, opacity: 0 },
        ],
        { duration: 680 },
      );
      buscar<HTMLElement>(`[data-familia="${i}"]`).forEach((e) => {
        const lugar = Number(e.dataset.lugar);
        const lado = Number(e.dataset.lado);
        if (e.dataset.pieza === "persona") {
          mover(
            e,
            [
              {
                opacity: 0,
                transform: `translate(${lado * 74}px, -10px) rotate(${lado * 3}deg)`,
              },
              { opacity: 1, offset: 0.3 },
              { opacity: 1, transform: `translateX(${lado * -5}px)`, offset: 0.7 },
              { opacity: 1, transform: "none" },
            ],
            { duration: 520, delay: 430 + lugar * 110 },
          );
        } else {
          mover(
            e,
            [
              { opacity: 0, transform: "translateY(-22px) scale(.7)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 260, delay: 690 + lugar * 110 },
          );
        }
      });
      mover(
        ficha,
        [
          { opacity: 1, scale: 1.18 },
          { opacity: 1, scale: 1 },
        ],
        // "forwards": antes de que llegue su mensaje, la ficha sigue oculta.
        { duration: 240, delay: 610, fill: "forwards" },
      );
      await esperar([620, 560, 480, 1300][i]);
      if (!vivo) return;
    }
    alTerminar();
  }
  void correr();

  return () => {
    vivo = false;
    animaciones.forEach((a) => a.cancel());
  };
}

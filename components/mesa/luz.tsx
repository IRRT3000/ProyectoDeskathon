/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";
import type { Ambiente } from "./acomodo";
import css from "./escena.module.css";

/** Lo que se mueve despacio: sombra de hojas y humo, focos, o velas. */
export function Luz({
  ambiente,
  humo,
  centro: [x, y],
}: {
  ambiente: Ambiente;
  /** Solo del asador. */
  humo: boolean;
  /** Dónde está el asador, el pastel o las flores, en metros desde arriba y al centro. */
  centro: [number, number];
}) {
  const centro = {
    "--cx": `calc(50% + var(--k) * ${x.toFixed(3)})`,
    "--cy": `calc(var(--k) * ${y.toFixed(3)})`,
  } as CSSProperties;
  return (
    <div className={css.luz} style={centro} aria-hidden>
      {ambiente === "dia" && (
        <>
          <svg className={css.hojas} viewBox="0 0 375 560" preserveAspectRatio="xMaxYMin slice">
            <path d={HOJAS} fill="#5a1f2e" />
          </svg>
          {humo &&
            [0, 1, 2, 3, 4].map((i) => (
              <i key={i} className={css.humo} style={{ "--i": i } as CSSProperties} />
            ))}
        </>
      )}
      {ambiente === "noche" && (
        <>
          <div className={css.brillo} />
          <svg className={css.cable} viewBox="0 0 375 100">
            {ARCOS.map((a) => (
              <path key={a} d={`M${a} -20Q${a + 257} 94 ${a + 515} -20`} />
            ))}
          </svg>
          {FOCOS.map(([fx, fy], i) => (
            <span
              key={i}
              className={css.foco}
              style={
                {
                  left: `${((fx / 375) * 100).toFixed(2)}%`,
                  top: `calc(var(--k) * ${((fy / 375) * 2.24).toFixed(3)})`,
                  "--i": i,
                } as CSSProperties
              }
            >
              <img src="/mesa/noche/foco.webp" alt="" />
            </span>
          ))}
        </>
      )}
      {ambiente === "gala" && <div className={css.velas} />}
    </div>
  );
}

const ARCOS = [-585, -70, 445];
const FOCOS = ARCOS.flatMap((a) =>
  Array.from({ length: 9 }, (_, i) => {
    const t = (i + 0.5) / 9;
    return [a + 515 * t, (1 - t) ** 2 * -20 + 2 * t * (1 - t) * 94 + t * t * -20 + 9];
  }),
);

/** Tres ramas de palma que entran por la derecha. */
const HOJAS = (
  [
    [400, -10, -118, 13],
    [420, 150, -128, 11],
    [270, -40, -158, 9],
  ] as const
)
  .flatMap(([x0, y0, giro, hojas]) =>
    Array.from({ length: hojas - 1 }, (_, n) => {
      const d = (n + 1) * 21;
      const largo = 50 - (n + 1) * 2;
      const rama = (giro * Math.PI) / 180;
      return [-50, 50].map((abre) => {
        const a = ((giro + abre) * Math.PI) / 180;
        const punto = (u: number, v: number) =>
          `${(x0 + Math.sin(rama) * d + u * Math.cos(a) - v * Math.sin(a)).toFixed(1)},${(
            y0 -
            Math.cos(rama) * d +
            u * Math.sin(a) +
            v * Math.cos(a)
          ).toFixed(1)}`;
        return `M${punto(0, 0)}C${punto(largo * 0.2, -largo * 0.4)} ${punto(largo * 0.15, -largo * 0.8)} ${punto(0, -largo)}C${punto(-largo * 0.15, -largo * 0.8)} ${punto(-largo * 0.2, -largo * 0.4)} ${punto(0, 0)}Z`;
      });
    }),
  )
  .flat()
  .join("");

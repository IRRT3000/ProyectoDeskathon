"use client";

import { useSyncExternalStore } from "react";
import { ahoraEn, cuantoFalta } from "./faltan";
import css from "./cuenta.module.css";

/** Revisa cada 30 segundos: así cambia sola a medianoche y a la hora de empezar. */
const cadaRato = (avisar: () => void) => {
  const reloj = setInterval(avisar, 30_000);
  return () => clearInterval(reloj);
};

/** "Faltan 8 días", "Es mañana", "¡Es hoy! a las 5:00 p.m."… junto a la fecha. */
export function Cuenta({
  fecha,
  hora,
  fin,
  zona,
}: {
  fecha: string;
  hora: string;
  fin: string | null;
  zona: string;
}) {
  // En el servidor no se sabe qué hora es en el celular: la ficha sale al cargar.
  const ahora = useSyncExternalStore(
    cadaRato,
    () => {
      const { fecha, hora } = ahoraEn(zona);
      return `${fecha} ${hora}`;
    },
    () => null,
  );
  if (!ahora) return <p className={css.lugar} aria-hidden />;
  const [hoy, ya] = ahora.split(" ");
  const falta = cuantoFalta(fecha, hora, fin, { fecha: hoy, hora: ya });
  return (
    <p className={css.lugar}>
      <span key={falta.texto} className={css.ficha} data-tipo={falta.tipo}>
        {falta.tipo === "hoy" ? (
          <span className={css.pulso} aria-hidden />
        ) : falta.tipo !== "paso" ? (
          <Reloj />
        ) : null}
        {falta.dias ? (
          <span>
            Faltan <span className={css.numero}>{falta.dias}</span> días
          </span>
        ) : (
          <span>{falta.texto}</span>
        )}
      </span>
    </p>
  );
}

const Reloj = () => (
  <svg aria-hidden width="18" height="18" viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="2" />
    <path d="M10 6v4l2.5 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

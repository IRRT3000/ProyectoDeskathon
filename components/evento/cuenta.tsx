"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { hayPronostico, LLUVIA_PROBABLE, pedirClima, type Clima } from "./clima";
import { ahoraEn, cuantoFalta } from "./faltan";
import css from "./cuenta.module.css";

/** Revisa cada 30 segundos: así cambia sola a medianoche y a la hora de empezar. */
const cadaRato = (avisar: () => void) => {
  const reloj = setInterval(avisar, 30_000);
  return () => clearInterval(reloj);
};

/** Junto a la fecha: cuánto falta ("Faltan 8 días", "¡Es hoy!") y, si ya hay pronóstico, el clima. */
export function Cuenta({
  fecha,
  hora,
  fin,
  zona,
  direccion,
}: {
  fecha: string;
  hora: string;
  fin: string | null;
  zona: string;
  direccion: string;
}) {
  // En el servidor no se sabe qué hora es en el celular: las fichas salen al cargar.
  const ahora = useSyncExternalStore(
    cadaRato,
    () => {
      const { fecha, hora } = ahoraEn(zona);
      return `${fecha} ${hora}`;
    },
    () => null,
  );
  const [hoy, ya] = ahora?.split(" ") ?? [];
  const falta = ahora ? cuantoFalta(fecha, hora, fin, { fecha: hoy, hora: ya }) : null;
  const conClima = Boolean(falta && falta.tipo !== "paso" && hayPronostico(hoy, fecha));
  const clima = useClima(conClima ? direccion : null, fecha, zona);

  return (
    <>
      <div className={css.fichas}>
        {falta && (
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
        )}
        {clima === "cargando" ? (
          <span className={`${css.ficha} ${css.esqueleto}`} aria-hidden />
        ) : clima ? (
          <FichaClima clima={clima} />
        ) : null}
      </div>
      {clima && clima !== "cargando" && puedeLlover(clima) && (
        <p className={css.aviso}>Si es al aire libre, piensen en un toldo.</p>
      )}
    </>
  );
}

/** "cargando", el clima, o `null` si no hay (sin ciudad, sin internet o el servicio falló). */
function useClima(direccion: string | null, fecha: string, zona: string) {
  const clave = direccion ? `${direccion}|${fecha}|${zona}` : null;
  const [listo, setListo] = useState<{ clave: string; clima: Clima | null }>();
  useEffect(() => {
    if (!direccion || !clave) return;
    let vivo = true;
    void pedirClima(direccion, fecha, zona).then((clima) => {
      if (vivo) setListo({ clave, clima });
    });
    return () => {
      vivo = false;
    };
  }, [clave, direccion, fecha, zona]);
  if (!clave) return null;
  return listo?.clave === clave ? listo.clima : "cargando";
}

/** Lo dice la probabilidad o el cielo de ese día. */
const puedeLlover = (clima: Clima) => clima.lluvia >= LLUVIA_PROBABLE || clima.cielo === "lluvia";

function FichaClima({ clima }: { clima: Clima }) {
  const llueve = clima.lluvia >= LLUVIA_PROBABLE;
  return (
    <span className={`${css.ficha} ${css.clima}`} data-lluvia={llueve || undefined}>
      {llueve || clima.cielo === "lluvia" ? (
        <Nube gotas />
      ) : clima.cielo === "nubes" ? (
        <Nube />
      ) : (
        <Sol />
      )}
      <span>{llueve ? `${clima.lluvia} % de lluvia` : `${clima.grados}° y ${clima.palabras}`}</span>
    </span>
  );
}

const Reloj = () => (
  <svg aria-hidden width="18" height="18" viewBox="0 0 20 20" fill="none">
    <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="2" />
    <path d="M10 6v4l2.5 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const Sol = () => (
  <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none">
    <g className={css.sol}>
      <circle cx="10" cy="10" r="3.6" fill="#f2a516" />
      <path
        d="M10 1.8v2.4M10 15.8v2.4M1.8 10h2.4M15.8 10h2.4M4.2 4.2l1.7 1.7M14.1 14.1l1.7 1.7M4.2 15.8l1.7-1.7M14.1 5.9l1.7-1.7"
        stroke="#f2a516"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </g>
  </svg>
);

const Nube = ({ gotas = false }: { gotas?: boolean }) => (
  <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path d="M6 11.5h8a3 3 0 0 0 0-6 4 4 0 0 0-7.6 1A2.6 2.6 0 0 0 6 11.5Z" fill="#5d7fd6" />
    {gotas &&
      [7, 10.5, 14].map((x) => (
        <path
          key={x}
          className={css.gota}
          d={`M${x} 14v2`}
          stroke="#2450c8"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      ))}
  </svg>
);

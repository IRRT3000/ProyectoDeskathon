import { useEffect, useState } from "react";
import { enlaceMapa, mapaChico } from "./formato";
import css from "./llegar.module.css";

type Mapa = "espera" | "listo" | "falla";

/**
 * El mapa de Google sin llave no es oficial. Primero se pregunta si contesta, porque un iframe
 * que falla enseña la pantalla de error del navegador; si no contesta, basta con el botón.
 */
export function useMapa(address: string): Mapa {
  const [mapa, setMapa] = useState<Mapa>("espera");
  useEffect(() => {
    const control = new AbortController();
    let vivo = true;
    const reloj = setTimeout(() => control.abort(), 5000);
    fetch(mapaChico(address), { mode: "no-cors", signal: control.signal })
      .then(() => vivo && setMapa("listo"))
      .catch(() => vivo && setMapa("falla"))
      .finally(() => clearTimeout(reloj));
    return () => {
      vivo = false;
      clearTimeout(reloj);
      control.abort();
    };
  }, [address]);
  return mapa;
}

export const Llegar = ({
  address,
  mapa,
  pegado,
}: {
  address: string;
  mapa: Mapa;
  /** Va justo debajo de otro botón, que ya trae su espacio. */
  pegado?: boolean;
}) => (
  <div className={css.llegar} data-pegado={pegado}>
    <a href={enlaceMapa(address)} target="_blank" rel="noopener noreferrer">
      Cómo llegar
    </a>
    {mapa !== "falla" && (
      <div className={css.mapa} aria-hidden>
        {mapa === "listo" && <iframe src={mapaChico(address)} title="Mapa" tabIndex={-1} />}
      </div>
    )}
  </div>
);

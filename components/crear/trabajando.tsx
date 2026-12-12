import type { Fiesta } from "@/components/mesa/acomodo";
import { enfocar } from "@/components/mesa/enfocar";
import { Escena } from "@/components/mesa/escena";
import { enPalabras, sentados } from "@/components/mesa/gente";
import base from "@/components/mesa/hoja.module.css";
import type { Avance } from "./api";
import { Regreso } from "@/components/panel/iconos";
import { Plato } from "./iconos";
import { pasos } from "./pasos";
import css from "./crear.module.css";

/** Los agentes trabajando: la mesa arriba y, abajo, lo último que hizo cada uno. */
export function Trabajando({
  titulo,
  entrada,
  avance,
  fiesta,
  alCancelar,
}: {
  titulo: string;
  entrada: string;
  avance: Avance;
  /** La escena que se adivina del plan; si no se sabe, la mesa de día. */
  fiesta?: Fiesta;
  alCancelar?: () => void;
}) {
  const gente = sentados(avance.invitados);
  const renglones = pasos(avance.bitacora);
  return (
    <>
      <Escena
        ambiente={fiesta?.ambiente ?? "dia"}
        comida={fiesta?.comida}
        gente={gente}
        entrada="sentarse"
        alto="100svh - 22rem"
        etiqueta={
          gente.length ? `Ya están sentados: ${enPalabras(gente)}` : "La mesa, todavía sin nadie"
        }
      />
      <div className={base.hoja}>
        <div className={base.columna}>
          <h1 ref={enfocar} tabIndex={-1} className={base.tituloLargo}>
            {titulo}
          </h1>
          <p className={css.entrada}>{entrada}</p>
          <ul role="status" className={css.pasos}>
            {renglones.map((paso) => (
              <li key={paso.agente} data-regreso={paso.regreso}>
                {paso.regreso === "manda" ? (
                  <span className={css.devuelve}>
                    <Regreso />
                  </span>
                ) : (
                  <Plato listo={paso.listo} />
                )}
                <div>
                  <strong>{paso.agente}</strong>
                  <p>{paso.detalle}</p>
                </div>
              </li>
            ))}
            {!renglones.length && (
              <li>
                <Plato listo={false} />
                <p>Preparando todo</p>
              </li>
            )}
          </ul>
          {alCancelar && (
            <button type="button" className={base.contorno} onClick={alCancelar}>
              Cancelar
            </button>
          )}
        </div>
      </div>
    </>
  );
}

import { enfocar } from "@/components/mesa/enfocar";
import { sentados } from "@/components/mesa/gente";
import { Mesa } from "@/components/mesa/mesa";
import type { Avance } from "./api";
import { Plato } from "./iconos";
import { pasos } from "./pasos";
import css from "./crear.module.css";

/** Los agentes trabajando: la mesa arriba y, abajo, lo último que hizo cada uno. */
export function Trabajando({
  titulo,
  entrada,
  avance,
  alCancelar,
}: {
  titulo: string;
  entrada: string;
  avance: Avance;
  alCancelar?: () => void;
}) {
  const gente = sentados(avance.invitados);
  const renglones = pasos(avance.bitacora);
  return (
    <>
      <div className={css.columna}>
        <div className={css.margen}>
          <h1 ref={enfocar} tabIndex={-1} className={css.titulo}>
            {titulo}
          </h1>
          <p className={css.entrada}>{entrada}</p>
        </div>
        <Mesa
          key={gente.length ? "llena" : "vacia"}
          personas={gente}
          lugares={gente.length ? undefined : 7}
          centro={null}
          alto={330}
          letra={18}
          id="trabajando"
          entrada
        />
      </div>
      <div className={css.hoja}>
        <div className={`${css.columna} ${css.margen}`}>
          <ul role="status" className={css.pasos}>
            {renglones.map((paso) => (
              <li key={paso.agente}>
                <Plato listo={paso.listo} />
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
            <button type="button" className={css.contorno} onClick={alCancelar}>
              Cancelar
            </button>
          )}
        </div>
      </div>
    </>
  );
}

import base from "@/components/mesa/hoja.module.css";
import { useState } from "react";
import { NOMBRE } from "@/components/crear/pasos";
import type { AgentLog } from "@/lib/schema";
import { Palomita, Regreso } from "./iconos";
import css from "./panel.module.css";

const CORTA = 3;

/** Lo que hicieron los agentes. Lo único de color es cuando el Verificador regresa un trabajo. */
export function Bitacora({ logs }: { logs: AgentLog[] }) {
  const [toda, setToda] = useState(false);
  const orden = [...logs].sort((a, b) => a.id - b.id);
  const visibles = toda ? orden : orden.slice(-CORTA);
  // La flecha sube del Verificador a quien le regresó el trabajo.
  const vuelve = (i: number) =>
    visibles[i]?.action === "regreso" && i > 0 && visibles[i - 1].agent !== "verificador";
  if (!logs.length) return null;
  return (
    <section className={css.ultimo}>
      <div className={css.cabeza}>
        <h2>Lo último que hicimos</h2>
        {orden.length > CORTA && (
          <button
            type="button"
            className={base.enlace}
            aria-controls="bitacora"
            aria-expanded={toda}
            onClick={() => setToda(!toda)}
          >
            {toda ? "Ver menos" : "Ver todo"}
          </button>
        )}
      </div>
      <ol id="bitacora" className={css.pasos}>
        {visibles.map(({ id, agent, action, detail }, i) => (
          <li
            key={id}
            data-que={action}
            data-vuelve={vuelve(i) || undefined}
            data-recibe={vuelve(i + 1) || undefined}
          >
            <span className={css.marca}>
              {action === "regreso" ? (
                <Regreso />
              ) : action === "inicio" || action === "error" ? (
                <i className={css.punto} />
              ) : (
                <Palomita />
              )}
            </span>
            <span>
              <strong>{NOMBRE[agent]}:</strong> {detail}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

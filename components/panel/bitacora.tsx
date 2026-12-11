import base from "@/components/mesa/hoja.module.css";
import { useState } from "react";
import { claro, loUltimo, NOMBRE, resultados } from "@/components/crear/pasos";
import type { AgentLog } from "@/lib/schema";
import { Palomita, Regreso } from "./iconos";
import css from "./panel.module.css";

/** Lo que hicieron los agentes. Lo único de color es cuando el Verificador regresa un trabajo. */
export function Bitacora({ logs }: { logs: AgentLog[] }) {
  const [toda, setToda] = useState(false);
  const hechos = resultados(logs);
  const corta = loUltimo(hechos);
  const visibles = toda ? hechos : corta;
  // La flecha sube del Verificador a quien le regresó el trabajo.
  const vuelve = (i: number) =>
    visibles[i]?.action === "regreso" && i > 0 && visibles[i - 1].agent !== "verificador";
  if (!logs.length) return null;
  return (
    <section className={css.ultimo}>
      <div className={css.cabeza}>
        <h2>Lo último que hicimos</h2>
        {hechos.length > corta.length && (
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
              <strong>{NOMBRE[agent]}:</strong> {claro(detail)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

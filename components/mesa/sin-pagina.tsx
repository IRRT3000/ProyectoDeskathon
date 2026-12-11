import Link from "next/link";
import type { ReactNode } from "react";
import { Escena } from "./escena";
import base from "./hoja.module.css";
import { letra } from "./letra";

/** Un enlace que no lleva a nada: la mesa puesta, qué revisar y una salida. */
export function SinPagina({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className={`${base.pagina} ${letra.className}`} data-ambiente="dia">
      <title>{titulo}</title>
      <Escena ambiente="dia" gente={[]} alto="100svh - 19rem" etiqueta="Una mesa puesta, sin nadie" />
      <div className={base.hoja}>
        <div className={base.columna}>
          <h1 className={base.titulo}>{titulo}</h1>
          <p className="mt-2">{children}</p>
          <Link className={`${base.principal} mt-4`} href="/">
            Crear un evento
          </Link>
        </div>
      </div>
    </main>
  );
}

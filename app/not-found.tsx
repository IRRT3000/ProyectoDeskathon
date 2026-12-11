import Link from "next/link";
import { Escena } from "@/components/mesa/escena";
import base from "@/components/mesa/hoja.module.css";
import { letra } from "@/components/mesa/letra";

export default function NoEncontrada() {
  return (
    <main className={`${base.pagina} ${letra.className}`} data-ambiente="dia">
      <title>No encontramos esta página</title>
      <Escena ambiente="dia" gente={[]} alto="100svh - 19rem" etiqueta="Una mesa puesta, sin nadie" />
      <div className={base.hoja}>
        <div className={base.columna}>
          <h1 className={base.titulo}>No encontramos esta página</h1>
          <p className="mt-2">Revisa que el enlace esté completo, sin letras de más ni de menos.</p>
          <Link className={`${base.principal} mt-4`} href="/">
            Crear un evento
          </Link>
        </div>
      </div>
    </main>
  );
}

import { leerCosa } from "@/components/evento/reparto";
import base from "@/components/mesa/hoja.module.css";
import type { Guest } from "@/lib/schema";
import { enLista } from "./textos";
import css from "./reparto.module.css";

/** "Beto lleva el hielo y Karla las tortillas", con su propia gente. */
export function pistaDeReparto(invitados: Guest[]): string {
  const [uno, otro] = invitados.filter((g) => g.status === "si" && g.name.length <= 14).map((g) => g.name);
  if (!uno) return "Beto lleva el hielo";
  return otro ? `${uno} lleva el hielo y ${otro} las tortillas` : `${uno} lleva el hielo`;
}

/** Qué se pidió y quién lo lleva. Quien tiene algo a su nombre lo ve en su invitación. */
export function Reparto({
  cosas,
  invitados,
  alRepartir,
}: {
  cosas: string[];
  invitados: Guest[];
  alRepartir: () => void;
}) {
  const nombres = invitados.map((g) => g.name);
  const renglones = cosas.map((texto) => ({ texto, ...leerCosa(texto, nombres) }));
  return (
    <section className={css.reparto}>
      <h2>Quién lleva qué</h2>
      {renglones.length > 0 && (
        <ul>
          {renglones.map(({ texto, cosa, de }) => (
            <li key={texto}>
              <span>{cosa}</span>
              {de.length ? <b>{enLista(de)}</b> : <i>Todos</i>}
            </li>
          ))}
        </ul>
      )}
      <p>
        {renglones.some(({ de }) => de.length)
          ? "Cada quien ve lo suyo en la invitación."
          : "Di quién lleva cada cosa y lo verá en su invitación."}
      </p>
      <button type="button" className={base.contorno} onClick={alRepartir}>
        Repartir
      </button>
    </section>
  );
}

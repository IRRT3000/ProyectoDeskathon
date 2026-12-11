import { useState, type FormEvent } from "react";
import { enfocar } from "@/components/mesa/enfocar";
import { opcion, type Centro } from "@/components/mesa/kit.mjs";
import type { GuestStatus, RsvpRequest } from "@/lib/schema";
import css from "./pagina-mesa.module.css";

type Respuesta = Omit<RsvpRequest, "rsvp_token">;

const OPCIONES: { status: GuestStatus; dibujo: "voy" | "talvez" | "nopuedo"; texto: string }[] = [
  { status: "si", dibujo: "voy", texto: "Voy" },
  { status: "talvez", dibujo: "talvez", texto: "Tal vez" },
  { status: "no", dibujo: "nopuedo", texto: "No puedo" },
];
const MAXIMO = 20;

export function Formulario({
  titulo,
  enfocarTitulo,
  primary,
  centro,
  inicial,
  enviando,
  aviso,
  alEnviar,
  alCancelar,
}: {
  titulo: string;
  /** true cuando la persona llegó aquí tocando un botón, no al abrir la página. */
  enfocarTitulo: boolean;
  primary: string;
  centro: Centro;
  inicial?: Partial<Respuesta>;
  enviando: boolean;
  aviso: string | null;
  alEnviar: (respuesta: Respuesta) => void;
  alCancelar?: () => void;
}) {
  const [status, setStatus] = useState<GuestStatus | null>(inicial?.status ?? null);
  const [name, setName] = useState(inicial?.name ?? "");
  const [cuantos, setCuantos] = useState(inicial?.party_size ?? 1);
  const [intento, setIntento] = useState(false);

  const sinNombre = !name.trim();
  const falta = !status
    ? sinNombre
      ? "Falta tu respuesta y tu nombre."
      : "Falta decir si vas."
    : sinNombre
      ? "Falta tu nombre."
      : null;

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    if (!status || sinNombre) {
      setIntento(true);
      e.currentTarget
        .querySelector<HTMLInputElement>(status ? "#nombre" : "input[type=radio]")
        ?.focus();
      return;
    }
    // Los acompañantes solo cuentan si la persona va.
    alEnviar({ name: name.trim(), status, party_size: status === "si" ? cuantos : 1 });
  }

  return (
    <form onSubmit={enviar} noValidate className={css.formulario}>
      <h2 ref={enfocarTitulo ? enfocar : undefined} tabIndex={-1}>
        {titulo}
      </h2>
      <div
        role="radiogroup"
        aria-label="¿Vas a ir?"
        className={css.respuestas}
        data-falta={intento && !status}
      >
        {OPCIONES.map((o) => (
          <label key={o.status}>
            <input
              type="radio"
              name="respuesta"
              checked={status === o.status}
              onChange={() => setStatus(o.status)}
            />
            <span
              className={css.disco}
              dangerouslySetInnerHTML={{ __html: opcion(o.dibujo, primary, 76, { centro }) }}
            />
            {o.texto}
          </label>
        ))}
      </div>

      <label htmlFor="nombre" className={css.etiqueta}>
        Tu nombre
      </label>
      <input
        id="nombre"
        className={css.campo}
        autoComplete="name"
        maxLength={60}
        value={name}
        aria-invalid={intento && sinNombre}
        onChange={(e) => setName(e.target.value)}
      />

      {status === "si" && (
        <div className={css.cuantos}>
          <span id="cuantos" className={css.etiqueta}>
            ¿Cuántos van, contándote a ti?
          </span>
          <div role="group" aria-labelledby="cuantos">
            <button
              type="button"
              aria-label="Quitar una persona"
              onClick={() => setCuantos((n) => Math.max(1, n - 1))}
            >
              <Signo d="M4 10h12" />
            </button>
            <output aria-live="polite">{cuantos}</output>
            <button
              type="button"
              aria-label="Agregar una persona"
              onClick={() => setCuantos((n) => Math.min(MAXIMO, n + 1))}
            >
              <Signo d="M4 10h12M10 4v12" />
            </button>
          </div>
        </div>
      )}

      <div className={css.botones}>
        <button type="submit" className={css.principal} aria-disabled={enviando}>
          {enviando ? "Enviando…" : "Enviar respuesta"}
        </button>
        {alCancelar && (
          <button type="button" className={css.contorno} onClick={alCancelar}>
            Dejarla como estaba
          </button>
        )}
      </div>
      <p role="alert" className={css.falta}>
        {intento && falta ? falta : aviso}
      </p>
    </form>
  );
}

const Signo = ({ d }: { d: string }) => (
  <svg aria-hidden width="22" height="22" viewBox="0 0 20 20" fill="none">
    <path d={d} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

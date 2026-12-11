import { useState, type FormEvent } from "react";
import { irAlCampo } from "@/components/mesa/enfocar";
import base from "@/components/mesa/hoja.module.css";
import type { GuestStatus, PublicEvent, RsvpRequest } from "@/lib/schema";
import { fechaLarga, horaCorta } from "./formato";
import { yaTenias } from "./guardado";
import css from "./pagina-mesa.module.css";

type Respuesta = Omit<RsvpRequest, "rsvp_token">;

const OPCIONES: { status: GuestStatus; texto: string; titulo: string; boton: string }[] = [
  { status: "si", texto: "Voy", titulo: "Aparta tu lugar", boton: "Apartar mi lugar" },
  { status: "talvez", texto: "Tal vez", titulo: "Tal vez vas", boton: "Avisar que tal vez" },
  { status: "no", texto: "No puedo", titulo: "No puedes ir", boton: "Avisar que no puedo" },
];
/** Quien ya había contestado, o ya había dicho que sí en el chat, no "aparta" un lugar nuevo. */
export type Motivo = "nuevo" | "cambiar" | "confirmar";
function nombrar(motivo: Motivo, status: GuestStatus) {
  if (motivo === "cambiar") return { titulo: "Cambia tu respuesta", boton: "Guardar mi respuesta" };
  if (motivo === "confirmar" && status === "si") {
    return { titulo: "Confirma tu lugar", boton: "Confirmar mi lugar" };
  }
  return OPCIONES.find((o) => o.status === status)!;
}
const MAXIMO = 20;

// Fuera del componente para que React no la repita en cada letra.
const llegar = (titulo: HTMLHeadingElement | null) => {
  titulo?.focus({ preventScroll: true });
  // Arriba se queda un pedazo de la mesa, y el contador cabe completo sobre el botón.
  titulo?.scrollIntoView({ block: "start" });
};

export function Formulario({
  evento,
  tenia,
  motivo,
  inicial,
  enviando,
  aviso,
  alEnviar,
  alCancelar,
}: {
  /** Para que se vea a qué evento contesta. */
  evento: Pick<PublicEvent, "title" | "date" | "time">;
  /** Lo que ya había contestado, si ya contestó antes. */
  tenia: Pick<Respuesta, "status" | "party_size"> | null;
  motivo: Motivo;
  inicial: Partial<Respuesta> & Pick<Respuesta, "status">;
  enviando: boolean;
  aviso: string | null;
  /** `cuantos` es lo que dice el contador, aunque no vaya: solo lo recuerda su celular. */
  alEnviar: (respuesta: Respuesta, cuantos: number) => void;
  alCancelar: () => void;
}) {
  const [status, setStatus] = useState(inicial.status);
  const [name, setName] = useState(inicial.name ?? "");
  const [cuantos, setCuantos] = useState(inicial.party_size ?? 1);
  const [intento, setIntento] = useState(false);

  const sinNombre = !name.trim();
  const { titulo, boton } = nombrar(motivo, status);

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    if (sinNombre) {
      setIntento(true);
      irAlCampo(e.currentTarget.querySelector<HTMLInputElement>("#nombre"));
      return;
    }
    // Los acompañantes solo cuentan si la persona va.
    alEnviar({ name: name.trim(), status, party_size: status === "si" ? cuantos : 1 }, cuantos);
  }

  return (
    <form onSubmit={enviar} noValidate>
      <h1 ref={llegar} tabIndex={-1} className={`${base.tituloLargo} ${css.alAbrir}`}>
        {titulo}
      </h1>
      <p className={css.ayuda}>
        {evento.title}, {fechaLarga(evento.date)}, {horaCorta(evento.time)}
      </p>
      {tenia && <p className={css.ayuda}>{yaTenias(tenia)}</p>}
      <div role="radiogroup" aria-label="¿Vas a ir?" className={css.respuestas}>
        {OPCIONES.map((o) => (
          <label key={o.status} className={base.pastilla}>
            <input
              type="radio"
              name="respuesta"
              checked={status === o.status}
              onChange={() => setStatus(o.status)}
            />
            {o.texto}
          </label>
        ))}
      </div>

      <label htmlFor="nombre" className={css.etiqueta}>
        Tu nombre
      </label>
      <p id="nombre-ayuda" className={css.ayuda}>
        Ponlo como sales en el grupo.
      </p>
      <input
        id="nombre"
        className={base.campo}
        autoComplete="name"
        maxLength={60}
        value={name}
        aria-invalid={intento && sinNombre}
        aria-describedby="nombre-ayuda nombre-falta"
        onChange={(e) => setName(e.target.value)}
      />
      <p id="nombre-falta" role="alert" className={base.falta}>
        {intento && sinNombre ? "Falta tu nombre." : null}
      </p>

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

      <div className={base.pie}>
        {/* Junto al botón, que siempre está a la vista. */}
        <p role="alert" className={`${base.falta} ${css.aviso}`}>
          {aviso}
        </p>
        <button type="submit" className={base.principal} aria-disabled={enviando}>
          {enviando ? "Enviando…" : boton}
        </button>
      </div>
      {/* Ya enviada, la respuesta se guarda aunque se cierre el formulario: hay que esperar. */}
      <button
        type="button"
        className={base.contorno}
        aria-disabled={enviando}
        onClick={() => {
          if (!enviando) alCancelar();
        }}
      >
        Regresar
      </button>
    </form>
  );
}

const Signo = ({ d }: { d: string }) => (
  <svg aria-hidden width="22" height="22" viewBox="0 0 20 20" fill="none">
    <path d={d} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

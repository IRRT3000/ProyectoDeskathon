import { useState, type FormEvent } from "react";
import { fechaLarga, horaCorta } from "@/components/evento/formato";
import { enfocar } from "@/components/mesa/enfocar";
import { Escena } from "@/components/mesa/escena";
import { enPalabras, sentados } from "@/components/mesa/gente";
import base from "@/components/mesa/hoja.module.css";
import { countGuests, type Answer, type Question, type QuestionField } from "@/lib/schema";
import type { Borrador } from "./api";
import { pasos } from "./pasos";
import {
  avisoDeFalta,
  OTRA,
  revisar,
  SIN_CONTESTAR,
  type Contestado,
  type Valor,
} from "./respuestas";
import css from "./crear.module.css";

const CONTROL: Record<QuestionField, { tipo: string; otra: string; ejemplo?: string }> = {
  title: { tipo: "text", otra: "Otro nombre", ejemplo: "Cumpleaños de Sofi" },
  date: { tipo: "date", otra: "Elegir otra fecha" },
  time: { tipo: "time", otra: "Elegir otra hora" },
  address: { tipo: "text", otra: "Otro lugar", ejemplo: "Nombre o dirección" },
};

// Fuera del componente a propósito: si fuera nueva en cada render, React la repetiría
// en cada letra y el aviso le quitaría el foco al campo. Sin preventScroll, porque el
// aviso queda abajo y hay que bajar a verlo.
const enfocarAviso = (aviso: HTMLParagraphElement | null) => aviso?.focus();

export function Preguntas({
  borrador,
  aviso,
  contestado,
  alContestar,
  alPublicar,
}: {
  borrador: Borrador;
  aviso?: string;
  contestado: Contestado;
  alContestar: (field: QuestionField, valor: Valor) => void;
  alPublicar: (respuestas: Answer[]) => void;
}) {
  const { event, guests, questions } = borrador;
  const [intento, setIntento] = useState(false);
  const { respuestas, faltan } = revisar(questions, contestado);

  const preguntaHora = questions.some((q) => q.field === "time");
  const fecha = event.date && fechaLarga(event.date);
  const cuando = fecha && event.time && !preguntaHora ? `${fecha}, ${horaCorta(event.time)}` : fecha;
  const { attending } = countGuests(guests);
  const acompanados = guests.some((g) => g.status === "si" && g.party_size > 1);
  const nombres = (status: "talvez" | "no") =>
    guests
      .filter((g) => g.status === status)
      .map((g) => g.name)
      .join(", ");
  const [talvez, no] = [nombres("talvez"), nombres("no")];

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (faltan.length) {
      setIntento(true);
      e.currentTarget.querySelector<HTMLInputElement>(`[data-campo="${faltan[0]}"] input`)?.focus();
      return;
    }
    alPublicar(respuestas);
  }

  const gente = sentados(guests);

  return (
    <>
      <Escena
        ambiente="dia"
        gente={gente}
        alto="38svh"
        etiqueta={gente.length ? `Ya están sentados: ${enPalabras(gente)}` : "La mesa, sin nadie"}
      />
      <div className={base.hoja}>
        <form className={base.columna} onSubmit={enviar} noValidate>
          <h1 ref={aviso ? undefined : enfocar} tabIndex={-1} className={base.tituloLargo}>
            {event.title ?? "Ya casi está tu evento"}
          </h1>
          <p className={css.resumen}>
            {cuando && `${cuando[0].toUpperCase()}${cuando.slice(1)}`.replace(/\.?$/, ". ")}
            {attending === 1 ? "Ya va 1" : `Ya van ${attending}`}
            {acompanados ? ", con acompañantes." : "."}
            {talvez && ` Tal vez: ${talvez}.`}
            {no && ` No puede: ${no}.`}
          </p>
          <div className={css.renglones}>
            {pasos(borrador.bitacora).map((paso) => (
              <p key={paso.agente}>
                <strong>{paso.agente}:</strong> {paso.detalle}
              </p>
            ))}
          </div>

          {questions.map((q) => (
            <Pregunta
              key={q.field}
              pregunta={q}
              valor={contestado[q.field] ?? SIN_CONTESTAR}
              falta={intento && faltan.includes(q.field)}
              alCambiar={(valor) => alContestar(q.field, valor)}
            />
          ))}

          <div className={`${base.pie} ${css.publicar}`}>
            <button type="submit" className={base.principal}>
              Publicar evento
            </button>
            <p
              ref={aviso ? enfocarAviso : undefined}
              tabIndex={-1}
              role="alert"
              className={base.falta}
            >
              {intento && faltan.length ? avisoDeFalta(faltan) : aviso}
            </p>
          </div>
        </form>
      </div>
    </>
  );
}

function Pregunta({
  pregunta,
  valor,
  falta,
  alCambiar,
}: {
  pregunta: Question;
  valor: Valor;
  falta: boolean;
  alCambiar: (valor: Valor) => void;
}) {
  const { field, text, suggestions } = pregunta;
  const { tipo, otra, ejemplo } = CONTROL[field];
  const id = `pregunta-${field}`;
  const conOpciones = suggestions.length > 0;
  const opciones = [...suggestions, { label: otra, value: OTRA }];

  return (
    <div className={css.pregunta} data-campo={field} data-falta={falta}>
      {conOpciones ? <h2 id={id}>{text}</h2> : <label htmlFor={`${id}-campo`}>{text}</label>}
      {conOpciones && (
        <div role="radiogroup" aria-labelledby={id} className={css.opciones}>
          {opciones.map((o) => (
            <label key={o.value} className={base.pastilla}>
              <input
                type="radio"
                name={id}
                checked={valor.opcion === o.value}
                onChange={() => alCambiar({ ...valor, opcion: o.value })}
              />
              {o.label}
            </label>
          ))}
        </div>
      )}
      {(!conOpciones || valor.opcion === OTRA) && (
        <input
          id={`${id}-campo`}
          className={base.campo}
          type={tipo}
          placeholder={ejemplo}
          maxLength={tipo === "text" ? (field === "title" ? 80 : 240) : undefined}
          aria-label={conOpciones ? otra : undefined}
          aria-invalid={falta}
          value={valor.escrito}
          onChange={(e) => alCambiar({ ...valor, escrito: e.target.value })}
        />
      )}
    </div>
  );
}

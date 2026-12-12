import { useEffect, useRef, useState, type FocusEvent, type FormEvent, type KeyboardEvent, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { fechaLarga, horaCorta, lugar } from "@/components/evento/formato";
import { fiestaPrevia } from "@/components/mesa/acomodo";
import { enfocar, irAlCampo } from "@/components/mesa/enfocar";
import { Escena } from "@/components/mesa/escena";
import { enPalabras, sentados } from "@/components/mesa/gente";
import base from "@/components/mesa/hoja.module.css";
import { countGuests, type Answer, type Question, type QuestionField } from "@/lib/schema";
import type { Borrador } from "./api";
import {
  avisoDeFalta,
  opcionesDe,
  OTRA,
  revisar,
  SIN_CONTESTAR,
  type Contestado,
  type Valor,
} from "./respuestas";
import css from "./crear.module.css";

/** `otra` abre el campo y `letrero` va arriba de él. */
const CONTROL: Record<
  QuestionField,
  { tipo: string; otra: string; letrero: string; ejemplo?: string }
> = {
  title: { tipo: "text", otra: "Otro nombre", letrero: "¿Cómo se llama el evento?", ejemplo: "Cumpleaños de Sofi" },
  date: { tipo: "date", otra: "Elegir otra fecha", letrero: "¿Qué día es?" },
  time: { tipo: "time", otra: "Elegir otra hora", letrero: "¿A qué hora empieza?" },
  address: { tipo: "text", otra: "Otro lugar", letrero: "¿En dónde es?", ejemplo: "Nombre o dirección" },
};

const idCampo = (field: QuestionField) => `pregunta-${field}-campo`;

// Fuera del componente a propósito: si fuera nueva en cada render, React la repetiría
// en cada letra y el aviso le quitaría el foco al campo. Sin preventScroll, porque el
// aviso queda abajo y hay que bajar a verlo.
const enfocarAviso = (aviso: HTMLParagraphElement | null) => aviso?.focus();

/** Baja hasta "Publicar evento" sin moverle el foco a nadie. */
function bajarA(boton: HTMLElement | null) {
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Un cuadro después: si se estaba cerrando el teclado, ya cambió el alto de la pantalla.
  requestAnimationFrame(() => boton?.scrollIntoView({ block: "center", behavior: quieto ? "auto" : "smooth" }));
}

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
  /** Las que cambiaron desde que tocó "Publicar": su aviso ya no se enseña. */
  const [tocadas, setTocadas] = useState<QuestionField[]>([]);
  const { respuestas, faltan } = revisar(questions, contestado);
  const conAviso = intento ? faltan.filter((field) => !tocadas.includes(field)) : [];
  const completo = faltan.length === 0;
  const publicar = useRef<HTMLButtonElement>(null);
  /** Ya bajó a "Publicar" desde que se completó: no lo repite en cada cambio. */
  const yaBajo = useRef(completo);
  /** Eligió una opción: falta ver, con lo nuevo ya guardado, si con eso quedó todo. */
  const eligio = useRef(false);

  function bajarSiQuedo() {
    if (!completo || yaBajo.current) return;
    yaBajo.current = true;
    bajarA(publicar.current);
  }

  useEffect(() => {
    if (!completo) yaBajo.current = false;
    if (!eligio.current) return;
    eligio.current = false;
    bajarSiQuedo();
  });

  const preguntaHora = questions.some((q) => q.field === "time");
  const fecha = event.date && fechaLarga(event.date);
  // Si todavía se pregunta dónde es, el resumen no lo da por hecho.
  const preguntaLugar = questions.some((q) => q.field === "address");
  const donde = preguntaLugar
    ? null
    : event.address?.trim()
      ? lugar(event.place_name, event.address).nombre
      : event.place_name?.trim();
  const cuando = fecha && event.time && !preguntaHora ? `${fecha}, ${horaCorta(event.time)}` : fecha;
  const { attending } = countGuests(guests);
  const acompanados = guests.some((g) => g.status === "si" && g.party_size > 1);
  const van =
    attending > 0 &&
    `${attending === 1 ? "Ya va 1" : `Ya van ${attending}`}${acompanados ? ", con acompañantes." : "."}`;
  const nombres = (status: "talvez" | "no") =>
    guests
      .filter((g) => g.status === status)
      .map((g) => g.name)
      .join(", ");
  const [talvez, no] = [nombres("talvez"), nombres("no")];
  // Si todavía no va nadie, no se dice "Ya van 0".
  const resumen = [
    cuando && `${cuando[0].toUpperCase()}${cuando.slice(1)}`.replace(/\.?$/, "."),
    donde && donde.replace(/\.?$/, "."),
    van,
    talvez && `Tal vez: ${talvez}.`,
    no && `No puede: ${no}.`,
  ]
    .filter(Boolean)
    .join(" ");

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (faltan.length) {
      setIntento(true);
      setTocadas([]);
      irAlCampo(
        document.getElementById(idCampo(faltan[0])) ??
          e.currentTarget.querySelector<HTMLInputElement>(`[data-campo="${faltan[0]}"] input`),
      );
      return;
    }
    alPublicar(respuestas);
  }

  /** "Listo" en el teclado lo cierra y enseña lo que falta. Publicar es solo con el botón. */
  function alTeclear(e: KeyboardEvent<HTMLFormElement>) {
    if (e.key !== "Enter") return;
    const campo = e.target instanceof HTMLInputElement ? e.target : null;
    // Dejar la tecla apretada tampoco publica.
    if (campo || e.repeat) e.preventDefault();
    if (!campo || e.repeat || e.nativeEvent.isComposing) return;
    const estoy = campo.closest("[data-campo]")?.getAttribute("data-campo");
    const sigue = faltan.find((field) => field !== estoy);
    if (!sigue && faltan.length) return;
    irAlCampo(
      e.currentTarget.querySelector<HTMLElement>(sigue ? `[data-campo="${sigue}"] input` : "[type=submit]"),
    );
  }

  const gente = sentados(guests);
  const fiesta = fiestaPrevia(event.title, event.description);

  return (
    <>
      <Escena
        ambiente={fiesta.ambiente}
        comida={fiesta.comida}
        gente={gente}
        alto="38svh"
        etiqueta={gente.length ? `Ya están sentados: ${enPalabras(gente)}` : "La mesa, sin nadie"}
      />
      <div className={base.hoja}>
        <form className={base.columna} onSubmit={enviar} onKeyDown={alTeclear} noValidate>
          <h1 ref={aviso ? undefined : enfocar} tabIndex={-1} className={base.tituloLargo}>
            {event.title ?? "Ya casi está tu evento"}
          </h1>
          {resumen && <p className={css.resumen}>{resumen}</p>}
          {questions.length > 0 && (
            <p className={css.necesita}>
              Para terminar necesito {questions.length === 1 ? "1 cosa" : `${questions.length} cosas`}:
            </p>
          )}

          {questions.map((q) => (
            <Pregunta
              key={q.field}
              pregunta={q}
              valor={contestado[q.field] ?? SIN_CONTESTAR}
              falta={conAviso.includes(q.field)}
              alElegir={() => (eligio.current = true)}
              alSalir={bajarSiQuedo}
              alCambiar={(valor) => {
                setTocadas((ya) => (ya.includes(q.field) ? ya : [...ya, q.field]));
                alContestar(q.field, valor);
              }}
            />
          ))}

          <div className={css.publicar}>
            <button ref={publicar} type="submit" className={base.principal}>
              Publicar evento
            </button>
            <p
              ref={aviso ? enfocarAviso : undefined}
              tabIndex={-1}
              role="alert"
              className={base.falta}
            >
              {intento && faltan.length ? null : aviso}
            </p>
            {/* Cada pregunta enseña lo suyo; quien no ve la pantalla lo oye todo junto. */}
            <p role="alert" className="sr-only">
              {conAviso.length ? avisoDeFalta(conAviso) : null}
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
  alElegir,
  alSalir,
}: {
  pregunta: Question;
  valor: Valor;
  falta: boolean;
  alCambiar: (valor: Valor) => void;
  /** Tocó una opción (no "Elegir otra"): puede ser la última que faltaba. */
  alElegir: () => void;
  /** Dejó el campo sin pasar a otro botón o campo. */
  alSalir: () => void;
}) {
  const { field, text } = pregunta;
  const suggestions = opcionesDe(pregunta);
  const { tipo, otra, letrero, ejemplo } = CONTROL[field];
  const id = `pregunta-${field}`;
  const conOpciones = suggestions.length > 0;
  const opciones = [...suggestions, { label: otra, value: OTRA }];
  const campo = useRef<HTMLInputElement>(null);
  /** Eligió "Elegir otra hora": lo que falta es el campo, no una opción. */
  const enOtra = conOpciones && valor.opcion === OTRA;
  const aviso = falta && (
    <p id={`${id}-falta`} className={base.falta}>
      {avisoDeFalta([field])}
    </p>
  );

  /** Un toque en "Elegir otra hora" abre de una vez el reloj. Con las flechas del teclado, no. */
  function abrirCampo(e: MouseEvent) {
    if (!e.detail) return;
    flushSync(() => alCambiar({ ...valor, opcion: OTRA }));
    irAlCampo(campo.current);
    if (tipo === "text") return;
    try {
      campo.current?.showPicker();
    } catch {
      // Navegadores viejos: el campo ya quedó listo para tocarlo.
    }
  }

  return (
    <div className={css.pregunta} data-campo={field} data-falta={falta && !enOtra}>
      {conOpciones ? <h2 id={id}>{text}</h2> : <label htmlFor={idCampo(field)}>{text}</label>}
      {!enOtra && aviso}
      {conOpciones && (
        <div role="radiogroup" aria-labelledby={id} className={css.opciones}>
          {opciones.map((o) => (
            <label key={o.value} className={base.pastilla}>
              <input
                type="radio"
                name={id}
                checked={valor.opcion === o.value}
                onChange={() => {
                  if (o.value !== OTRA) alElegir();
                  alCambiar({ ...valor, opcion: o.value });
                }}
                onClick={o.value === OTRA ? abrirCampo : undefined}
                aria-describedby={falta && !enOtra ? `${id}-falta` : undefined}
              />
              {o.label}
            </label>
          ))}
        </div>
      )}
      {enOtra && (
        <label htmlFor={idCampo(field)} className={css.letrero}>
          {letrero}
        </label>
      )}
      {enOtra && aviso}
      {(!conOpciones || enOtra) && (
        <input
          ref={campo}
          id={idCampo(field)}
          className={base.campo}
          type={tipo}
          placeholder={ejemplo}
          enterKeyHint="done"
          maxLength={tipo === "text" ? (field === "title" ? 80 : 240) : undefined}
          aria-describedby={falta ? `${id}-falta` : undefined}
          aria-invalid={falta}
          value={valor.escrito}
          onChange={(e) => alCambiar({ ...valor, escrito: e.target.value })}
          onBlur={(e: FocusEvent<HTMLInputElement>) => {
            // Si se fue a otro campo o al botón, no se le mueve la pantalla.
            if (!e.relatedTarget) alSalir();
          }}
        />
      )}
    </div>
  );
}

"use client";

import { useRef } from "react";
import base from "@/components/mesa/hoja.module.css";
import css from "./privacidad.module.css";

/** Lo que dice la hoja. Si cambia, el README debe decir lo mismo. */
export const AVISO = [
  ["Tu captura.", "La leemos una vez y la descartamos. No se guarda."],
  ["Tu nota de voz.", "Gemini la pasa a texto y no se guarda."],
  [
    "Lo que guardamos.",
    "Los datos del evento y, de cada invitado, su nombre, su respuesta y cuántos van. No guardamos teléfonos.",
  ],
  [
    "Quién más lo ve.",
    "Claude (Anthropic) y, si falla, Gemini (Google). Quien tenga tu enlace de panel ve la lista. La invitación pública no muestra nombres, salvo en «Quién lleva qué».",
  ],
  [
    "El clima.",
    "La invitación le pregunta el pronóstico a Open-Meteo con el nombre de la ciudad, nunca con la calle.",
  ],
  [
    "Tú decides.",
    "Sube chats de gente que no tenga problema con eso. Para borrar un evento, pídeselo a quien lo organizó.",
  ],
  ["Es un proyecto de hackathon.", "Úsalo con datos de ejemplo."],
] as const;

/** La línea de abajo del inicio y de «Escribe el plan», con su hoja «Cómo cuidamos tus datos». */
export function Privacidad({ conCuenta = true }: { conCuenta?: boolean }) {
  const hoja = useRef<HTMLDialogElement>(null);
  const enlace = useRef<HTMLButtonElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);

  return (
    <>
      <p className={css.nota}>
        {conCuenta && "No necesitas cuenta. "}La captura no se guarda. La IA (Claude, y a veces Gemini) lee
        los nombres para armar tu lista.{" "}
        <button
          ref={enlace}
          type="button"
          className={css.abrir}
          aria-haspopup="dialog"
          onClick={() => {
            hoja.current?.showModal();
            // Que empiece arriba, en el título, y no en el botón de abajo.
            titulo.current?.focus();
          }}
        >
          Cómo cuidamos tus datos
        </button>
      </p>
      <dialog
        ref={hoja}
        className={css.hoja}
        aria-labelledby="privacidad-titulo"
        // Al cerrar (con «Entendido», Esc o Atrás), el foco vuelve al enlace.
        onClose={() => enlace.current?.focus()}
        onClick={(e) => {
          // Tocar fuera de la hoja también la cierra.
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className={css.dentro}>
          <h2 ref={titulo} id="privacidad-titulo" tabIndex={-1} className={css.titulo}>
            Cómo cuidamos tus datos
          </h2>
          {AVISO.map(([tema, texto]) => (
            <p key={tema} className={css.parrafo}>
              <strong>{tema}</strong> {texto}
            </p>
          ))}
          {/* Sin <form method="dialog">: en «Escribe el plan» quedaría un formulario dentro de otro. */}
          <button
            type="button"
            className={`${base.principal} ${css.listo}`}
            onClick={() => hoja.current?.close()}
          >
            Entendido
          </button>
        </div>
      </dialog>
    </>
  );
}

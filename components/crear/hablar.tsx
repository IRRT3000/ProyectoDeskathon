"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { enfocar } from "@/components/mesa/enfocar";
import base from "@/components/mesa/hoja.module.css";
import { MAX_UPLOAD_BYTES } from "@/lib/schema";
import { Icono } from "./iconos";
import {
  DICTADO_NO_DISPONIBLE,
  dictadoDelNavegador,
  formatoDeGrabacion,
  juntarDictado,
  leerResultados,
  puedeGrabar,
  reloj,
  type Dictado,
} from "./voz";
import crear from "./crear.module.css";
import css from "./voz.module.css";

/** Una nota de voz más larga se corta sola. */
const MAXIMO_SEGUNDOS = 60;
/** Menos que esto es un toque sin querer, no una nota. */
const MINIMO_SEGUNDOS = 1;
const BARRAS = 22;

type Modo = "dictando" | "revisar" | "grabando" | "sordo";

/** Si no se oyó nada, el teclado sigue en la salida: "Escribirlo". */
const enfocarBoton = (boton: HTMLButtonElement | null) => boton?.focus({ preventScroll: true });

/**
 * Contar el plan con la voz. Si el celular sabe dictar, las palabras salen en vivo y se envían
 * como texto. Si no, se graba la nota y el servidor la pasa a texto.
 */
export function Voz({
  texto,
  alCambiarTexto,
  alEnviarTexto,
  alEnviarAudio,
  alEscribir,
  alRegresar,
}: {
  texto: string;
  alCambiarTexto: (texto: string) => void;
  alEnviarTexto: () => void;
  alEnviarAudio: (audio: Blob) => void;
  alEscribir: () => void;
  alRegresar: () => void;
}) {
  const [modo, setModo] = useState<Modo>(() => (dictadoDelNavegador() ? "dictando" : "grabando"));
  const [segundos, setSegundos] = useState(0);
  const [intento, setIntento] = useState(0);
  const barras = useRef<HTMLSpanElement[]>([]);
  /** Lo que hay que hacer para callar el micrófono. Devuelve la grabación si la hubo. */
  const terminar = useRef<(enviar: boolean) => void>(() => {});
  const dicho = useRef(texto);
  // El dictado avisa por eventos: así siempre ve el texto de este momento.
  const cambiarTexto = useRef(alCambiarTexto);
  const enviarAudio = useRef(alEnviarAudio);
  useEffect(() => {
    cambiarTexto.current = alCambiarTexto;
    enviarAudio.current = alEnviarAudio;
  });

  const escuchando = modo === "dictando" || modo === "grabando";
  /** Cuándo apareció "Crear evento": un doble toque en "Listo" no debe enviarlo sin revisar. */
  const revisarDesde = useRef(0);
  useEffect(() => {
    if (modo === "revisar") revisarDesde.current = performance.now();
  }, [modo]);

  useEffect(() => {
    const oido = {
      dicho,
      cambiarTexto,
      enviarAudio,
      terminar,
      barras,
      setModo,
      setSegundos,
    };
    if (modo === "dictando") return dictar(oido);
    if (modo === "grabando") return grabar(oido);
    // `intento` vuelve a empezar después de "Intentar otra vez".
  }, [modo, intento]);

  function otraVez() {
    dicho.current = texto;
    setModo(dictadoDelNavegador() ? "dictando" : "grabando");
    setIntento((n) => n + 1);
  }

  const dictando = modo === "dictando" || modo === "revisar";

  return (
    <div className={`${base.columna} ${crear.escribir} ${css.voz}`}>
      <p className={crear.nombre}>EVENTO.AI</p>
      <h1 ref={enfocar} tabIndex={-1} className={base.tituloLargo}>
        Dime el plan
      </h1>
      {modo === "grabando" && (
        <p className={crear.entrada}>Qué van a hacer, cuándo, dónde y quién ya dijo que sí.</p>
      )}

      {modo === "sordo" ? (
        <>
          <div className={css.mudo} aria-hidden>
            <Icono nombre="sinMicrofono" />
          </div>
          <p role="alert" className={css.aviso}>
            No te pude escuchar. ¿Lo escribes?
          </p>
          <div className={css.abajo}>
            <button
              ref={enfocarBoton}
              type="button"
              className={base.principal}
              onClick={alEscribir}
            >
              <Icono nombre="lapiz" />
              Escribirlo
            </button>
            <button type="button" className={base.contorno} onClick={otraVez}>
              Intentar otra vez
            </button>
          </div>
        </>
      ) : (
        <>
          {modo === "grabando" ? (
            <>
              <div className={css.barras} aria-hidden>
                {Array.from({ length: BARRAS }, (_, i) => (
                  <span
                    key={i}
                    ref={(b) => {
                      if (b) barras.current[i] = b;
                    }}
                  />
                ))}
              </div>
              <p className={css.reloj}>
                <span>{reloj(segundos)}</span> <small>de {reloj(MAXIMO_SEGUNDOS)}</small>
              </p>
            </>
          ) : (
            <div className={css.mic} data-oyendo={escuchando || undefined} aria-hidden>
              <span />
              <span />
              <span />
              <div>
                <Icono nombre="microfono" />
              </div>
            </div>
          )}
          <p className={css.estado} role="status">
            {escuchando && <span className={css.punto} />}
            {modo === "grabando"
              ? "Grabando"
              : escuchando
                ? "Te estoy escuchando"
                : "Revisa y corrige si hace falta"}
          </p>
          {dictando && (
            <>
              <label htmlFor="dictado" className={css.oculto}>
                Lo que dijiste
              </label>
              <textarea
                id="dictado"
                className={`${base.campo} ${crear.texto}`}
                rows={5}
                placeholder="Carne asada el sábado 19 a las 5 en el parque…"
                value={texto}
                onChange={(e) => {
                  dicho.current = e.target.value;
                  alCambiarTexto(e.target.value);
                  // Si se pone a corregir, ya terminó de hablar.
                  if (modo === "dictando") terminar.current(false);
                }}
              />
            </>
          )}
          <div className={css.abajo}>
            {modo === "revisar" ? (
              <button
                type="button"
                className={base.principal}
                onClick={() => {
                  if (performance.now() - revisarDesde.current > 400) alEnviarTexto();
                }}
              >
                Crear evento
              </button>
            ) : (
              <button
                type="button"
                className={base.principal}
                onClick={() => terminar.current(true)}
              >
                {modo === "grabando" ? "Listo, enviar" : "Listo"}
              </button>
            )}
            <button
              type="button"
              className={base.contorno}
              onClick={() => {
                terminar.current(false);
                alRegresar();
              }}
            >
              {modo === "grabando" ? "Cancelar" : "Regresar"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** Lo que el micrófono necesita de la pantalla. */
type Oido = {
  dicho: RefObject<string>;
  cambiarTexto: RefObject<(texto: string) => void>;
  enviarAudio: RefObject<(audio: Blob) => void>;
  terminar: RefObject<(enviar: boolean) => void>;
  barras: RefObject<HTMLSpanElement[]>;
  setModo: (modo: Modo) => void;
  setSegundos: (segundos: number) => void;
};

/** El dictado del navegador. Si se corta solo pero seguía hablando, se reanuda. */
function dictar({ dicho, cambiarTexto, terminar, setModo }: Oido): () => void {
  const Dictador = dictadoDelNavegador();
  if (!Dictador) {
    setModo(puedeGrabar() ? "grabando" : "sordo");
    return () => {};
  }
  let vivo = true;
  let actual: Dictado | null = null;
  let antes = dicho.current;
  let oyoAlgo = false;

  const empezar = () => {
    oyoAlgo = false;
    const d = new Dictador();
    actual = d;
    d.lang = "es-MX";
    // Una frase por vuelta: en modo continuo, Chrome en Android repite lo ya dicho.
    // Las pausas no lo cortan porque `onend` vuelve a empezar.
    d.continuous = false;
    d.interimResults = true;
    d.onresult = (e) => {
      const { seguro, aMedias } = leerResultados(e.results);
      if (seguro || aMedias) oyoAlgo = true;
      dicho.current = juntarDictado(antes, seguro, aMedias);
      cambiarTexto.current(dicho.current);
    };
    d.onerror = (e) => {
      if (!vivo || e.error === "aborted" || e.error === "no-speech") return;
      vivo = false;
      // Lo que ya se dictó no se tira: se queda para revisarlo.
      if (dicho.current.trim()) setModo("revisar");
      else setModo(DICTADO_NO_DISPONIBLE.has(e.error) && puedeGrabar() ? "grabando" : "sordo");
    };
    d.onend = () => {
      if (!vivo) return;
      if (oyoAlgo) {
        // Android corta el dictado en cada pausa: se sigue escuchando donde iba.
        antes = dicho.current;
        try {
          empezar();
          return;
        } catch {}
      }
      vivo = false;
      setModo(dicho.current.trim() ? "revisar" : "sordo");
    };
    d.start();
  };

  try {
    empezar();
  } catch {
    vivo = false;
    setModo(puedeGrabar() ? "grabando" : "sordo");
  }
  terminar.current = () => {
    vivo = false;
    actual?.stop();
    setModo(dicho.current.trim() ? "revisar" : "sordo");
  };
  return () => {
    vivo = false;
    actual?.abort();
  };
}

/** La nota de voz, para los celulares que no saben dictar. */
function grabar({ enviarAudio, terminar, barras, setModo, setSegundos }: Oido): () => void {
  let vivo = true;
  let microfono: MediaStream | null = null;
  let grabadora: MediaRecorder | null = null;
  let oido: AudioContext | null = null;
  let cuadro = 0;
  let tic = 0;
  let empezo = 0;
  let enviar = false;
  const pedazos: Blob[] = [];

  const callar = () => {
    cancelAnimationFrame(cuadro);
    clearInterval(tic);
    microfono?.getTracks().forEach((t) => t.stop());
    void oido?.close().catch(() => {});
  };

  setSegundos(0);
  navigator.mediaDevices
    .getUserMedia({ audio: true })
    .then((stream) => {
      microfono = stream;
      if (!vivo) return callar();
      const formato = formatoDeGrabacion();
      grabadora = new MediaRecorder(stream, formato ? { mimeType: formato } : undefined);
      grabadora.ondataavailable = (e) => e.data.size && pedazos.push(e.data);
      grabadora.onerror = () => {
        callar();
        if (!vivo) return;
        vivo = false;
        setModo("sordo");
      };
      grabadora.onstop = () => {
        callar();
        if (!vivo) return;
        vivo = false;
        // Se detuvo sola (una llamada, otra app tomó el micrófono): no se queda congelada.
        if (!enviar) return setModo("sordo");
        const nota = new Blob(pedazos, {
          type: grabadora?.mimeType || formato || "audio/webm",
        });
        const duro = (performance.now() - empezo) / 1000;
        if (duro < MINIMO_SEGUNDOS || nota.size < 1000 || nota.size > MAX_UPLOAD_BYTES) {
          setModo("sordo");
        } else {
          enviarAudio.current(nota);
        }
      };
      grabadora.start(250);
      empezo = performance.now();
      tic = window.setInterval(() => {
        const s = (performance.now() - empezo) / 1000;
        setSegundos(s);
        if (s >= MAXIMO_SEGUNDOS) terminar.current(true);
      }, 250);
      moverBarras(stream);
    })
    .catch(() => {
      callar();
      if (vivo) setModo("sordo");
    });

  /** Las barras suben y bajan con la voz. */
  function moverBarras(stream: MediaStream) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      oido = new AudioContext();
      const analizador = oido.createAnalyser();
      // 256: cada barra cubre unos 190 Hz, justo donde está la voz.
      analizador.fftSize = 256;
      oido.createMediaStreamSource(stream).connect(analizador);
      const datos = new Uint8Array(analizador.frequencyBinCount);
      const dibujar = () => {
        analizador.getByteFrequencyData(datos);
        barras.current.forEach((b, i) => {
          // Las graves al centro y las agudas a las orillas: la onda crece desde en medio.
          const v = datos[1 + Math.round(Math.abs(i - (BARRAS - 1) / 2))] / 255;
          b.style.transform = `scaleY(${0.15 + v * 0.85})`;
        });
        cuadro = requestAnimationFrame(dibujar);
      };
      dibujar();
    } catch {}
  }

  terminar.current = (conEnvio) => {
    enviar = conEnvio;
    if (grabadora && grabadora.state !== "inactive") return grabadora.stop();
    // Todavía no empezaba (esperaba el permiso): ya no se va a grabar.
    callar();
    if (vivo && conEnvio) setModo("sordo");
    vivo = false;
  };
  return () => {
    enviar = false;
    vivo = false;
    if (grabadora && grabadora.state !== "inactive") grabadora.stop();
    callar();
  };
}

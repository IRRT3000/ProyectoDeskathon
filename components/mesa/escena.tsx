"use client";

/* eslint-disable @next/next/no-img-element -- Las imágenes ya vienen en su tamaño y en webp. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { acomodar, type Ambiente, type Comida, type Asiento, type Familia } from "./acomodo";
import { Luz } from "./luz";
import { capaDe, esperaDe, fichaDe, fichaTuDe, fotoDe, lugarDe } from "./lugar";
import medidas from "./medidas.json";
import css from "./escena.module.css";

type Punto = readonly number[];
type Medidas = Record<string, number[]>;

const [CENTRO_X, CENTRO_Y, ANCHO, ALTO] = medidas.camara;
const CUADROS = 12;
/** Cuánto se alcanza a ver, en metros: hasta la cuarta fila o hasta la quinta. */
const ARRIBA = { corta: 2.66, larga: 3.12 };

const enX = (x: number) => `${(((x - CENTRO_X) / ANCHO + 0.5) * 100).toFixed(3)}%`;
const enY = (y: number) => `${((0.5 - (y - CENTRO_Y) / ALTO) * 100).toFixed(3)}%`;

/**
 * La mesa en 3D. Son fotos hechas con arte/mesa-3d que aquí solo se acomodan y se mueven.
 * Los movimientos son de CSS, así que la escena siempre termina bien aunque algo los corte.
 */
export function Escena({
  ambiente,
  comida = "",
  gente,
  tu = "nadie",
  entrada,
  celebrar,
  alto,
  etiqueta,
  children,
}: {
  ambiente: Ambiente;
  comida?: Comida;
  /** Cuántos son, o las familias si se conocen los nombres. */
  gente: number | Familia[];
  /** Tu silla: te espera, la dejaste en "tal vez", ya la ocupas, o no está. */
  tu?: "libre" | "talvez" | "sentado" | "nadie";
  /** "camara": se aleja hasta tu silla. "sentarse": llegan uno por uno. "oculta": otro los mueve. */
  entrada?: "camara" | "sentarse" | "oculta";
  /**
   * Acabas de apartar tu lugar: la silla entra, llega tu plato y la mesa brinca.
   * Dice cuántos había antes; quien pase de ahí viene contigo y también llega.
   */
  celebrar?: number;
  /** Alto de pantalla que puede ocupar; la mesa se encoge para caber. */
  alto: string;
  etiqueta: string;
  children?: ReactNode;
}) {
  const raiz = useRef<HTMLDivElement>(null);
  const familias = typeof gente === "number" ? [{ cuantos: gente }] : gente;
  const { asientos, fichas, resto, filas } = acomodar(familias);
  const lista = useImagenesListas(raiz, asientos.length);
  const celebra = celebrar !== undefined;
  // Si la cuenta sube con la página abierta, solo se sientan los que llegaron.
  const [habia, setHabia] = useState({ total: asientos.length, desde: asientos.length });
  if (habia.total !== asientos.length || (celebra && habia.desde !== asientos.length)) {
    setHabia({
      total: asientos.length,
      desde: celebra ? asientos.length : Math.min(habia.total, asientos.length),
    });
  }
  const llega = (orden: number) =>
    celebra && orden >= celebrar ? css.nueva : orden >= habia.desde ? css.recien : "";
  const turno = (orden: number) => (celebra ? Math.max(0, orden - celebrar) : orden);
  const arriba = filas > 4 ? ARRIBA.larga : ARRIBA.corta;
  const abajo = tu === "nadie" ? 0.02 : -0.31;

  const piezas: Medidas = medidas.piezas[ambiente];
  const lugar = lugarDe(ambiente);
  const { platos, platoTu } = lugar;
  // Sin mesa, la cámara se aleja desde lo que pasa al centro (en la cancha, el balón que patean).
  const desde = platos
    ? undefined
    : `${(((lugar.centro[0] - CENTRO_X) / ANCHO + 0.5) * 100).toFixed(2)}% ${((0.5 - (lugar.centro[1] - CENTRO_Y) / ALTO) * 100).toFixed(2)}%`;
  const carpeta = `/mesa/${ambiente}`;
  const caja = (pieza: string, [x, y]: Punto): CSSProperties => {
    const [dx, dy, w, h] = piezas[pieza];
    return {
      left: enX(x + dx),
      top: enY(y + dy),
      width: `${(w / ANCHO) * 100}%`,
      height: `${(h / ALTO) * 100}%`,
    };
  };
  const foto = (
    pieza: string,
    punto: Punto,
    clase?: string,
    estilo?: CSSProperties,
    datos?: Record<`data-${string}`, string | number>,
  ) => (
    <img
      {...datos}
      key={`${pieza}-${punto.join()}`}
      src={`${carpeta}/${pieza}.webp`}
      alt=""
      className={clase}
      style={{ ...caja(pieza, punto), ...estilo }}
    />
  );
  /** Para que la portada encuentre a cada familia cuando llega su mensaje. */
  const senas = (a: Asiento, pieza: string) => ({
    "data-pieza": pieza,
    "data-familia": a.familia,
    "data-lugar": a.orden - asientos.findIndex((b) => b.familia === a.familia),
    "data-lado": a.lado === "izq" ? -1 : 1,
  });
  const esperandote = tu === "libre" || tu === "talvez";
  // Solo la página del evento, la que entra con la cámara, puede sentarte.
  const porSentarte = esperandote && entrada === "camara";

  return (
    <div
      ref={raiz}
      role="img"
      aria-label={etiqueta}
      className={css.escena}
      data-ambiente={ambiente}
      data-entrada={entrada}
      data-lista={lista}
      data-celebrar={celebra || undefined}
      style={
        { "--alto": alto, "--ver": arriba - abajo, "--arriba": arriba } as CSSProperties
      }
    >
      <div className={css.mundo} style={{ transformOrigin: desde }} aria-hidden>
        <img
          src={`${carpeta}/fondo${comida}.webp`}
          alt=""
          fetchPriority="high"
          className={css.fondo}
        />

        {platos &&
          asientos.map((a) =>
            foto(
              `plato-${a.lado}${comida}`,
              platos[a.lado][a.fila],
              `${css.plato} ${llega(a.orden)}`,
              { "--i": turno(a.orden) } as CSSProperties,
              senas(a, "plato"),
            ),
          )}
        {platoTu && tu === "libre" && foto("plato-tu-vacio", platoTu)}
        {platoTu && tu === "sentado" && foto(`plato-tu${comida}`, platoTu, css.miPlato)}

        {asientos.map((a) =>
          foto(
            fotoDe(piezas, a.personaje, a.lado, a.fila),
            lugar.sitios[a.lado][a.fila],
            `${css.persona} ${llega(a.orden)}`,
            {
              "--i": turno(a.orden),
              "--fila": a.fila,
              "--de": a.lado === "izq" ? -1 : 1,
              zIndex: capaDe(lugar, a.lado, a.fila),
            } as CSSProperties,
            senas(a, "persona"),
          ),
        )}

        {esperandote && foto("silla", lugar.tu, css.silla)}
        {(porSentarte || celebra) && (
          <div
            className={css.giro}
            style={{
              ...caja("silla", lugar.tu),
              backgroundImage: `url(${carpeta}/silla-giro.webp)`,
              backgroundSize: `${CUADROS * 100}% 100%`,
            }}
          />
        )}
        {tu === "sentado" && foto("tu", lugar.tu, css.tu)}
        {/* Se piden desde antes para que no aparezcan a medias al tocar el botón. */}
        {porSentarte &&
          [...(platoTu ? [`plato-tu${comida}`] : []), "tu"].map((p) => (
            <img key={p} src={`${carpeta}/${p}.webp`} alt="" loading="eager" className={css.previa} />
          ))}

        <Luz ambiente={ambiente} humo={!comida} centro={[lugar.centro[0] - CENTRO_X, arriba - lugar.centro[1]]} />

        {fichas.map((f) => {
          const [x, y] = fichaDe(lugar, f.lado, f.fila);
          return (
            <span
              key={f.familia}
              data-ficha={f.familia}
              className={css.ficha}
              style={
                {
                  left: enX(x),
                  top: enY(y),
                  "--i": asientos.find((a) => a.familia === f.familia)?.orden,
                } as CSSProperties
              }
            >
              <span>{f.nombre}</span>
              {f.cuantos > 1 && <b>({f.cuantos})</b>}
            </span>
          );
        })}
        {resto > 0 && (
          <span
            className={`${css.ficha} ${css.resto}`}
            style={
              lugar.banca
                ? { left: enX(lugar.banca[0]), top: enY(lugar.banca[1]) }
                : { left: enX(fichas.length ? 0.1 : 0.28), top: enY(fichas.length ? 0.2 : 2.86) }
            }
          >
            <span>
              y {resto} más{lugar.banca && " en la banca"}
            </span>
          </span>
        )}
        {tu !== "nadie" && (
          <span
            key={tu}
            className={`${css.ficha} ${css.mia}`}
            style={
              tu === "sentado"
                ? { left: enX(fichaTuDe(lugar)[0]), top: enY(fichaTuDe(lugar)[1]) }
                : { left: enX(esperaDe(lugar)[0]), top: enY(esperaDe(lugar)[1]), translate: "0 -50%" }
            }
          >
            <span>{{ libre: "Tu lugar", talvez: "Tal vez", sentado: "Tú" }[tu]}</span>
          </span>
        )}
      </div>
      {celebra && ambiente === "noche" && <Confeti />}
      {children}
    </div>
  );
}

/** Nada se mueve hasta que las fotos están completas, para que nadie aparezca a medias. */
function useImagenesListas(raiz: RefObject<HTMLDivElement | null>, cuantos: number) {
  const [listaPara, setListaPara] = useState<number | null>(null);
  useEffect(() => {
    let vivo = true;
    const fotos = [...(raiz.current?.querySelectorAll("img") ?? [])];
    void Promise.race([
      Promise.allSettled(fotos.map((f) => f.decode())),
      // Con mala señal, más vale moverse que quedarse congelado.
      new Promise((listo) => setTimeout(listo, 4000)),
    ]).then(() => {
      if (vivo) setListaPara(cuantos);
    });
    return () => {
      vivo = false;
    };
  }, [raiz, cuantos]);
  return listaPara === cuantos;
}

const COLORES = ["#FFC42E", "#EE4B7F", "#37B7C9", "#FFF3DF"];

function Confeti() {
  return (
    <div className={css.confeti} aria-hidden>
      {Array.from({ length: 34 }, (_, i) => {
        // Parece azar, pero siempre cae igual.
        const azar = (n: number) => Math.abs((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1);
        return (
          <i
            key={i}
            style={
              {
                background: COLORES[i % COLORES.length],
                "--x": `${((azar(1) - 0.5) * 400).toFixed(0)}px`,
                "--y": `${(-150 - azar(2) * 230).toFixed(0)}px`,
                "--t": `${(1.5 + azar(3) * 0.7).toFixed(2)}s`,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

"use client";

/* eslint-disable @next/next/no-img-element -- Las imágenes ya vienen en su tamaño y en webp. */
import { useEffect, useEffectEvent, useLayoutEffect, useRef, type CSSProperties } from "react";
import { corto, type Ambiente, type Asiento, type Comida, type Fiesta } from "@/components/mesa/acomodo";
import { Luz } from "@/components/mesa/luz";
import medidas from "@/components/mesa/medidas.json";
import { capaDe, esperaDe, fichaDe, fotoDe, lugarDe } from "@/components/mesa/lugar";
import type { Guest } from "@/lib/schema";
import { Palomita } from "./iconos";
import { ENTRE_PLATOS, sillaDe, tiempos, type Mesa } from "./mesa";
import { mover, quieto } from "./movimiento";
import { confirmo, duda, falta } from "./textos";
import css from "./mesa-panel.module.css";

const [CENTRO_X, CENTRO_Y, ANCHO, ALTO] = medidas.camara;
const enX = (x: number) => `${(((x - CENTRO_X) / ANCHO + 0.5) * 100).toFixed(3)}%`;
const enY = (y: number) => `${((0.5 - (y - CENTRO_Y) / ALTO) * 100).toFixed(3)}%`;

type Punto = readonly number[];

/** Las fotos de quien llega, para que nadie aparezca a medias. */
export function fotosNuevas({ acomodo, nuevos, servidos }: Mesa, { ambiente, comida }: Fiesta) {
  const carpeta = `/mesa/${ambiente}`;
  const piezas: Record<string, number[]> = medidas.piezas[ambiente];
  const conPlatos = lugarDe(ambiente).platos !== null;
  return acomodo.asientos.flatMap((a) => [
    ...(nuevos.includes(sillaDe(a)) ? [`${carpeta}/${fotoDe(piezas, a.personaje, a.lado, a.fila)}.webp`] : []),
    ...(conPlatos && servidos.includes(sillaDe(a)) ? [`${carpeta}/plato-${a.lado}${comida}.webp`] : []),
  ]);
}

/**
 * La mesa del organizador: quien ya confirmó tiene su plato servido y quien falta, vacío.
 * Todo se pinta ya en su lugar final; los movimientos solo cuentan cómo llegó ahí.
 */
export function MesaPanel({
  ambiente,
  comida,
  mesa,
  dichos,
  alGolpe,
}: {
  ambiente: Ambiente;
  comida: Comida;
  mesa: Mesa;
  /** Los invitados como los cuentan los textos: cambian justo cuando cae el último plato. */
  dichos: Guest[];
  alGolpe: () => void;
}) {
  const mundo = useRef<HTMLDivElement>(null);
  const cuadro = useRef<{ k: number; arriba: number }>(null);
  const { asientos, fichas, resto, filas } = mesa.acomodo;
  const de = (clave?: string) => mesa.invitados.find((g) => g.id === clave);
  const dudan = mesa.invitados.filter(duda);
  const arriba = filas > 4 ? 3.12 : 2.66;
  const abajo = dudan.length ? -0.31 : 0.02;

  const carpeta = `/mesa/${ambiente}`;
  const piezas: Record<string, number[]> = medidas.piezas[ambiente];
  const lugar = lugarDe(ambiente);
  const { platos } = lugar;
  // Sin platos (la cancha), quien falta confirmar se ve transparente.
  const transparente = (a: Asiento) => !platos && falta(de(a.clave)!);
  const FRENTE = esperaDe(lugar);
  const foto = (
    pieza: string,
    [x, y]: Punto,
    datos: Record<`data-${string}`, string | number | boolean>,
    estilo?: CSSProperties,
  ) => {
    const [dx, dy, w, h] = piezas[pieza];
    return (
      <img
        {...datos}
        key={`${pieza} ${x} ${y}`}
        src={`${carpeta}/${pieza}.webp`}
        alt=""
        style={{
          left: enX(x + dx),
          top: enY(y + dy),
          width: `${(w / ANCHO) * 100}%`,
          height: `${(h / ALTO) * 100}%`,
          ...estilo,
        }}
      />
    );
  };
  const platoVacio = (a: Asiento) => {
    if (!platos) return null;
    const silla = sillaDe(a);
    // El de quien acaba de confirmar se va cuando cae el servido: se queda solo para la animación.
    const seVa = mesa.servidos.includes(silla) && !mesa.nuevos.includes(silla);
    if (!seVa && !falta(de(a.clave)!)) return null;
    const sitio = platos[a.lado][a.fila];
    return foto(`plato-vacio-${a.lado}`, sitio, { "data-vacio": silla }, seVa ? { opacity: 0 } : {});
  };

  const golpe = useEffectEvent(alGolpe);
  const animar = useEffectEvent((antes: { k: number; arriba: number } | null, k: number) => {
    const raiz = mundo.current!;
    const busca = (selector: string) => raiz.querySelector(selector);
    const { llega, platos: sirve, golpe: T } = tiempos(mesa);

    // La cámara se aleja o se acerca; nadie cambia de silla.
    if (antes && mesa.crece) {
      mover(
        raiz,
        [
          { transform: `translateY(${(antes.arriba - arriba) * antes.k}px) scale(${antes.k / k})` },
          { transform: "none" },
        ],
        { duration: 420 },
      );
    }
    mesa.nuevos.forEach((silla, i) => {
      const lado = silla.startsWith("izq") ? -1 : 1;
      const suyo = asientos.find((a) => sillaDe(a) === silla);
      mover(
        busca(`[data-persona="${silla}"]`),
        [
          { opacity: 0, transform: `translate(${lado * 74}px, -10px) rotate(${lado * 3}deg)` },
          { opacity: suyo && transparente(suyo) ? 0.5 : 1, offset: 0.3 },
          { transform: `translateX(${lado * -5}px)`, offset: 0.7 },
          { transform: "none" },
        ],
        { duration: 520, delay: llega(i) },
      );
    });
    mesa.servidos.forEach((silla, i) => {
      const empieza = sirve + i * ENTRE_PLATOS;
      if (!platos) {
        // Sin plato: quien confirma deja de verse transparente justo antes del brinco.
        // Quien llega ya confirmado nunca estuvo transparente.
        if (!mesa.nuevos.includes(silla)) {
          mover(busca(`[data-persona="${silla}"]`), [{ opacity: 0.5 }, { opacity: 1 }], {
            duration: 300,
            delay: empieza,
            easing: "ease-out",
          });
        }
        return;
      }
      const cae = "cubic-bezier(0.5, 0, 0.75, 0)";
      // Mientras cae va por encima de los brazos; al tocar la mesa queda debajo.
      mover(
        busca(`[data-servido="${silla}"]`),
        [
          { opacity: 0, zIndex: 24, transform: "translateY(-96px) scale(1.5)", easing: cae },
          { opacity: 1, zIndex: 24, offset: 0.3, easing: cae },
          { opacity: 1, zIndex: 24, transform: "translateY(3px) scale(0.98)", offset: 0.72 },
          { opacity: 1, zIndex: 0, offset: 0.73 },
          { opacity: 1, zIndex: 0, transform: "none" },
        ],
        { duration: 310, delay: empieza, easing: "linear" },
      );
      mover(busca(`[data-vacio="${silla}"]`), [{ opacity: 1 }, { opacity: 0 }], {
        duration: 40,
        delay: empieza + 225,
      });
    });

    // El golpe: todos brincan, y más quien está cerca.
    if (mesa.servidos.length) {
      const filasServidas = mesa.servidos.map((s) => Number(s.slice(3)));
      for (const a of asientos) {
        const suyo = mesa.servidos.includes(sillaDe(a));
        const lejos = suyo ? 0 : Math.min(...filasServidas.map((f) => Math.abs(f - a.fila))) + 1;
        const sube = suyo ? 13 : Math.max(4, 9 - lejos * 1.5);
        mover(
          busca(`[data-persona="${sillaDe(a)}"]`),
          [
            { translate: "0 0" },
            { translate: `0 ${-sube}px`, offset: 0.36 },
            { translate: "0 1px", offset: 0.8 },
            { translate: "0 0" },
          ],
          { duration: suyo ? 380 : 340, delay: T + lejos * 45, easing: "ease-out" },
        );
      }
    }
    for (const f of fichas) {
      const clave = asientos.find((a) => a.familia === f.familia)?.clave;
      const suyos = asientos.filter((a) => a.clave === clave).map(sillaDe);
      const ficha = busca(`[data-ficha="${clave}"]`);
      const dudaba = dichos.some((g) => g.id === clave && duda(g));
      if (dudaba) {
        // Quien estaba en "tal vez" se lleva su ficha de la silla del frente a su lugar.
        const [x, y] = fichaDe(lugar, f.lado, f.fila);
        mover(
          ficha,
          [
            { transform: `translate(${(FRENTE[0] + 0.25 - x) * k}px, ${(y - FRENTE[1]) * k}px)` },
            { transform: "none" },
          ],
          { duration: 560, easing: "cubic-bezier(0.6, 0, 0.2, 1)" },
        );
      } else if (suyos.every((s) => mesa.nuevos.includes(s))) {
        mover(ficha, [{ opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1 }], { duration: 260, delay: T });
      } else if (suyos.some((s) => mesa.servidos.includes(s))) {
        mover(
          ficha,
          [
            { transform: "none" },
            { transform: "translateY(-9px) scale(1.12)", offset: 0.4 },
            { transform: "none" },
          ],
          { duration: 420, delay: T },
        );
      }
    }
    return quieto() ? 0 : T;
  });

  useLayoutEffect(() => {
    const k = mundo.current!.offsetWidth / ANCHO;
    const antes = cuadro.current;
    cuadro.current = { k, arriba };
    if (!mesa.vez) return;
    const reloj = setTimeout(golpe, animar(antes, k));
    return () => clearTimeout(reloj);
    // `arriba` solo cambia junto con la mesa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesa.vez]);

  // Si no cabe todo en la ficha, primero se quita "y 2 más" y al final se corta el nombre.
  useEffect(() => {
    const raiz = mundo.current!;
    const medir = () =>
      raiz.querySelectorAll<HTMLElement>("[data-ficha]").forEach((ficha) => {
        const mas = ficha.querySelector<HTMLElement>("[data-mas]");
        const nombre = ficha.querySelector<HTMLElement>("[data-nombre]")!;
        if (!mas) return;
        mas.hidden = false;
        // Con decimales: por menos de un pixel ya salen los puntos suspensivos.
        const texto = document.createRange();
        texto.selectNodeContents(nombre);
        mas.hidden = texto.getBoundingClientRect().width > nombre.getBoundingClientRect().width + 0.1;
      });
    const observador = new ResizeObserver(medir);
    observador.observe(raiz);
    let vivo = true;
    void document.fonts?.ready.then(() => vivo && medir());
    return () => {
      vivo = false;
      observador.disconnect();
    };
  }, [mesa, dichos]);

  return (
    <div
      className={css.visor}
      style={
        {
          // Con gente, la mesa deja ver que abajo hay algo más; en pantallas bajas no se encoge tanto.
          "--alto": asientos.length
            ? "max(100svh - 24.75rem, min(100svh - 20.75rem, 17rem))"
            : "100svh - 25rem",
          "--ver": arriba - abajo,
          "--arriba": arriba,
        } as CSSProperties
      }
    >
      <div ref={mundo} className={css.mundo} role="img" aria-label={describir(mesa.invitados, !platos)}>
        <img src={`${carpeta}/fondo${comida}.webp`} alt="" fetchPriority="high" className={css.fondo} />

        {asientos.map(platoVacio)}
        {platos &&
          asientos.map(
            (a) =>
              confirmo(de(a.clave)!) &&
              foto(`plato-${a.lado}${comida}`, platos[a.lado][a.fila], {
                "data-servido": sillaDe(a),
              }),
          )}
        {asientos.map((a) =>
          foto(
            fotoDe(piezas, a.personaje, a.lado, a.fila),
            lugar.sitios[a.lado][a.fila],
            { "data-persona": sillaDe(a) },
            { zIndex: capaDe(lugar, a.lado, a.fila), opacity: transparente(a) ? 0.5 : undefined },
          ),
        )}
        {dudan.length > 0 && foto("silla", lugar.tu, { "data-silla": true }, { zIndex: 21 })}

        <Luz ambiente={ambiente} humo={!comida} centro={[lugar.centro[0] - CENTRO_X, arriba - lugar.centro[1]]} />

        {fichas.map((f) => {
          const clave = asientos.find((a) => a.familia === f.familia)!.clave!;
          const [x, y] = fichaDe(lugar, f.lado, f.fila);
          const dicho = dichos.find((g) => g.id === clave && g.status === "si");
          const como = dicho ? dicho.source : falta(de(clave)!) ? "chat" : undefined;
          return (
            <span
              key={clave}
              data-ficha={clave}
              data-lado={f.lado}
              data-como={como}
              className={css.ficha}
              style={{ left: enX(x), top: enY(y) }}
            >
              <span className={css.quien}>
                <span data-nombre>{f.nombre}</span>
                {f.cuantos > 1 && <b data-mas>y {f.cuantos - 1} más</b>}
              </span>
              {como === "chat" && <small>sin confirmar</small>}
              <i className={css.sello}>
                <Palomita />
              </i>
            </span>
          );
        })}
        {resto > 0 && (
          <span
            className={`${css.ficha} ${css.resto}`}
            style={
              lugar.banca
                ? { left: enX(lugar.banca[0]), top: enY(lugar.banca[1]) }
                : { left: enX(-0.3), top: `min(${enY(0.3)}, ${enY(0.02)} - 1.6rem)` }
            }
          >
            y {resto} más{lugar.banca && " en la banca"}
          </span>
        )}
        {dudan.length > 0 && (
          <span
            className={`${css.ficha} ${css.talvez}`}
            style={{ left: enX(FRENTE[0]), top: `min(${enY(FRENTE[1])}, ${enY(-0.31)} - 1.75rem)` }}
          >
            <span>
              {corto(dudan[0].name, dudan.map((g) => ({ nombre: g.name })))}
              {dudan.length > 1 && ` y ${dudan.length - 1} más`}
            </span>
            <b>: tal vez</b>
          </span>
        )}
      </div>
    </div>
  );
}

function describir(invitados: Guest[], cancha: boolean): string {
  const decir = (titulo: string, lista: Guest[]) =>
    lista.length
      ? `${titulo}: ${lista
          .map((g) => (g.party_size > 1 ? `${g.name}, ${g.party_size} personas` : g.name))
          .join("; ")}. `
      : "";
  if (cancha) {
    return (
      decir("Jugando, porque ya confirmaron", invitados.filter(confirmo)) +
        decir("Transparentes, porque están sin confirmar", invitados.filter(falta)) +
        decir("Con el balón esperando, tal vez", invitados.filter(duda)) || "La cancha, sin nadie"
    );
  }
  return (
    decir("Con plato servido, porque ya confirmaron", invitados.filter(confirmo)) +
      decir("Con plato vacío, porque están sin confirmar", invitados.filter(falta)) +
      decir("Silla vacía, tal vez", invitados.filter(duda)) || "La mesa puesta, sin nadie"
  );
}

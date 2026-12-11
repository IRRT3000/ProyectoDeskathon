"use client";

/* eslint-disable @next/next/no-img-element -- Las imágenes ya vienen en su tamaño y en webp. */
import { useLayoutEffect, useRef } from "react";
import { carasDe, corto, type Ambiente, type Asiento } from "@/components/mesa/acomodo";
import base from "@/components/mesa/hoja.module.css";
import type { Event, Guest } from "@/lib/schema";
import { mover } from "./movimiento";
import { confirmo, conSuGente, duda, enLista, falta, losDemas, porWhatsApp, recordatorio } from "./textos";
import css from "./quienes.module.css";

/** Cómo se dice el recordatorio, según a cuántos les falta contestar. `null` = a nadie. */
export function comoRecordar(invitados: Guest[]) {
  const pendientes = invitados.filter(falta).length;
  const cuantos = pendientes + invitados.filter(duda).length;
  if (!cuantos) return null;
  const verbo = pendientes ? "confirme" : "conteste";
  return cuantos === 1
    ? { corto: "Recordarle", largo: `Recordarle que ${verbo}`, titulo: `Recuérdale que ${verbo}` }
    : { corto: "Recordarles", largo: `Recordarles que ${verbo}n`, titulo: `Recuérdales que ${verbo}n` };
}

/** A quién le falta confirmar, con el mensaje ya escrito, y quién ya contestó. */
export function Quienes({
  evento,
  invitados,
  asientos,
  ambiente,
  enlace,
  abierto,
}: {
  evento: Event;
  invitados: Guest[];
  asientos: Asiento[];
  ambiente: Ambiente;
  enlace: string;
  /** Todavía se puede contestar. Si no, no tiene caso recordarle a nadie. */
  abierto: boolean;
}) {
  const pendientes = invitados.filter(falta);
  const ya = invitados.filter(confirmo);
  const cierre = losDemas(invitados);
  const renglones = abierto ? recordatorio(evento, invitados) : [];
  const uno = pendientes.length === 1;
  return (
    <div className={css.quienes}>
      {renglones.length > 0 && (
        <section className={css.recordar}>
          <h2 id="recordar" tabIndex={-1}>{comoRecordar(invitados)?.titulo}</h2>
          {pendientes.length > 0 && (
            <>
              <p className={css.porque}>
                {/* Si nadie ha confirmado, arriba ya dice que lo dijeron en el chat. */}
                {!ya.length
                  ? `Con este mensaje ${uno ? "le" : "les"} llega la invitación.`
                  : uno
                  ? "Dijo que sí en el chat que subiste. Falta que confirme en la invitación."
                  : "Dijeron que sí en el chat que subiste. Falta que confirmen en la invitación."}
              </p>
              <Asomados pendientes={pendientes} asientos={asientos} ambiente={ambiente} />
            </>
          )}
          <div className={css.globo} data-con={pendientes.length > 0 || undefined}>
            {renglones.map(({ a, texto }) => (
              <p key={texto}>
                {a && <strong>{a}:</strong>} {texto}
              </p>
            ))}
            <p className={css.enlace}>{enlace}</p>
          </div>
          <a
            className={base.contorno}
            target="_blank"
            rel="noopener noreferrer"
            href={porWhatsApp(
              renglones.map(({ a, texto }) => (a ? `*${a}:* ${texto}` : texto)).join("\n"),
              enlace,
            )}
          >
            Mandar este recordatorio
          </a>
        </section>
      )}
      {(ya.length > 0 || cierre) && (
        <section className={css.resuelto}>
          {ya.length > 0 && (
            <>
              <h2>{ya.length > 1 || ya[0].party_size > 1 ? "Ya confirmaron" : "Ya confirmó"}</h2>
              <p>{enLista(ya.map(conSuGente))}</p>
            </>
          )}
          {cierre && <p className={css.cierre}>{cierre}</p>}
        </section>
      )}
    </div>
  );
}

type Sitio = { copia: HTMLElement; x: number; y: number };

/** Las caras de quienes faltan, asomadas sobre el mensaje: dos filas como máximo. */
function Asomados({
  pendientes,
  asientos,
  ambiente,
}: {
  pendientes: Guest[];
  asientos: Asiento[];
  ambiente: Ambiente;
}) {
  const lista = useRef<HTMLUListElement>(null);
  const sobran = useRef<HTMLLIElement>(null);
  const seVan = useRef<HTMLDivElement>(null);
  const sitios = useRef(new Map<string, Sitio>());

  const repartidas: string[] = [];
  const grupos = pendientes.map((g) => {
    const caras = carasDe(g.id, g.party_size, asientos, repartidas);
    repartidas.push(...caras);
    return { ...g, caras, nombre: corto(g.name, pendientes.map((p) => ({ nombre: p.name }))) };
  });
  const ancho = grupos.reduce((n, g) => n + 1 + (g.caras.length - 1) * 0.46, 0);
  const firma = grupos.map((g) => `${g.id} ${g.party_size}`).join();

  useLayoutEffect(() => {
    const ul = lista.current!;
    const ficha = sobran.current!;
    const personas = [...ul.querySelectorAll<HTMLElement>("[data-quien]")];
    function caber() {
      personas.forEach((li) => (li.hidden = false));
      ficha.hidden = true;
      // Los de una misma fila empiezan a la misma altura.
      const filas = () =>
        new Set([ficha, ...personas].filter((li) => !li.hidden).map((li) => li.offsetTop)).size;
      for (let i = personas.length - 1, cuantos = 0; i > 0 && filas() > 2; i--) {
        personas[i].hidden = true;
        cuantos += Number(personas[i].dataset.cuantos);
        ficha.hidden = false;
        ficha.firstElementChild!.textContent = `y ${cuantos} más`;
      }
    }
    caber();

    // Quien confirmó se baja del mensaje, y los demás se acomodan.
    const antes = sitios.current;
    const ahora = new Map<string, Sitio>();
    for (const li of personas) {
      if (li.hidden) continue;
      const aqui = { copia: li.cloneNode(true) as HTMLElement, x: li.offsetLeft, y: li.offsetTop };
      ahora.set(li.dataset.quien!, aqui);
      const venia = antes.get(li.dataset.quien!);
      if (venia && (venia.x !== aqui.x || venia.y !== aqui.y)) {
        mover(
          li,
          [{ transform: `translate(${venia.x - aqui.x}px, ${venia.y - aqui.y}px)` }, { transform: "none" }],
          { duration: 380 },
        );
      }
    }
    for (const [quien, { copia, x, y }] of antes) {
      if (personas.some((li) => li.dataset.quien === quien)) continue;
      copia.style.cssText = `position:absolute;left:${x}px;top:${y}px`;
      seVan.current!.append(copia);
      const baja = mover(
        copia,
        [
          { transform: "none", clipPath: "inset(-20% 0 0)" },
          { transform: "translateY(-8px)", clipPath: "inset(-20% 0 0)", offset: 0.3 },
          { transform: "translateY(100%)", clipPath: "inset(-20% 0 100%)" },
        ],
        { duration: 420, easing: "cubic-bezier(0.5, 0, 0.6, 1)", fill: "both" },
      );
      if (baja) baja.onfinish = () => copia.remove();
      else copia.remove();
    }
    sitios.current = ahora;

    const observador = new ResizeObserver(caber);
    observador.observe(ul.parentElement!);
    return () => observador.disconnect();
  }, [firma]);

  return (
    <div className={css.marco}>
      <div ref={seVan} aria-hidden />
      <ul
        ref={lista}
        className={css.asomados}
        data-filas={ancho > 4.2 || undefined}
        aria-label="Sin confirmar"
      >
        {grupos.map((g) => (
          <li key={g.id} data-quien={g.id} data-cuantos={g.party_size}>
            <span className={css.caras} aria-hidden>
              {g.caras.map((cara) => (
                <img key={cara} src={`/mesa/${ambiente}/caras/${cara}.webp`} alt="" />
              ))}
            </span>
            <span className={css.nombre}>
              <span>{g.nombre}</span>
              {g.party_size > 1 && <b>y {g.party_size - 1} más</b>}
            </span>
          </li>
        ))}
        <li ref={sobran} hidden>
          <span className={css.nombre} />
        </li>
      </ul>
    </div>
  );
}

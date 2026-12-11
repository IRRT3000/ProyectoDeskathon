import type { PanelResponse } from "@/lib/schema";

type Visto = Pick<PanelResponse, "logs" | "guests">;

export const esperar = (ms: number, signal: AbortSignal) =>
  new Promise<void>((listo, cancelar) => {
    if (signal.aborted) return cancelar(signal.reason);
    const cortar = () => {
      clearTimeout(reloj);
      cancelar(signal.reason);
    };
    const reloj = setTimeout(() => {
      signal.removeEventListener("abort", cortar);
      listo();
    }, ms);
    signal.addEventListener("abort", cortar, { once: true });
  });

/**
 * Enseña lo que van haciendo los agentes mientras termina `trabajo`.
 * Los pasos salen de uno en uno: si llegan tres juntos, se alcanzan a leer los tres.
 */
export async function seguir<T>({
  trabajo,
  consultar,
  desde = 0,
  signal,
  alAvanzar,
  cada = 1000,
  ritmo = 900,
}: {
  trabajo: Promise<T>;
  consultar: () => Promise<Visto>;
  /** Solo cuentan los pasos con un `id` mayor. */
  desde?: number;
  signal: AbortSignal;
  alAvanzar: (visto: Visto) => void;
  cada?: number;
  ritmo?: number;
}): Promise<T> {
  const fin = new AbortController();
  let ultimo: Visto = { logs: [], guests: [] };
  let termino = false;

  const actualizar = async () => {
    try {
      const { logs, guests } = await consultar();
      ultimo = { logs: logs.filter((l) => l.id > desde).sort((a, b) => a.id - b.id), guests };
    } catch {
      // Una consulta perdida no importa: la siguiente trae todo.
    }
  };
  const consultas = async () => {
    while (!termino) {
      await actualizar();
      await esperar(cada, fin.signal).catch(() => {});
    }
    await actualizar();
  };
  const enseñar = async (datos: Promise<void>) => {
    let completos = false;
    void datos.then(() => (completos = true));
    let vistos = 0;
    while (!completos || vistos < ultimo.logs.length) {
      if (vistos < ultimo.logs.length) {
        vistos++;
        alAvanzar({ logs: ultimo.logs.slice(0, vistos), guests: ultimo.guests });
        // Un regreso se queda más tiempo: es cuando dos agentes se ponen de acuerdo.
        const regreso = ultimo.logs[vistos - 1].action === "regreso";
        await esperar(regreso ? ritmo * 2.8 : ritmo, signal);
      } else {
        await esperar(Math.min(100, ritmo), signal);
      }
    }
  };

  const terminar = () => {
    termino = true;
    fin.abort();
  };
  const datos = consultas();
  // Si el trabajo falla, se avisa de inmediato.
  const [resultado] = await Promise.all([trabajo.finally(terminar), enseñar(datos)]);
  return resultado;
}

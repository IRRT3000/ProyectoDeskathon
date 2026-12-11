import { archivoCalendario } from "@/components/evento/calendario";
import { buscarEvento } from "../datos";

/** El evento para el calendario del iPhone y de la computadora. */
export async function GET(request: Request, { params }: RouteContext<"/e/[slug]/calendario">) {
  const { slug } = await params;
  const evento = await buscarEvento(slug);
  if (!evento) return new Response("No encontramos este evento.", { status: 404 });
  const enlace = new URL(`/e/${slug}`, request.url).href;
  return new Response(archivoCalendario(evento, enlace), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // Sin "attachment", el iPhone enseña de una vez el evento con su botón de agregar.
      "Content-Disposition": 'inline; filename="evento.ics"',
    },
  });
}

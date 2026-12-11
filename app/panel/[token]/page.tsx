import type { Metadata } from "next";
import { Panel } from "@/components/panel/panel";

// La dirección es la llave: sin datos del evento en el título, fuera de buscadores
// y sin avisarle de ella a las páginas que se abran desde aquí.
export const metadata: Metadata = {
  title: "Mi panel",
  description: "El panel de tu evento en EVENTO.AI.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function PaginaPanel({ params }: PageProps<"/panel/[token]">) {
  const { token } = await params;
  return <Panel key={token} token={token} />;
}

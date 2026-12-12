import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fechaLarga, horaCorta, lugar, mayuscula } from "@/components/evento/formato";
import { ambienteDe } from "@/components/mesa/acomodo";
import { PaginaMesa } from "@/components/evento/pagina-mesa";
import { buscarEvento } from "./datos";

export async function generateMetadata({ params }: PageProps<"/e/[slug]">): Promise<Metadata> {
  const evento = await buscarEvento((await params).slug);
  if (!evento) return { title: "No encontramos este evento" };
  const { nombre } = lugar(evento.place_name, evento.address);
  // "5:00 p.m." ya termina en punto.
  const description = `${mayuscula(fechaLarga(evento.date))}, ${horaCorta(evento.time)} ${nombre}.${evento.rsvp_open ? " Aparta tu lugar." : ""}`;
  const { ambiente, comida } = ambienteDe(evento.design, evento.title);
  return {
    title: evento.title,
    description,
    // Es solo para quien recibe el enlace: que no salga en buscadores.
    robots: { index: false, follow: false },
    // Así llega el enlace por WhatsApp: la mesa puesta, con tu plato esperando.
    openGraph: {
      title: evento.title,
      description,
      siteName: "EVENTO.AI",
      locale: "es_MX",
      type: "website",
      images: [
        {
          url: `/mesa/${ambiente}/vista${comida}.jpg`,
          width: 1200,
          height: 630,
          alt:
            ambiente === "partido"
              ? "Una cancha de barrio con gente jugando y un balón para ti"
              : "Una mesa con gente y un plato para ti",
        },
      ],
    },
  };
}

export default async function PaginaEvento({ params }: PageProps<"/e/[slug]">) {
  const { slug } = await params;
  const evento = await buscarEvento(slug);
  if (!evento) notFound();
  return <PaginaMesa slug={slug} evento={evento} />;
}

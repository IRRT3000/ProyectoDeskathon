import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fechaLarga, horaCorta, mayuscula } from "@/components/evento/formato";
import { ambienteDe } from "@/components/mesa/acomodo";
import { PaginaMesa } from "@/components/evento/pagina-mesa";
import { buscarEvento } from "./datos";

export async function generateMetadata({ params }: PageProps<"/e/[slug]">): Promise<Metadata> {
  const evento = await buscarEvento((await params).slug);
  if (!evento) return { title: "No encontramos este evento" };
  const description = `${mayuscula(fechaLarga(evento.date))}, ${horaCorta(evento.time)}. ${evento.design.tagline}`;
  const { ambiente, pastel } = ambienteDe(evento.design);
  const foto = ambiente === "noche" && !pastel ? "vista-posada" : "vista";
  return {
    title: evento.title,
    description,
    // Así llega el enlace por WhatsApp: la mesa puesta, con tu plato esperando.
    openGraph: {
      title: evento.title,
      description,
      siteName: "EVENTO.AI",
      locale: "es_MX",
      type: "website",
      images: [
        {
          url: `/mesa/${ambiente}/${foto}.jpg`,
          width: 1200,
          height: 630,
          alt: "Una mesa con gente y un plato para ti",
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

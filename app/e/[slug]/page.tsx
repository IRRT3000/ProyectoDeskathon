import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fiesta } from "@/components/evento/fiesta";
import { fechaLarga, horaCorta } from "@/components/evento/formato";
import { buscarEvento } from "./datos";

export async function generateMetadata({ params }: PageProps<"/e/[slug]">): Promise<Metadata> {
  const evento = await buscarEvento((await params).slug);
  if (!evento) return { title: "No encontramos este evento" };
  return {
    title: evento.title,
    description: `${fechaLarga(evento.date)}, ${horaCorta(evento.time)}. ${evento.design.tagline}`,
  };
}

export default async function PaginaEvento({ params }: PageProps<"/e/[slug]">) {
  const evento = await buscarEvento((await params).slug);
  if (!evento) notFound();
  // ian-6 agrega "elegante" y "casual"; por ahora todas usan "fiesta".
  return <Fiesta evento={evento} />;
}

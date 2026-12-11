import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fechaLarga, horaCorta } from "@/components/evento/formato";
import { PaginaMesa } from "@/components/evento/pagina-mesa";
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
  const { slug } = await params;
  const evento = await buscarEvento(slug);
  if (!evento) notFound();
  // Por ahora todos usan la mesa. ian-6 elige según `design.template`; el cartel está en fiesta.tsx.
  return <PaginaMesa slug={slug} evento={evento} />;
}

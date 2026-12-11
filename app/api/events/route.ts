import { NextResponse } from "next/server";
import { manejarErrorRuta } from "@/lib/api-utils";
import { crearBorradorVacio } from "@/lib/db";
import { CreateEventResponse } from "@/lib/schema";

/**
 * POST /api/events
 * Crea un borrador vacío en Supabase para que `agent_log` tenga `event_id`
 * desde el primer segundo y devuelve `{ slug, admin_token }`.
 */
export async function POST() {
  try {
    const borrador = await crearBorradorVacio();
    const body = CreateEventResponse.parse({
      slug: borrador.slug,
      admin_token: borrador.admin_token,
    });

    return NextResponse.json(body, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return manejarErrorRuta(
      error,
      "No pudimos iniciar tu evento. Inténtalo otra vez.",
    );
  }
}

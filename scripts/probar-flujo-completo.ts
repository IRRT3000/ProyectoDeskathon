import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import * as dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

import { POST as crearEvento } from "../app/api/events/route";
import { GET as obtenerEventoPublico } from "../app/api/events/[slug]/route";
import { POST as enviarRsvp } from "../app/api/events/[slug]/rsvp/route";
import { GET as obtenerPanel } from "../app/api/panel/[token]/route";
import { POST as procesarIntake } from "../app/api/panel/[token]/intake/route";
import { POST as publicarEvento } from "../app/api/panel/[token]/publish/route";
import { POST as enviarChat } from "../app/api/panel/[token]/chat/route";
import {
  ChatResponse,
  CreateEventResponse,
  INTAKE_FIELDS,
  IntakeResponse,
  PanelResponse,
  PublicEvent,
  PublishResponse,
  RsvpResponse,
  type Answer,
} from "../lib/schema";

function verificarEntorno(): boolean {
  const faltantes: string[] = [];
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    faltantes.push("GOOGLE_GENERATIVE_AI_API_KEY");
  }
  if (!process.env.SUPABASE_URL) {
    faltantes.push("SUPABASE_URL");
  }
  if (
    !process.env.SUPABASE_SERVICE_ROLE_KEY &&
    !process.env.SUPABASE_SECRET_KEY
  ) {
    faltantes.push("SUPABASE_SERVICE_ROLE_KEY (o SUPABASE_SECRET_KEY)");
  }

  if (faltantes.length > 0) {
    console.error(
      `❌ Faltan variables en .env.local para correr el flujo completo:\n   - ${faltantes.join("\n   - ")}`,
    );
    return false;
  }
  return true;
}

function respuestaPorCampo(field: Answer["field"]): Answer {
  switch (field) {
    case "title":
      return { field: "title", value: "Carne asada de fin de año" };
    case "date":
      return { field: "date", value: "2026-12-19" };
    case "time":
      return { field: "time", value: "17:00" };
    case "address":
      return {
        field: "address",
        value: "Parque Metropolitano, Zapopan, Jalisco",
      };
  }
}

async function main() {
  console.log("🚀 Iniciando prueba de flujo completo (BD + Agentes + API)...\n");

  if (!verificarEntorno()) {
    process.exitCode = 1;
    return;
  }

  // 1. POST /api/events — Crear borrador vacío
  console.log("1️⃣  POST /api/events (creando borrador vacío)...");
  const resCreate = await crearEvento();
  assert.equal(resCreate.status, 201, "POST /api/events debe responder 201");
  const borrador = CreateEventResponse.parse(await resCreate.json());
  console.log(`   ✅ Borrador creado: slug=${borrador.slug}`);

  // 2. POST /api/panel/[token]/intake — Extractor + Verificador
  console.log("\n2️⃣  POST /api/panel/[token]/intake (Extractor + Verificador)...");
  const usarTexto = process.argv.includes("--texto");
  const formData = new FormData();
  const rutaImagen = path.resolve(process.cwd(), "pruebas", "chat-carne-asada.png");
  const rutaTexto = path.resolve(process.cwd(), "pruebas", "chat-carne-asada.md");

  if (!usarTexto && fs.existsSync(rutaImagen)) {
    const buffer = fs.readFileSync(rutaImagen);
    formData.append(
      INTAKE_FIELDS.image,
      new File([buffer], "chat-carne-asada.png", { type: "image/png" }),
    );
    console.log("   📎 Enviando pruebas/chat-carne-asada.png");
  } else {
    const texto = fs.readFileSync(rutaTexto, "utf8");
    formData.append(INTAKE_FIELDS.text, texto);
    console.log("   📝 Enviando pruebas/chat-carne-asada.md");
  }

  const resIntake = await procesarIntake(
    new Request(`http://localhost/api/panel/${borrador.admin_token}/intake`, {
      method: "POST",
      body: formData,
    }),
    { params: Promise.resolve({ token: borrador.admin_token }) },
  );
  assert.equal(
    resIntake.status,
    200,
    `Intake falló con HTTP ${resIntake.status}`,
  );
  const intake = IntakeResponse.parse(await resIntake.json());
  console.log(
    `   ✅ Extraído: "${intake.event.title}" | invitados=${intake.guests.length} | preguntas=${intake.questions.length}`,
  );

  // 3. GET /api/panel/[token] — Verificar bitácora en vivo
  console.log("\n3️⃣  GET /api/panel/[token] (revisando logs en vivo)...");
  const resPanel1 = await obtenerPanel(
    new Request(`http://localhost/api/panel/${borrador.admin_token}`),
    { params: Promise.resolve({ token: borrador.admin_token }) },
  );
  assert.equal(resPanel1.status, 200);
  const panel1 = PanelResponse.parse(await resPanel1.json());
  assert.ok(panel1.logs.length > 0, "Debe haber registros en agent_log");
  console.log(`   ✅ Bitácora con ${panel1.logs.length} paso(s) registrados.`);

  // 4. POST /api/panel/[token]/publish — Contestar preguntas + Diseñador + Verificador
  console.log("\n4️⃣  POST /api/panel/[token]/publish (Diseñador + Verificador)...");
  const answers: Answer[] = intake.questions.map((q) =>
    respuestaPorCampo(q.field),
  );
  const resPublish = await publicarEvento(
    new Request(`http://localhost/api/panel/${borrador.admin_token}/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    }),
    { params: Promise.resolve({ token: borrador.admin_token }) },
  );
  assert.equal(resPublish.status, 200);
  const pub = PublishResponse.parse(await resPublish.json());
  assert.equal(pub.published, true, "El evento debió quedar publicado");
  console.log(`   ✅ Publicado en /e/${pub.slug}`);

  // 5. GET /api/events/[slug] — Página pública sin secretos
  console.log("\n5️⃣  GET /api/events/[slug] (evento público)...");
  const resPublico = await obtenerEventoPublico(
    new Request(`http://localhost/api/events/${pub.slug}`),
    { params: Promise.resolve({ slug: pub.slug }) },
  );
  assert.equal(resPublico.status, 200);
  const publicoRaw = (await resPublico.json()) as Record<string, unknown>;
  assert.ok(!("admin_token" in publicoRaw), "No debe exponer admin_token");
  const publico = PublicEvent.parse(publicoRaw);
  console.log(
    `   ✅ Público OK: "${publico.title}" | estilo=${publico.design.template} | attending=${publico.attending}`,
  );

  // 6. POST /api/events/[slug]/rsvp — Deduplicar del chat + nuevo invitado web
  console.log("\n6️⃣  POST /api/events/[slug]/rsvp (confirmaciones públicas)...");
  const resRsvpMariana = await enviarRsvp(
    new Request(`http://localhost/api/events/${pub.slug}/rsvp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Mariana",
        status: "si",
        party_size: 2,
        rsvp_token: null,
      }),
    }),
    { params: Promise.resolve({ slug: pub.slug }) },
  );
  assert.equal(resRsvpMariana.status, 200);
  const rsvpMariana = RsvpResponse.parse(await resRsvpMariana.json());
  console.log(
    `   ✅ Mariana confirmada (dedupe chat→web) | attending=${rsvpMariana.attending}`,
  );

  const resRsvpDiana = await enviarRsvp(
    new Request(`http://localhost/api/events/${pub.slug}/rsvp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Diana",
        status: "si",
        party_size: 1,
        rsvp_token: null,
      }),
    }),
    { params: Promise.resolve({ slug: pub.slug }) },
  );
  assert.equal(resRsvpDiana.status, 200);
  const rsvpDiana = RsvpResponse.parse(await resRsvpDiana.json());
  assert.equal(
    rsvpDiana.attending,
    rsvpMariana.attending + 1,
    "Diana debe sumar 1 persona",
  );
  console.log(
    `   ✅ Diana confirmada (nueva web) | attending=${rsvpDiana.attending}`,
  );

  // 7. POST /api/panel/[token]/chat — Cambio de hora + resumen de asistencia
  console.log("\n7️⃣  POST /api/panel/[token]/chat (Anfitrión: cambio + resumen)...");
  const resChatCambio = await enviarChat(
    new Request(`http://localhost/api/panel/${borrador.admin_token}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "Cambia la hora a las 8 PM y que cada quien lleve refresco",
      }),
    }),
    { params: Promise.resolve({ token: borrador.admin_token }) },
  );
  assert.equal(resChatCambio.status, 200);
  const chatCambio = ChatResponse.parse(await resChatCambio.json());
  console.log(`   ✅ Respuesta cambio: ${chatCambio.reply}`);
  console.log(`   📝 Cambios: ${JSON.stringify(chatCambio.changes)}`);
  console.log(`   💬 WhatsApp: ${chatCambio.whatsapp_text}`);

  const resChatResumen = await enviarChat(
    new Request(`http://localhost/api/panel/${borrador.admin_token}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "¿Cómo va la asistencia? Dame un resumen de invitados",
      }),
    }),
    { params: Promise.resolve({ token: borrador.admin_token }) },
  );
  assert.equal(resChatResumen.status, 200);
  const chatResumen = ChatResponse.parse(await resChatResumen.json());
  console.log(`   ✅ Resumen asistencia: ${chatResumen.reply}`);

  // 8. Bitácora final completa
  const resPanelFinal = await obtenerPanel(
    new Request(`http://localhost/api/panel/${borrador.admin_token}`),
    { params: Promise.resolve({ token: borrador.admin_token }) },
  );
  const panelFinal = PanelResponse.parse(await resPanelFinal.json());
  console.log("\n📜 BITÁCORA FINAL EN SUPABASE (agent_log):");
  for (const log of panelFinal.logs) {
    console.log(`   [${log.id}] ${log.agent} (${log.action}): ${log.detail}`);
  }

  console.log("\n✨ ¡FLUJO COMPLETO EXITOSO SIN ERRORES DE INTEGRIDAD!");
}

main().catch((error) => {
  console.error("\n❌ Error en el flujo completo:", error);
  process.exitCode = 1;
});

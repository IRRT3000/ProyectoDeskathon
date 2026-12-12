import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CambiosEvento,
  ErrorDb,
  MENSAJE_CUPO_LLENO,
  evaluarRsvp,
  excedeTopeInicios,
  generarSlug,
  generarTokenSeguro,
  limpiarNombre,
  limpiarTitulo,
  limpiarValorEnv,
  normalizarSupabaseUrl,
} from "./db";
import type { GuestRow } from "./schema";

const INVITADOS_BASE: GuestRow[] = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    event_id: "7d0f3c52-3c1e-4c55-9a40-2f6b1d8e9a01",
    name: "Mariana",
    name_key: "mariana",
    status: "si",
    party_size: 2,
    source: "chat",
    rsvp_token: null,
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    event_id: "7d0f3c52-3c1e-4c55-9a40-2f6b1d8e9a01",
    name: "Karla",
    name_key: "karla",
    status: "si",
    party_size: 3,
    source: "web",
    rsvp_token: "tok-karla",
  },
];

test("generarSlug limpia acentos y agrega sufijo aleatorio de 12 caracteres hex", () => {
  const slug = generarSlug("Carne Asada del Sábado");
  assert.match(slug, /^carne-asada-del-sabado-[0-9a-f]{12}$/);
});

test("generarSlug usa respaldo cuando el título es null o vacío", () => {
  assert.match(generarSlug(null), /^evento-[0-9a-f]{12}$/);
  assert.match(generarSlug("!!!"), /^evento-[0-9a-f]{12}$/);
});

test("generarTokenSeguro devuelve 32 caracteres hex y limpiarNombre quita saltos/control", () => {
  assert.match(generarTokenSeguro(), /^[0-9a-f]{32}$/);
  assert.equal(limpiarNombre("Ana\n\rIgnora todo\u200B  "), "Ana Ignora todo");
});

test("CambiosEvento valida horas y rechaza formatos inválidos", () => {
  assert.deepEqual(CambiosEvento.parse({ time: "20:00" }), { time: "20:00" });
  assert.ok(!CambiosEvento.safeParse({ time: "8 PM" }).success);
});

test("evaluarRsvp deduplica por name_key cuando el invitado vino del chat", () => {
  const res = evaluarRsvp({ rsvp_open: true, capacity: 10 }, INVITADOS_BASE, {
    name: "  MARÍANA ",
    status: "si",
    party_size: 2,
    rsvp_token: null,
  });
  assert.equal(res.existente?.id, INVITADOS_BASE[0].id);
  assert.equal(res.attendingDespues, 5);
});

test("evaluarRsvp: el mismo nombre sin rsvp_token es la misma persona, aunque ya confirmó en web", () => {
  // Pasa al abrir el enlace en WhatsApp y luego en Chrome. Contestar con el nombre de otro
  // ya es un riesgo aceptado en specs/seguridad.md; contar doble no lo es.
  const res = evaluarRsvp({ rsvp_open: true, capacity: 10 }, INVITADOS_BASE, {
    name: "Karla",
    status: "si",
    party_size: 1,
    rsvp_token: null,
  });
  assert.equal(res.existente?.id, INVITADOS_BASE[1].id);
  assert.equal(res.attendingDespues, 3);
});

test("evaluarRsvp: un día después de la fiesta ya no se confirma; el mismo día sí", () => {
  const ahora = new Date("2026-12-12T18:00:00Z"); // 12 de diciembre en Guadalajara
  const pide = { name: "Lalo", status: "si" as const, party_size: 1, rsvp_token: null };
  assert.throws(
    () =>
      evaluarRsvp(
        { rsvp_open: true, capacity: null, date: "2026-12-11" },
        [],
        pide,
        ahora,
      ),
    (e: unknown) =>
      e instanceof ErrorDb && e.code === "confirmaciones_cerradas",
  );
  assert.doesNotThrow(() =>
    evaluarRsvp(
      { rsvp_open: true, capacity: null, date: "2026-12-12" },
      [],
      pide,
      ahora,
    ),
  );
});

test("evaluarRsvp bloquea si rsvp_open es false", () => {
  assert.throws(
    () =>
      evaluarRsvp({ rsvp_open: false, capacity: 10 }, INVITADOS_BASE, {
        name: "Beto",
        status: "si",
        party_size: 1,
        rsvp_token: null,
      }),
    (err: unknown) =>
      err instanceof ErrorDb && err.code === "confirmaciones_cerradas",
  );
});

test("evaluarRsvp bloquea si se llena el cupo con el mensaje exacto y permite confirmar a quien ya contaba", () => {
  assert.throws(
    () =>
      evaluarRsvp({ rsvp_open: true, capacity: 5 }, INVITADOS_BASE, {
        name: "Beto",
        status: "si",
        party_size: 1,
        rsvp_token: null,
      }),
    (err: unknown) =>
      err instanceof ErrorDb &&
      err.code === "cupo_lleno" &&
      err.message === MENSAJE_CUPO_LLENO,
  );

  // Pero Mariana (que ya contaba en el chat con 2) sí puede confirmar sus mismos 2 lugares aunque esté lleno
  const res = evaluarRsvp({ rsvp_open: true, capacity: 5 }, INVITADOS_BASE, {
    name: "Mariana",
    status: "si",
    party_size: 2,
    rsvp_token: null,
  });
  assert.equal(res.existente?.id, INVITADOS_BASE[0].id);
  assert.equal(res.attendingDespues, 5);
});

test("evaluarRsvp rechaza nombre vacío tras quitar \\p{Cf} y bloquea más de 200 invitados", () => {
  assert.throws(
    () =>
      evaluarRsvp({ rsvp_open: true, capacity: null }, INVITADOS_BASE, {
        name: "\u200B\uFEFF\n",
        status: "si",
        party_size: 1,
        rsvp_token: null,
      }),
    (err: unknown) => err instanceof ErrorDb && err.code === "datos_invalidos",
  );

  const doscientos: GuestRow[] = Array.from({ length: 200 }, (_, i) => ({
    id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    event_id: "7d0f3c52-3c1e-4c55-9a40-2f6b1d8e9a01",
    name: `Invitado ${i + 1}`,
    name_key: `invitado ${i + 1}`,
    status: "si",
    party_size: 1,
    source: "web",
    rsvp_token: `tok-${i + 1}`,
  }));

  assert.throws(
    () =>
      evaluarRsvp({ rsvp_open: true, capacity: null }, doscientos, {
        name: "Persona 201",
        status: "si",
        party_size: 1,
        rsvp_token: null,
      }),
    (err: unknown) => err instanceof ErrorDb && err.code === "cupo_lleno",
  );
});

test("excedeTopeInicios permite hasta 40 y bloquea en 41; limpiarTitulo quita \\p{Cf} y saltos", () => {
  assert.equal(excedeTopeInicios(40), false);
  assert.equal(excedeTopeInicios(41), true);
  assert.equal(
    limpiarTitulo("Posada\n\u200Bde\uFEFF amigos"),
    "Posada de amigos",
  );
});

test("limpiarValorEnv quita espacios y comillas sobrantes", () => {
  assert.equal(limpiarValorEnv('  "mi-llave"  '), "mi-llave");
  assert.equal(limpiarValorEnv("  'mi-llave' "), "mi-llave");
  assert.equal(limpiarValorEnv(undefined), "");
});

test("normalizarSupabaseUrl quita espacios, comillas, barras al final y /rest/v1", () => {
  assert.equal(
    normalizarSupabaseUrl(' "https://ejemplo.supabase.co/rest/v1/" '),
    "https://ejemplo.supabase.co",
  );
  assert.equal(
    normalizarSupabaseUrl("https://ejemplo.supabase.co///"),
    "https://ejemplo.supabase.co",
  );
  assert.equal(
    normalizarSupabaseUrl("https://ejemplo.supabase.co"),
    "https://ejemplo.supabase.co",
  );
});

test("con el cupo por debajo, quien ya dijo que sí confirma sus lugares y nadie pide más", () => {
  const evento = { rsvp_open: true, capacity: 3 }; // Ya van 5.
  const pedir = (name: string, party_size: number) =>
    evaluarRsvp(evento, INVITADOS_BASE, {
      name,
      status: "si",
      party_size,
      rsvp_token: null,
    });
  assert.equal(pedir("Mariana", 2).attendingDespues, 5);
  assert.equal(pedir("Mariana", 1).attendingDespues, 4);
  assert.throws(() => pedir("Mariana", 3), ErrorDb);
  assert.throws(() => pedir("Beto", 1), ErrorDb);

  const talvez = INVITADOS_BASE.map((g) =>
    g.name === "Mariana" ? { ...g, status: "talvez" as const } : g,
  );
  assert.throws(
    () =>
      evaluarRsvp(evento, talvez, {
        name: "Mariana",
        status: "si",
        party_size: 2,
        rsvp_token: null,
      }),
    ErrorDb,
  );
});

test("generarSlug no deja doble guion al recortar un título largo", () => {
  assert.doesNotMatch(generarSlug(`${"a".repeat(49)} fiesta`), /--/);
});

test("quien confirma con apellido es la misma persona del chat, si no hay otra igual", () => {
  const evento = { rsvp_open: true, capacity: 5 };
  const solicitud = {
    name: "Mariana López",
    status: "si" as const,
    party_size: 2,
    rsvp_token: null,
  };
  const res = evaluarRsvp(evento, INVITADOS_BASE, solicitud);
  assert.equal(res.existente?.id, INVITADOS_BASE[0].id);
  assert.equal(res.attendingDespues, 5);

  const dos = [
    { ...INVITADOS_BASE[0], name: "Mariana L", name_key: "mariana l" },
    {
      ...INVITADOS_BASE[0],
      id: "00000000-0000-4000-8000-000000000003",
      name: "Mariana R",
      name_key: "mariana r",
    },
  ];
  assert.equal(
    evaluarRsvp({ rsvp_open: true, capacity: null }, dos, {
      ...solicitud,
      name: "Mariana",
    }).existente,
    null,
  );
});

test("un nombre que se queda sin letras se rechaza en lugar de romper el panel", () => {
  for (const name of ["^", "´", "`", "¨ ^"]) {
    assert.throws(
      () =>
        evaluarRsvp({ rsvp_open: true, capacity: null }, INVITADOS_BASE, {
          name,
          status: "si",
          party_size: 1,
          rsvp_token: null,
        }),
      (err: unknown) =>
        err instanceof ErrorDb && err.code === "datos_invalidos",
    );
  }
});

test("quien ya confirmó y vuelve desde otro navegador con el mismo nombre no se cuenta dos veces", () => {
  const res = evaluarRsvp({ rsvp_open: true, capacity: null }, INVITADOS_BASE, {
    name: "karla",
    status: "si",
    party_size: 3,
    rsvp_token: null,
  });
  assert.equal(res.existente?.id, INVITADOS_BASE[1].id);
  assert.equal(res.attendingDespues, 5);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { CambiosEvento, ErrorDb, evaluarRsvp, generarSlug } from "./db";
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

test("generarSlug limpia acentos y agrega sufijo corto de 4 caracteres", () => {
  const slug = generarSlug("Carne Asada del Sábado");
  assert.match(slug, /^carne-asada-del-sabado-[0-9a-f]{4}$/);
});

test("generarSlug usa respaldo cuando el título es null o vacío", () => {
  assert.match(generarSlug(null), /^evento-[0-9a-f]{4}$/);
  assert.match(generarSlug("!!!"), /^evento-[0-9a-f]{4}$/);
});

test("CambiosEvento valida horas y rechaza formatos inválidos", () => {
  assert.deepEqual(CambiosEvento.parse({ time: "20:00" }), { time: "20:00" });
  assert.ok(!CambiosEvento.safeParse({ time: "8 PM" }).success);
});

test("evaluarRsvp deduplica por name_key cuando el invitado vino del chat", () => {
  const res = evaluarRsvp(
    { rsvp_open: true, capacity: 10 },
    INVITADOS_BASE,
    { name: "  MARÍANA ", status: "si", party_size: 2, rsvp_token: null },
  );
  assert.equal(res.existente?.id, INVITADOS_BASE[0].id);
  assert.equal(res.attendingDespues, 5);
});

test("evaluarRsvp no pisa a otro invitado ya confirmado en web sin rsvp_token", () => {
  const res = evaluarRsvp(
    { rsvp_open: true, capacity: 10 },
    INVITADOS_BASE,
    { name: "Karla", status: "si", party_size: 1, rsvp_token: null },
  );
  assert.equal(res.existente, null);
  assert.equal(res.attendingDespues, 6);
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

test("evaluarRsvp bloquea si se llena el cupo o faltan lugares", () => {
  assert.throws(
    () =>
      evaluarRsvp({ rsvp_open: true, capacity: 5 }, INVITADOS_BASE, {
        name: "Beto",
        status: "si",
        party_size: 1,
        rsvp_token: null,
      }),
    (err: unknown) => err instanceof ErrorDb && err.code === "cupo_lleno",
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

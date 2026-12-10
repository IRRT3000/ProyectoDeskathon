import assert from "node:assert/strict";
import { test } from "node:test";
import * as falsos from "./datos-falsos";
import * as s from "./schema";

test("los datos falsos cumplen el contrato", () => {
  s.Extraction.parse(falsos.extraccionEsperada);
  s.IntakeResponse.parse(falsos.intakeFalso);
  s.PanelResponse.parse(falsos.panelFalso);
  s.PublicEvent.parse(falsos.eventoPublicoFalso);
  s.ChatResponse.parse(falsos.chatFalso);
});

test("los secretos no pasan a lo que ven el invitado y el organizador", () => {
  const fila = { ...falsos.eventoFalso, admin_token: "x".repeat(24) };
  s.EventRow.parse(fila);
  assert.ok(!("admin_token" in s.Event.parse(fila)));
  assert.ok(!("admin_token" in s.PublicEvent.parse({ ...fila, attending: 0, full: false })));
  const invitado = { ...falsos.invitadosFalsos[0], rsvp_token: "secreto" };
  assert.ok(!("rsvp_token" in s.Guest.parse(invitado)));
});

test("toNameKey junta el mismo nombre escrito distinto", () => {
  assert.equal(s.toNameKey("  José  Ángel "), s.toNameKey("jose angel"));
  assert.notEqual(s.toNameKey("Ana"), s.toNameKey("Anabel"));
});

test("countGuests cuenta personas, no confirmaciones", () => {
  assert.deepEqual(s.countGuests(falsos.invitadosFalsos), {
    attending: 8,
    confirmed: 2,
    saidInChat: 3,
    maybe: 1,
    declined: 1,
  });
});

test("rechaza fechas, horas y respuestas mal formadas", () => {
  assert.ok(!s.LocalDate.safeParse("2026-02-30").success);
  assert.ok(!s.LocalTime.safeParse("24:00").success);
  assert.ok(!s.LocalTime.safeParse("5:00").success);
  assert.ok(!s.Answer.safeParse({ field: "time", value: "a las 5" }).success);
  assert.ok(!s.Answer.safeParse({ field: "address", value: "   " }).success);
});

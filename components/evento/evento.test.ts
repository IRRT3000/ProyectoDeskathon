import assert from "node:assert/strict";
import { test } from "node:test";
import { eventoPublicoFalso } from "@/lib/datos-falsos";
import { ErrorApi, responder } from "./api";
import { busquedaMapa, enlaceMapa, fechaLarga, horaCorta, lugar, mapaChico } from "./formato";
import { interpretar, yaTenias } from "./guardado";

test("la fecha no cambia de día en ninguna zona horaria", () => {
  const original = process.env.TZ;
  for (const zona of ["America/Mexico_City", "UTC", "Pacific/Kiritimati", "Pacific/Pago_Pago"]) {
    process.env.TZ = zona;
    assert.equal(fechaLarga("2026-12-19"), "sábado 19 de diciembre", zona);
  }
  process.env.TZ = original;
});

test("la hora se lee en formato de 12 horas", () => {
  assert.equal(horaCorta("17:00"), "5:00 p.m.");
  assert.equal(horaCorta("00:30"), "12:30 a.m.");
  assert.equal(horaCorta("12:05"), "12:05 p.m.");
});

test("el lugar no repite el nombre en la dirección", () => {
  const parque = { nombre: "Parque Metropolitano", detalle: "Zapopan, Jalisco" };
  assert.deepEqual(lugar("Parque Metropolitano", "Parque Metropolitano, Zapopan, Jalisco"), parque);
  assert.deepEqual(lugar(null, "Parque Metropolitano, Zapopan, Jalisco"), parque);
  assert.deepEqual(lugar("El parque", "Parque Metropolitano, Zapopan, Jalisco"), parque);
  assert.equal(lugar("La casona", "Reforma 12, Zapopan").nombre, "La casona");
  // Casos reales: se repetía por un acento, o porque el agente puso "Casa del organizador".
  assert.deepEqual(lugar("Salón Los Arcos", "Salon Los Arcos, Av Vallarta 2000"), {
    nombre: "Salón Los Arcos",
    detalle: "Av Vallarta 2000",
  });
  for (const generico of ["Casa del organizador", "casa de la anfitriona", "Casa del anfitrión", "Casa"]) {
    assert.deepEqual(lugar(generico, "Casa de Ian, Calle Roble 45, Centro"), {
      nombre: "Casa de Ian",
      detalle: "Calle Roble 45, Centro",
    });
  }
  assert.equal(lugar("El salón", "Salon Los Arcos, Av Vallarta 2000").nombre, "Salon Los Arcos");
  assert.equal(lugar("El jardín", "Jardin Hidalgo, Coyoacán").detalle, "Coyoacán");
  assert.deepEqual(lugar("Mi casa", "Calle Hidalgo 45"), { nombre: "Mi casa", detalle: "Calle Hidalgo 45" });
  assert.deepEqual(lugar("parque méxico", "Parque Mexico"), { nombre: "parque méxico", detalle: null });
  assert.deepEqual(lugar("Casa", "Casablanca 12"), { nombre: "Casa", detalle: "Casablanca 12" });
  assert.match(enlaceMapa("Río #5 & Mar"), /query=R%C3%ADo%20%235%20%26%20Mar$/);
  // Lo que ya viene dentro del nombre no se repite en la dirección.
  assert.deepEqual(lugar("la cancha del Parque Colomos", "Parque Colomos, Guadalajara"), {
    nombre: "la cancha del Parque Colomos",
    detalle: "Guadalajara",
  });
  assert.deepEqual(
    lugar("Cancha de la Unidad Deportiva Revolución", "Unidad Deportiva Revolucion, Guadalajara"),
    { nombre: "Cancha de la Unidad Deportiva Revolución", detalle: "Guadalajara" },
  );
  assert.deepEqual(
    lugar("Cancha del Parque Colomos", "Cancha del Parque Colomos, Parque Colomos, Guadalajara"),
    { nombre: "Cancha del Parque Colomos", detalle: "Guadalajara" },
  );
  // "Parque" solo no es todo "Parque Colomos": se queda.
  assert.equal(lugar("Mi parque", "Parque Colomos, Guadalajara").detalle, "Parque Colomos, Guadalajara");
});

test("solo se usa una respuesta guardada si está completa", () => {
  const buena = { name: "Ana", status: "si", party_size: 2, rsvp_token: "abc" };
  assert.deepEqual(interpretar(JSON.stringify(buena)), buena);
  for (const mala of [null, "", "{", "{}", JSON.stringify({ ...buena, status: "quizá" })]) {
    assert.equal(interpretar(mala), null);
  }
});

test("confirmar a alguien del chat no lo cuenta dos veces", async () => {
  const solicitud = { status: "si" as const, party_size: 1, rsvp_token: null };
  const abierto = { slug: eventoPublicoFalso.slug, full: false, attending: 8 };
  assert.equal((await responder(abierto, { ...solicitud, name: "Beto" })).attending, 8);
  assert.equal((await responder(abierto, { ...solicitud, name: "Ana" })).attending, 9);
});

test("con cupo lleno solo confirma quien ya había dicho que sí", async () => {
  const lleno = { slug: "x", full: true, attending: 20 };
  const solicitud = { status: "si" as const, party_size: 1, rsvp_token: null };
  await responder(lleno, { ...solicitud, name: "Chuy" });
  await assert.rejects(responder(lleno, { ...solicitud, name: "Ana" }), ErrorApi);
  await assert.rejects(responder(lleno, { ...solicitud, name: "Chuy", party_size: 4 }), ErrorApi);
  await responder(lleno, { ...solicitud, name: "Ana", status: "no" });
});

test("el celular recuerda a los acompañantes aunque cambie de opinión", () => {
  const cambio = { name: "Ana", status: "no", party_size: 1, rsvp_token: "abc", cuantos: 3 };
  assert.equal(interpretar(JSON.stringify(cambio))?.cuantos, 3);
  // Una respuesta guardada antes de este cambio sigue sirviendo.
  assert.equal(interpretar(JSON.stringify({ ...cambio, cuantos: undefined }))?.name, "Ana");
});

test("al cambiar su respuesta, ve lo que ya tenía", () => {
  assert.equal(yaTenias({ status: "si", party_size: 2 }), "Ya tienes lugar para 2. Cambia lo que quieras.");
  assert.equal(yaTenias({ status: "si", party_size: 1 }), "Ya tienes tu lugar. Cambia lo que quieras.");
  assert.equal(yaTenias({ status: "talvez", party_size: 1 }), "Dijiste que tal vez. Cambia lo que quieras.");
  assert.equal(yaTenias({ status: "no", party_size: 1 }), "Dijiste que no puedes. Cambia lo que quieras.");
});

test("el mapa busca en Jalisco si la dirección no dice estado ni país", () => {
  assert.equal(busquedaMapa("Calle Pino 23, Tlaquepaque"), "Calle Pino 23, Tlaquepaque, Jalisco, México");
  assert.equal(
    busquedaMapa("Calle Hidalgo 245, Col. Americana, Guadalajara"),
    "Calle Hidalgo 245, Col. Americana, Guadalajara, Jalisco, México",
  );
  assert.equal(busquedaMapa("Parque Colomos"), "Parque Colomos, Jalisco, México");
  // Ya trae estado o país: tal cual.
  for (const completa of [
    "Av. Vallarta 2000, Zapopan, Jal.",
    "Calle Pino 23, Tlaquepaque, Jalisco",
    "Reforma 222, CDMX",
    "Av. Constitución 100, Monterrey, N.L.",
    "Calle Roble 45, Querétaro, México",
  ]) {
    assert.equal(busquedaMapa(completa), completa);
  }
  assert.match(mapaChico("Calle Pino 23, Tlaquepaque"), /q=Calle%20Pino%2023%2C%20Tlaquepaque%2C%20Jalisco%2C%20M%C3%A9xico&/);
  // El enlace para abrir Google Maps no cambia: ahí el celular sí sabe dónde estás.
  assert.match(enlaceMapa("Calle Pino 23, Tlaquepaque"), /Tlaquepaque$/);
});

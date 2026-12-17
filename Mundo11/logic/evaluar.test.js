import assert from "node:assert/strict";
import test from "node:test";
import { evaluarIntento, limitaLetrasRepetidas } from "./evaluar.js";

test("consume una sola N de BENZEMA", () => {
  assert.deepEqual(evaluarIntento("BENMENA", "BENZEMA"), [
    "exact", "exact", "exact", "present", "exact", "absent", "exact",
  ]);
});

test("reserva la A de BENZEMA que ya está en posición exacta", () => {
  assert.deepEqual(evaluarIntento("MENAVAA", "BENZEMA"), [
    "present", "exact", "exact", "absent", "absent", "absent", "exact",
  ]);
});

test("no pinta más amarillos que apariciones disponibles", () => {
  assert.deepEqual(evaluarIntento("AAAAA", "ALABA"), [
    "exact", "absent", "exact", "absent", "exact",
  ]);
});

test("detecta cuando un intento excede las repeticiones de la respuesta", () => {
  assert.equal(limitaLetrasRepetidas("BENMENA", "BENZEMA"), true);
  assert.equal(limitaLetrasRepetidas("BENZEMA", "BENZEMA"), false);
});

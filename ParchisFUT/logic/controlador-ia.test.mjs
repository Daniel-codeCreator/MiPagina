import assert from "node:assert/strict";
import test from "node:test";

import {
  PORCENTAJE_ERROR_IA_PREDETERMINADO,
  crearControladorIA,
  decidirAciertoIA,
  normalizarPorcentajeErrorIA,
  seleccionarOpcionIncorrecta,
} from "./controlador-ia.mjs";

test("el porcentaje de error predeterminado es 48", () => {
  assert.equal(PORCENTAJE_ERROR_IA_PREDETERMINADO, 48);
  assert.equal(normalizarPorcentajeErrorIA(undefined), 48);
});

test("limita el porcentaje al rango de 0 a 100", () => {
  assert.equal(normalizarPorcentajeErrorIA(-1), 0);
  assert.equal(normalizarPorcentajeErrorIA(35), 35);
  assert.equal(normalizarPorcentajeErrorIA(101), 100);
});

test("reemplaza valores inválidos por el predeterminado", () => {
  for (const valor of [null, "35", Number.NaN, Number.POSITIVE_INFINITY, {}, []]) {
    assert.equal(normalizarPorcentajeErrorIA(valor), 48);
  }
});

test("0 siempre acierta y 100 siempre falla", () => {
  assert.equal(decidirAciertoIA(0, 0), true);
  assert.equal(decidirAciertoIA(0, 0.999), true);
  assert.equal(decidirAciertoIA(100, 0), false);
  assert.equal(decidirAciertoIA(100, 1), false);
});

test("decide de forma determinista con el valor aleatorio inyectado", () => {
  assert.equal(decidirAciertoIA(48, 0.47), false);
  assert.equal(decidirAciertoIA(48, 0.48), true);
});

test("la opción incorrecta nunca coincide con la correcta", () => {
  for (let correcta = 0; correcta < 4; correcta += 1) {
    for (const azar of [0, 0.25, 0.5, 0.75, 0.999]) {
      const seleccionada = seleccionarOpcionIncorrecta(4, correcta, azar);
      assert.notEqual(seleccionada, correcta);
      assert.ok(seleccionada >= 0 && seleccionada < 4);
    }
  }
});

test("cancelar invalida una acción automática ya programada", () => {
  const partida = { turn: 1, phase: "roll" };
  let callbackProgramado;
  let lanzamientos = 0;
  const controlador = crearControladorIA(
    {
      getGame: () => partida,
      isAITurn: () => true,
      rollAndAsk: () => {
        lanzamientos += 1;
      },
    },
    {
      programarTemporizador: (callback) => {
        callbackProgramado = callback;
        return 1;
      },
      cancelarTemporizador: () => {},
    },
  );

  controlador.reanudarTurno();
  controlador.cancelar();
  callbackProgramado();

  assert.equal(lanzamientos, 0);
});

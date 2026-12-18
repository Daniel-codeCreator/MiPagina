export const PORCENTAJE_ERROR_IA_PREDETERMINADO = 48;

export function normalizarPorcentajeErrorIA(
  valor,
  predeterminado = PORCENTAJE_ERROR_IA_PREDETERMINADO,
) {
  if (typeof valor !== "number" || !Number.isFinite(valor)) return predeterminado;
  return Math.min(100, Math.max(0, valor));
}

export function decidirAciertoIA(porcentajeError, valorAleatorio) {
  const error = normalizarPorcentajeErrorIA(porcentajeError);
  if (error === 0) return true;
  if (error === 100) return false;
  return valorAleatorio >= error / 100;
}

export function seleccionarOpcionIncorrecta(
  cantidadOpciones,
  indiceCorrecto,
  valorAleatorio,
) {
  const incorrectas = Array.from({ length: cantidadOpciones }, (_, indice) => indice)
    .filter((indice) => indice !== indiceCorrecto);
  if (!incorrectas.length) return null;
  const posicion = Math.max(
    0,
    Math.min(
      incorrectas.length - 1,
      Math.floor(valorAleatorio * incorrectas.length),
    ),
  );
  return incorrectas[posicion];
}

if (typeof window !== "undefined") {
  window.PARCHISFUT_PORCENTAJE_ERROR_IA = normalizarPorcentajeErrorIA(
    window.PARCHISFUT_PORCENTAJE_ERROR_IA,
  );
}

export function crearControladorIA(
  dependencias,
  {
    azar = Math.random,
    programarTemporizador = (callback, delay) => window.setTimeout(callback, delay),
    cancelarTemporizador = (id) => window.clearTimeout(id),
  } = {},
) {
  const {
    getGame,
    isAITurn,
    getPendingQuestion,
    saveGame,
    renderQuestionModal,
    showQuestionResult,
    addLog,
    unlockMovement,
    clearQuestion,
    advanceTurn,
    rollAndAsk,
    movePiece,
    renderGame,
    canMovePiece,
    globalTrackIndex,
    isSafeCell,
    getFinishProgress,
    getTrackLength,
    getColorStart,
  } = dependencias;

  let temporizador = null;
  let token = 0;

  function cancelar() {
    if (temporizador !== null) cancelarTemporizador(temporizador);
    temporizador = null;
    token += 1;
  }

  function programar(callback, delay = 850) {
    cancelar();
    if (!isAITurn()) return;
    const partida = getGame();
    const turno = partida.turn;
    const fase = partida.phase;
    const tokenProgramado = token;
    temporizador = programarTemporizador(() => {
      temporizador = null;
      const actual = getGame();
      if (
        tokenProgramado !== token ||
        actual !== partida ||
        actual?.turn !== turno ||
        actual?.phase !== fase ||
        !isAITurn()
      ) return;
      callback();
    }, delay);
  }

  function puntuarMovimiento(indiceJugador, indiceFicha) {
    const partida = getGame();
    const jugador = partida.players[indiceJugador];
    const anterior = jugador.pieces[indiceFicha];
    const progreso = anterior === -1 ? 0 : anterior + partida.roll;
    // Los saltos de magnitud conservan la prioridad; el alcance rival desempata a la baja.
    let puntuacion = progreso;
    if (progreso === getFinishProgress()) puntuacion += 1000000;

    if (progreso <= 51) {
      const destino = globalTrackIndex(jugador, progreso);
      if (!isSafeCell(destino)) {
        const capturas = partida.players.reduce((total, rival, indiceRival) => {
          if (indiceRival === indiceJugador) return total;
          return total + rival.pieces.filter(
            (progresoRival) =>
              progresoRival >= 0 &&
              progresoRival <= 51 &&
              globalTrackIndex(rival, progresoRival) === destino,
          ).length;
        }, 0);
        if (capturas) puntuacion += 100000 + capturas;

        const amenazada = partida.players.some((rival, indiceRival) =>
          indiceRival !== indiceJugador && rival.pieces.some((progresoRival) => {
            if (progresoRival < 0 || progresoRival > 50) return false;
            const progresoDestino =
              (destino - getColorStart(rival.color) + getTrackLength()) % getTrackLength();
            const distancia = progresoDestino - progresoRival;
            return distancia >= 1 && distancia <= 6;
          }),
        );
        if (amenazada) puntuacion -= 25;
      } else {
        puntuacion += 100;
      }
    }

    if (anterior <= 51 && anterior >= 0 && progreso >= 52) puntuacion += 10000;
    if (anterior === -1) puntuacion += 1000;
    return puntuacion;
  }

  function elegirFicha() {
    const partida = getGame();
    const jugador = partida.players[partida.turn];
    const legales = jugador.pieces
      .map((_, indice) => indice)
      .filter((indice) => canMovePiece(jugador, indice, partida.roll));
    if (!legales.length) return null;
    const puntuadas = legales.map((indice) => ({
      indice,
      puntuacion: puntuarMovimiento(partida.turn, indice),
    }));
    const mejorPuntuacion = Math.max(...puntuadas.map(({ puntuacion }) => puntuacion));
    const mejores = puntuadas.filter(({ puntuacion }) => puntuacion === mejorPuntuacion);
    return mejores[Math.floor(azar() * mejores.length)].indice;
  }

  function comenzarRespuesta() {
    const partida = getGame();
    if (!isAITurn() || partida.phase !== "answer") return;
    const pregunta = getPendingQuestion();
    const acierta = decidirAciertoIA(
      normalizarPorcentajeErrorIA(window.PARCHISFUT_PORCENTAJE_ERROR_IA),
      azar(),
    );
    partida.aiAnswer = {
      selectedIndex: acierta
        ? pregunta.answer
        : seleccionarOpcionIncorrecta(pregunta.options.length, pregunta.answer, azar()),
      revealed: false,
    };
    saveGame();
    renderQuestionModal({ automated: true });
    programar(revelarRespuesta, 1050);
  }

  function revelarRespuesta() {
    const partida = getGame();
    if (!isAITurn() || partida.phase !== "answer" || !partida.aiAnswer) return;
    const pregunta = getPendingQuestion();
    partida.aiAnswer.revealed = true;
    saveGame();
    renderQuestionModal({ automated: true, selectedIndex: partida.aiAnswer.selectedIndex });
    showQuestionResult(
      partida.aiAnswer.selectedIndex === pregunta.answer,
      partida.aiAnswer.selectedIndex,
      true,
    );
    programar(terminarRespuesta, 2100);
  }

  function terminarRespuesta() {
    const partida = getGame();
    if (!isAITurn() || partida.phase !== "answer" || !partida.aiAnswer) return;
    const pregunta = getPendingQuestion();
    const jugador = partida.players[partida.turn];
    const acierta = partida.aiAnswer.selectedIndex === pregunta.answer;
    partida.aiAnswer = null;
    if (acierta) {
      addLog(jugador, "Acertó la pregunta y conservó la tirada.");
      unlockMovement(true);
    } else {
      addLog(jugador, "Falló la pregunta y perdió el turno.");
      partida.pendingQuestion = null;
      clearQuestion();
      saveGame();
      advanceTurn(true);
    }
  }

  function reanudarTurno() {
    const partida = getGame();
    if (!isAITurn()) {
      cancelar();
      return;
    }
    if (partida.phase === "roll") programar(() => rollAndAsk(true), 650);
    else if (partida.phase === "answer") {
      if (!partida.aiAnswer) programar(comenzarRespuesta, 350);
      else {
        const pregunta = getPendingQuestion();
        if (partida.aiAnswer.revealed) {
          renderQuestionModal({
            automated: true,
            selectedIndex: partida.aiAnswer.selectedIndex,
          });
          showQuestionResult(
            partida.aiAnswer.selectedIndex === pregunta.answer,
            partida.aiAnswer.selectedIndex,
            true,
          );
          programar(terminarRespuesta, 2100);
        } else {
          renderQuestionModal({ automated: true });
          programar(revelarRespuesta, 1050);
        }
      }
    } else if (partida.phase === "choose") {
      programar(() => {
        const indiceFicha = elegirFicha();
        if (indiceFicha === null) {
          partida.phase = "blocked";
          saveGame();
          renderGame();
          reanudarTurno();
          return;
        }
        movePiece(indiceFicha, true);
      });
    } else if (partida.phase === "blocked") {
      programar(() => advanceTurn(true), 700);
    }
  }

  return { cancelar, reanudarTurno };
}

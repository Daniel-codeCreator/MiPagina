export function crearControladorJugador(dependencias) {
  const {
    getGame,
    isAITurn,
    isBusy,
    getPendingQuestion,
    getCurrentQuestion,
    clearQuestion,
    saveGame,
    renderQuestionModal,
    showQuestionResult,
    addLog,
    rollAndAsk,
    unlockMovement,
    advanceTurn,
    movePiece,
    elements,
  } = dependencias;

  function puedeInteractuar() {
    return Boolean(getGame() && !isAITurn());
  }

  function abrirPregunta() {
    const partida = getGame();
    if (!partida || partida.phase !== "answer" || isAITurn()) return;
    getPendingQuestion();
    saveGame();
    renderQuestionModal();
    window.setTimeout(
      () => document.querySelector('input[name="answer"]')?.focus(),
      50,
    );
  }

  elements.questionButton.addEventListener("click", () => {
    const partida = getGame();
    if (!puedeInteractuar() || isBusy()) return;
    if (partida.phase === "blocked") advanceTurn();
    else if (partida.phase === "answer") abrirPregunta();
    else rollAndAsk();
  });

  elements.questionForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const partida = getGame();
    const pregunta = getCurrentQuestion();
    if (!puedeInteractuar() || partida.phase !== "answer" || !pregunta) return;
    const seleccionada = document.querySelector('input[name="answer"]:checked');
    if (!seleccionada) return;
    const indiceSeleccionado = Number(seleccionada.value);
    const acierta = indiceSeleccionado === pregunta.answer;
    if (!acierta) {
      addLog(partida.players[partida.turn], "Falló la pregunta y perdió el turno.");
      saveGame();
    }
    showQuestionResult(acierta, indiceSeleccionado);
  });

  elements.questionFeedback.addEventListener("click", (event) => {
    const partida = getGame();
    if (!puedeInteractuar() || partida.phase !== "answer") return;
    const button = event.target.closest("[data-question-action]");
    if (!button) return;
    if (button.dataset.questionAction === "move") unlockMovement();
    else {
      partida.pendingQuestion = null;
      clearQuestion();
      advanceTurn();
    }
  });

  elements.board.addEventListener("click", (event) => {
    if (!puedeInteractuar()) return;
    const piece = event.target.closest(".board-piece.selectable");
    if (piece) movePiece(Number(piece.dataset.piece));
  });

  elements.board.addEventListener("keydown", (event) => {
    if (!puedeInteractuar() || (event.key !== "Enter" && event.key !== " ")) return;
    const piece = event.target.closest(".board-piece.selectable");
    if (!piece) return;
    event.preventDefault();
    movePiece(Number(piece.dataset.piece));
  });

  elements.pieceChoices.addEventListener("click", (event) => {
    if (!puedeInteractuar()) return;
    const button = event.target.closest("[data-piece-choice]");
    if (button && !button.disabled) movePiece(Number(button.dataset.pieceChoice));
  });

  return { abrirPregunta };
}

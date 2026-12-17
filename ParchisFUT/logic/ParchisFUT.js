async function iniciarParchisFUT() {
  const response = await fetch("data/questions.json?v=3");
  if (!response.ok) throw new Error("No se pudo cargar el banco de preguntas");
  const questionData = await response.json();
  const questions = questionData.questions || [];
  if (questions.length < 20) throw new Error("El banco necesita al menos 20 preguntas");

  const STORAGE_KEY = "parchis_fut_partida_v1";
  const PIECES_PER_PLAYER = 4;
  const FINISH_PROGRESS = 58;
  // Puntos de cada cara (posiciones 1-9 de una cuadrícula 3x3) y giro para mostrarla al frente
  const DICE_PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  const DICE_ROTATION = { 1: [0, 0], 2: [-90, 0], 3: [0, -90], 4: [0, 90], 5: [90, 0], 6: [0, 180] };
  const ROLL_MS = 1300;
  const AI_DELAY_MS = 850;
  const AI_ACCURACY = 0.78;
  const COLOR_ORDER = ["red", "yellow", "blue", "green"];
  const COLORS = {
    red: { label: "Rojo", hex: "#ef3d55", dark: "#8f1729", start: 40 },
    blue: { label: "Azul", hex: "#2789f3", dark: "#12519a", start: 27 },
    yellow: { label: "Amarillo", hex: "#f5c52e", dark: "#a97800", start: 14 },
    green: { label: "Verde", hex: "#32c77a", dark: "#137442", start: 1 },
  };
  const SAFE_CELLS = new Set([1, 9, 14, 22, 27, 35, 40, 48]);

  const setupScreen = document.getElementById("setupScreen");
  const gameScreen = document.getElementById("gameScreen");
  const questionModal = document.getElementById("questionModal");
  const winnerModal = document.getElementById("winnerModal");

  let playerCount = 2;
  let gameMode = "local";
  let draftPlayers = COLOR_ORDER.map((color, index) => ({
    name: "",
    color,
    placeholder: `Jugador ${index + 1}`,
  }));
  let currentQuestion = null;
  let movingPiece = false;
  let rolling = false;
  let diceSpins = 0;
  let aiTimer = null;
  let aiToken = 0;
  let moveToken = 0;

  function renderDice(value) {
    const dice = document.getElementById("dice");
    if (!dice.querySelector(".cube")) {
      const faces = Object.entries(DICE_PIPS)
        .map(([face, pips]) => `<div class="face face-${face}">${pips.map((cell) => `<i class="pip p${cell}"></i>`).join("")}</div>`)
        .join("");
      dice.innerHTML = `<div class="cube-tilt"><div class="cube">${faces}</div></div>`;
    }
    const [x, y] = DICE_ROTATION[value || 1];
    const turn = diceSpins * 360;
    dice.querySelector(".cube").style.transform = `rotateX(${turn + x}deg) rotateY(${turn + y}deg)`;
    dice.classList.toggle("idle", !value);
    dice.setAttribute("aria-label", value ? `Dado: ${value}` : "Dado sin lanzar");
  }

  function freshPieces() {
    return Array.from({ length: PIECES_PER_PLAYER }, () => -1);
  }

  function readGame() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!saved?.players?.length || !Array.isArray(saved.players)) return null;
      if (saved.players.length < 2 || saved.players.length > 4) return null;
      saved.players = saved.players.map((player) => ({
        ...player,
        isAI: player.isAI === true,
        pieces:
          Array.isArray(player.pieces) && player.pieces.length === PIECES_PER_PLAYER
            ? player.pieces
            : freshPieces(),
      }));
      saved.usedQuestions = Array.isArray(saved.usedQuestions)
        ? saved.usedQuestions
        : [];
      saved.recentQuestions = Array.isArray(saved.recentQuestions)
        ? saved.recentQuestions.slice(-2)
        : [];
      saved.log = Array.isArray(saved.log) ? saved.log : [];
      if (saved.winner === undefined) saved.winner = null;
      const hasWinner = Number.isInteger(saved.winner) && saved.players[saved.winner];
      if (!hasWinner) saved.winner = null;
      saved.phase = hasWinner
        ? "finished"
        : ["answer", "choose", "blocked"].includes(saved.phase) && saved.roll
          ? saved.phase
          : "roll";
      if (saved.phase === "roll" || saved.phase === "finished") saved.roll = null;
      if (
        !Number.isInteger(saved.pendingQuestion) ||
        saved.pendingQuestion < 0 ||
        saved.pendingQuestion >= questions.length
      ) saved.pendingQuestion = null;
      const validAIAnswer =
        saved.phase === "answer" &&
        saved.players[saved.turn]?.isAI &&
        Number.isInteger(saved.pendingQuestion) &&
        saved.aiAnswer &&
        Number.isInteger(saved.aiAnswer.selectedIndex) &&
        saved.aiAnswer.selectedIndex >= 0 &&
        saved.aiAnswer.selectedIndex < 4 &&
        typeof saved.aiAnswer.revealed === "boolean";
      if (!validAIAnswer) saved.aiAnswer = null;
      return saved;
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
  }

  let game = readGame();

  function saveGame() {
    if (game) localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
  }

  function isAITurn() {
    return Boolean(game && game.winner === null && game.players[game.turn]?.isAI);
  }

  function cancelAI() {
    if (aiTimer !== null) window.clearTimeout(aiTimer);
    aiTimer = null;
    aiToken += 1;
  }

  function scheduleAI(callback, delay = AI_DELAY_MS) {
    cancelAI();
    if (!isAITurn()) return;
    const match = game;
    const turn = game.turn;
    const phase = game.phase;
    const token = aiToken;
    aiTimer = window.setTimeout(() => {
      aiTimer = null;
      if (
        token !== aiToken ||
        game !== match ||
        game.turn !== turn ||
        game.phase !== phase ||
        !isAITurn()
      ) return;
      callback();
    }, delay);
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function boardCell(column, row) {
    return { x: column * 50 + 25, y: row * 50 + 25, column, row };
  }

  const TRACK_GRID = [
    ...Array.from({ length: 6 }, (_, index) => [6, index]),
    ...Array.from({ length: 6 }, (_, index) => [5 - index, 6]),
    [0, 7],
    ...Array.from({ length: 6 }, (_, index) => [index, 8]),
    ...Array.from({ length: 6 }, (_, index) => [6, 9 + index]),
    [7, 14],
    ...Array.from({ length: 6 }, (_, index) => [8, 14 - index]),
    ...Array.from({ length: 6 }, (_, index) => [9 + index, 8]),
    [14, 7],
    ...Array.from({ length: 6 }, (_, index) => [14 - index, 6]),
    ...Array.from({ length: 6 }, (_, index) => [8, 5 - index]),
    [7, 0],
  ];
  const TRACK = TRACK_GRID.map(([column, row]) => boardCell(column, row));
  const HOME_POSITIONS = {
    red: [
      { x: 550, y: 100 },
      { x: 650, y: 100 },
      { x: 550, y: 200 },
      { x: 650, y: 200 },
    ],
    blue: [
      { x: 550, y: 550 },
      { x: 650, y: 550 },
      { x: 550, y: 650 },
      { x: 650, y: 650 },
    ],
    yellow: [
      { x: 100, y: 550 },
      { x: 200, y: 550 },
      { x: 100, y: 650 },
      { x: 200, y: 650 },
    ],
    green: [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
      { x: 100, y: 200 },
      { x: 200, y: 200 },
    ],
  };
  const HOME_LANES = {
    red: Array.from({ length: 6 }, (_, index) => boardCell(13 - index, 7)),
    blue: Array.from({ length: 6 }, (_, index) => boardCell(7, 13 - index)),
    yellow: Array.from({ length: 6 }, (_, index) => boardCell(1 + index, 7)),
    green: Array.from({ length: 6 }, (_, index) => boardCell(7, 1 + index)),
  };
  const GOAL_POSITIONS = {
    red: [
      { x: 388, y: 366 },
      { x: 406, y: 366 },
      { x: 388, y: 384 },
      { x: 406, y: 384 },
    ],
    blue: [
      { x: 366, y: 388 },
      { x: 384, y: 388 },
      { x: 366, y: 406 },
      { x: 384, y: 406 },
    ],
    yellow: [
      { x: 344, y: 366 },
      { x: 362, y: 366 },
      { x: 344, y: 384 },
      { x: 362, y: 384 },
    ],
    green: [
      { x: 366, y: 344 },
      { x: 384, y: 344 },
      { x: 366, y: 362 },
      { x: 384, y: 362 },
    ],
  };

  function globalTrackIndex(player, progress) {
    return (COLORS[player.color].start + progress) % TRACK.length;
  }

  function piecePosition(player, pieceIndex) {
    const progress = player.pieces[pieceIndex];
    return piecePositionAtProgress(player, pieceIndex, progress);
  }

  function piecePositionAtProgress(player, pieceIndex, progress) {
    if (progress === -1)
      return { ...HOME_POSITIONS[player.color][pieceIndex], key: `home-${player.id}-${pieceIndex}` };
    if (progress <= 51) {
      const globalIndex = globalTrackIndex(player, progress);
      return { ...TRACK[globalIndex], key: `track-${globalIndex}` };
    }
    if (progress < FINISH_PROGRESS) {
      const laneIndex = progress - 52;
      return { ...HOME_LANES[player.color][laneIndex], key: `lane-${player.color}-${laneIndex}` };
    }
    return { ...GOAL_POSITIONS[player.color][pieceIndex], key: `goal-${player.id}-${pieceIndex}` };
  }

  function canMovePiece(player, pieceIndex, roll) {
    const progress = player.pieces[pieceIndex];
    if (progress === FINISH_PROGRESS) return false;
    if (progress === -1) return true; // sale con cualquier número
    return progress + roll <= FINISH_PROGRESS;
  }

  function ensureUniqueDraftColors() {
    const used = new Set();
    draftPlayers.slice(0, playerCount).forEach((player) => {
      if (used.has(player.color))
        player.color = COLOR_ORDER.find((color) => !used.has(color));
      used.add(player.color);
    });
  }

  function validPieceIndexes() {
    if (!game || game.phase !== "choose" || !game.roll || isAITurn()) return [];
    const player = game.players[game.turn];
    return player.pieces
      .map((_, index) => index)
      .filter((index) => canMovePiece(player, index, game.roll));
  }

  function renderPlayerSetup() {
    ensureUniqueDraftColors();
    const usedColors = new Set(
      draftPlayers.slice(0, playerCount).map((player) => player.color),
    );
    document.getElementById("playerSetup").innerHTML = draftPlayers
      .slice(0, playerCount)
      .map(
        (player, index) => {
          const isAI = gameMode === "ai" && index > 0;
          const name = isAI ? `IA ${index}` : player.name;
          const colorControl = isAI
            ? `<span class="player-type" title="Color ${COLORS[player.color].label}">IA · ${COLORS[player.color].label}</span>`
            : `<div class="color-picker" aria-label="Color para ${player.placeholder}">${COLOR_ORDER.map((color) => `<button class="color-choice ${player.color === color ? "selected" : ""}" style="--choice:${COLORS[color].hex}" data-player-color="${index}" data-color="${color}" type="button" title="${COLORS[color].label}" ${usedColors.has(color) && player.color !== color ? "disabled" : ""}><span></span></button>`).join("")}</div>`;
          return `<article class="setup-player ${isAI ? "ai-player" : ""}" style="--player-color:${COLORS[player.color].hex}"><span class="setup-index">${String(index + 1).padStart(2, "0")}</span><label>${isAI ? "Participante automático" : "Nombre del jugador"}<input ${isAI ? "disabled" : `data-player-name="${index}"`} maxlength="18" autocomplete="off" placeholder="${player.placeholder}" value="${escapeHtml(name)}" ${isAI ? "" : "required"}></label>${colorControl}</article>`;
        },
      )
      .join("");
  }

  function playerSummary(player, index) {
    const finished = player.pieces.filter((piece) => piece === FINISH_PROGRESS).length;
    const active = game.turn === index && game.winner === null;
    return `<article class="player-summary ${active ? "active" : ""}" style="--player-color:${COLORS[player.color].hex}"><span>${escapeHtml(player.name.slice(0, 1).toUpperCase())}</span><div><strong>${escapeHtml(player.name)}</strong><small>${player.isAI ? "IA · " : ""}${finished}/4 en el estadio</small></div></article>`;
  }

  function staticBoardMarkup() {
    const bases = COLOR_ORDER.map((color) => {
      const zone = {
        green: { x: 0, y: 0 },
        red: { x: 450, y: 0 },
        yellow: { x: 0, y: 450 },
        blue: { x: 450, y: 450 },
      }[color];
      const slots = HOME_POSITIONS[color]
        .map(
          (position) =>
            `<circle class="home-slot" cx="${position.x}" cy="${position.y}" r="31"></circle>`,
        )
        .join("");
      return `<g class="home-base home-${color}" style="--base:${COLORS[color].hex}"><rect x="${zone.x + 5}" y="${zone.y + 5}" width="290" height="290" rx="18"></rect><rect class="home-inner" x="${zone.x + 32}" y="${zone.y + 32}" width="236" height="236" rx="14"></rect>${slots}<text x="${zone.x + 150}" y="${zone.y + 151}">${COLORS[color].label.toUpperCase()}</text></g>`;
    }).join("");
    const track = TRACK.map((position, index) => {
      const startColor = COLOR_ORDER.find((color) => COLORS[color].start === index);
      return `<g class="track-cell ${SAFE_CELLS.has(index) ? "safe" : ""} ${startColor ? `start-${startColor}` : ""}"><rect x="${position.x - 24}" y="${position.y - 24}" width="48" height="48" rx="2"></rect>${SAFE_CELLS.has(index) ? `<text x="${position.x}" y="${position.y + 5}">★</text>` : ""}</g>`;
    }).join("");
    const lanes = COLOR_ORDER.map((color) =>
      HOME_LANES[color]
        .map(
          (position) =>
            `<rect class="lane-cell lane-${color}" x="${position.x - 24}" y="${position.y - 24}" width="48" height="48" rx="2" style="--lane:${COLORS[color].hex}"></rect>`,
        )
        .join(""),
    ).join("");
    return `<svg class="board-svg" viewBox="0 0 750 750" role="group" aria-label="Tablero clásico de Parchís con 52 casillas y cuatro llegadas"><defs><filter id="pieceShadow"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-opacity=".45"></feDropShadow></filter></defs><rect class="board-base" x="2" y="2" width="746" height="746" rx="20"></rect>${bases}<path class="cross-base" d="M300 0H450V300H750V450H450V750H300V450H0V300H300Z"></path>${track}${lanes}<path class="goal-triangle goal-green" d="M300 300H450L375 375Z"></path><path class="goal-triangle goal-red" d="M450 300V450L375 375Z"></path><path class="goal-triangle goal-blue" d="M450 450H300L375 375Z"></path><path class="goal-triangle goal-yellow" d="M300 450V300L375 375Z"></path><circle class="goal-center" cx="375" cy="375" r="27"></circle><text class="goal-text" x="375" y="372">META</text><text class="goal-subtext" x="375" y="385">FUT</text><g id="boardPieces"></g></svg>`;
  }

  function renderPieces() {
    const valid = new Set(validPieceIndexes());
    const occupied = new Map();
    const descriptors = game.players.flatMap((player, playerIndex) =>
      player.pieces.map((_, pieceIndex) => {
        const position = piecePosition(player, pieceIndex);
        const current = occupied.get(position.key) || 0;
        occupied.set(position.key, current + 1);
        return { player, playerIndex, pieceIndex, position, overlap: current };
      }),
    );
    const offsets = [
      { x: 0, y: 0 },
      { x: -10, y: -8 },
      { x: 10, y: 8 },
      { x: -10, y: 10 },
    ];
    document.getElementById("boardPieces").innerHTML = descriptors
      .map(({ player, playerIndex, pieceIndex, position, overlap }) => {
        const offset = position.key.startsWith("track-") ? offsets[overlap % offsets.length] : offsets[0];
        const selectable = !isAITurn() && playerIndex === game.turn && valid.has(pieceIndex);
        const color = COLORS[player.color];
        return `<g class="board-piece ${selectable ? "selectable" : ""}" data-player="${playerIndex}" data-piece="${pieceIndex}" transform="translate(${position.x + offset.x} ${position.y + offset.y})" role="button" tabindex="${selectable ? "0" : "-1"}" aria-label="Ficha ${pieceIndex + 1} de ${escapeHtml(player.name)}"><circle class="piece-halo" r="25"></circle><circle class="piece-body" r="18" fill="${color.hex}" stroke="${color.dark}" filter="url(#pieceShadow)"></circle><path class="piece-ball" d="M0 -9 L8 -3 L5 7 L-5 7 L-8 -3 Z"></path><text y="5">${pieceIndex + 1}</text></g>`;
      })
      .join("");
  }

  function pieceStatus(progress) {
    if (progress === -1) return "En casa";
    if (progress === FINISH_PROGRESS) return "En el estadio";
    if (progress >= 52) return `Recta final · ${progress - 51}/7`;
    return `Casilla ${progress + 1}/52`;
  }

  function renderControls() {
    const player = game.players[game.turn];
    const aiActive = isAITurn();
    const color = COLORS[player.color];
    const finished = player.pieces.filter((piece) => piece === FINISH_PROGRESS).length;
    document.getElementById("activePlayer").innerHTML = `<span class="active-avatar" style="--player-color:${color.hex}">${escapeHtml(player.name.slice(0, 1).toUpperCase())}</span><div><small>TURNO ACTUAL · ${color.label.toUpperCase()}${player.isAI ? " · IA" : ""}</small><strong>${escapeHtml(player.name)}</strong><p>${finished} de 4 fichas en el estadio</p></div>`;
    document.getElementById("turnTitle").textContent = `Turno de ${player.name}`;
    document.getElementById("turnOrder").innerHTML = game.players
      .map(playerSummary)
      .join("");
    renderDice(game.roll);

    const questionButton = document.getElementById("questionButton");
    const message = document.getElementById("phaseMessage");
    questionButton.hidden = false;
    if (aiActive) {
      const aiMessages = {
        roll: `${player.name} está lanzando`,
        answer: `${player.name} está respondiendo`,
        choose: `${player.name} está eligiendo ficha`,
        blocked: `${player.name} no tiene movimientos y está terminando su turno`,
      };
      message.textContent = aiMessages[game.phase] || "Partida terminada.";
      questionButton.textContent = "Turno automático";
      questionButton.disabled = true;
      questionButton.hidden = game.phase === "choose";
    } else if (game.phase === "roll") {
      message.textContent = "Lanza el dado. Después deberás acertar para poder avanzar.";
      questionButton.textContent = "Lanzar el dado";
      questionButton.disabled = false;
    } else if (game.phase === "answer") {
      message.textContent = `Sacaste ${game.roll}. Responde correctamente para avanzar.`;
      questionButton.textContent = "Responder pregunta";
      questionButton.disabled = false;
    } else if (game.phase === "choose") {
      message.textContent = `Sacaste ${game.roll}. Elige una de las fichas iluminadas.`;
      questionButton.hidden = true;
    } else if (game.phase === "blocked") {
      message.textContent = `Sacaste ${game.roll}, pero ninguna ficha puede moverse.`;
      questionButton.textContent = "Terminar turno";
      questionButton.disabled = false;
    } else {
      message.textContent = "Partida terminada.";
      questionButton.hidden = true;
    }

    const valid = new Set(validPieceIndexes());
    document.getElementById("pieceChoices").innerHTML = `<span>TUS CUATRO FICHAS</span>${player.pieces
      .map(
        (progress, index) =>
          `<button class="piece-choice ${valid.has(index) ? "valid" : ""}" data-piece-choice="${index}" type="button" ${valid.has(index) ? "" : "disabled"}><i style="--piece-color:${color.hex}">${index + 1}</i><span><strong>Ficha ${index + 1}</strong><small>${pieceStatus(progress)}</small></span>${valid.has(index) ? "<b>MOVER</b>" : ""}</button>`,
      )
      .join("")}`;
  }

  function renderLog() {
    document.getElementById("matchLog").innerHTML = game.log.length
      ? game.log
          .slice(0, 8)
          .map(
            (entry) =>
              `<article><span style="--log-color:${COLORS[entry.color].hex}"></span><div><small>${escapeHtml(entry.player)}</small><b>${escapeHtml(entry.message)}</b></div></article>`,
          )
          .join("")
      : '<p class="empty-log">El partido todavía no registra movimientos.</p>';
  }

  function renderGame() {
    if (!game) return;
    gameScreen.classList.toggle("ai-turn", isAITurn());
    gameScreen.setAttribute("aria-busy", String(isAITurn()));
    document.getElementById("board").innerHTML = staticBoardMarkup();
    renderPieces();
    renderControls();
    renderLog();
  }

  function showGame() {
    setupScreen.hidden = true;
    gameScreen.hidden = false;
    renderGame();
    if (game.winner !== null) showWinner();
    else resumeAITurn();
  }

  function addLog(player, message) {
    game.log.unshift({ player: player.name, color: player.color, message });
    game.log = game.log.slice(0, 12);
  }

  function startGame() {
    cancelAI();
    moveToken += 1;
    movingPiece = false;
    rolling = false;
    const players = draftPlayers.slice(0, playerCount).map((player, index) => ({
      id: index,
      name: gameMode === "ai" && index > 0 ? `IA ${index}` : player.name.trim(),
      color: player.color,
      isAI: gameMode === "ai" && index > 0,
      pieces: freshPieces(),
    }));
    game = {
      players,
      turn: 0,
      phase: "roll",
      roll: null,
      usedQuestions: [],
      recentQuestions: [],
      pendingQuestion: null,
      aiAnswer: null,
      log: [],
      winner: null,
    };
    addLog(players[0], "Abrió el partido. Debe lanzar el dado.");
    saveGame();
    showGame();
  }

  function pickQuestion() {
    let available = questions
      .map((_, index) => index)
      .filter((index) => !game.usedQuestions.includes(index));
    if (!available.length) {
      game.usedQuestions = [];
      available = questions
        .map((_, index) => index)
        .filter((index) => !game.recentQuestions.includes(index));
    }
    const index = available[Math.floor(Math.random() * available.length)];
    game.usedQuestions.push(index);
    game.recentQuestions.push(index);
    game.recentQuestions = game.recentQuestions.slice(-2);
    saveGame();
    return { ...questions[index], index };
  }

  function aiMoveScore(playerIndex, pieceIndex) {
    const player = game.players[playerIndex];
    const previous = player.pieces[pieceIndex];
    const progress = previous === -1 ? 0 : previous + game.roll;
    // Los saltos de magnitud conservan la prioridad; el alcance rival desempata a la baja.
    let score = progress;
    if (progress === FINISH_PROGRESS) score += 1000000;

    if (progress <= 51) {
      const target = globalTrackIndex(player, progress);
      if (!SAFE_CELLS.has(target)) {
        const captures = game.players.reduce((total, opponent, opponentIndex) => {
          if (opponentIndex === playerIndex) return total;
          return total + opponent.pieces.filter(
            (opponentProgress) =>
              opponentProgress >= 0 &&
              opponentProgress <= 51 &&
              globalTrackIndex(opponent, opponentProgress) === target,
          ).length;
        }, 0);
        if (captures) score += 100000 + captures;

        const threatened = game.players.some((opponent, opponentIndex) =>
          opponentIndex !== playerIndex && opponent.pieces.some((opponentProgress) => {
            if (opponentProgress < 0 || opponentProgress > 50) return false;
            const targetProgress = (target - COLORS[opponent.color].start + TRACK.length) % TRACK.length;
            const distance = targetProgress - opponentProgress;
            return distance >= 1 && distance <= 6;
          }),
        );
        if (threatened) score -= 25;
      } else {
        score += 100;
      }
    }

    if (previous <= 51 && previous >= 0 && progress >= 52) score += 10000;
    if (previous === -1) score += 1000;
    return score;
  }

  function chooseAIPiece() {
    const legal = game.players[game.turn].pieces
      .map((_, index) => index)
      .filter((index) => canMovePiece(game.players[game.turn], index, game.roll));
    if (!legal.length) return null;
    const scored = legal.map((index) => ({ index, score: aiMoveScore(game.turn, index) }));
    const bestScore = Math.max(...scored.map(({ score }) => score));
    const best = scored.filter(({ score }) => score === bestScore);
    return best[Math.floor(Math.random() * best.length)].index;
  }

  function getPendingQuestion() {
    currentQuestion = Number.isInteger(game.pendingQuestion)
      ? { ...questions[game.pendingQuestion], index: game.pendingQuestion }
      : pickQuestion();
    game.pendingQuestion = currentQuestion.index;
    return currentQuestion;
  }

  function renderQuestionModal({ automated = false, selectedIndex = null } = {}) {
    const player = game.players[game.turn];
    const thinking = automated && selectedIndex === null;
    document.getElementById("questionCategory").textContent = currentQuestion.category;
    document.getElementById("questionPlayer").textContent = player.name;
    document.getElementById("questionPlayer").style.color = COLORS[player.color].hex;
    document.getElementById("questionRule").textContent = thinking
      ? `${player.name.toUpperCase()} ESTÁ PENSANDO...`
      : `SACASTE ${game.roll} · ACIERTA PARA AVANZAR`;
    document.getElementById("questionTitle").textContent = currentQuestion.question;
    document.getElementById("questionOptions").innerHTML = currentQuestion.options
      .map(
        (option, index) =>
          `<label><input type="radio" name="answer" value="${index}" ${index === 0 && !automated ? "required" : ""} ${selectedIndex === index ? "checked" : ""} ${automated ? "disabled" : ""}><span><b>${String.fromCharCode(65 + index)}</b>${escapeHtml(option)}</span></label>`,
      )
      .join("");
    document.getElementById("confirmAnswer").hidden = automated;
    document.getElementById("questionForm").hidden = false;
    document.getElementById("questionFeedback").hidden = true;
    questionModal.classList.toggle("ai-question", automated);
    questionModal.classList.toggle("ai-thinking", thinking);
    questionModal.hidden = false;
  }

  function beginAIAnswer() {
    if (!isAITurn() || game.phase !== "answer") return;
    getPendingQuestion();
    const correct = Math.random() < AI_ACCURACY;
    const incorrect = currentQuestion.options
      .map((_, index) => index)
      .filter((index) => index !== currentQuestion.answer);
    game.aiAnswer = {
      selectedIndex: correct
        ? currentQuestion.answer
        : incorrect[Math.floor(Math.random() * incorrect.length)],
      revealed: false,
    };
    saveGame();
    renderQuestionModal({ automated: true });
    scheduleAI(revealAIAnswer, 1050);
  }

  function revealAIAnswer() {
    if (!isAITurn() || game.phase !== "answer" || !game.aiAnswer) return;
    getPendingQuestion();
    game.aiAnswer.revealed = true;
    saveGame();
    renderQuestionModal({
      automated: true,
      selectedIndex: game.aiAnswer.selectedIndex,
    });
    showQuestionResult(
      game.aiAnswer.selectedIndex === currentQuestion.answer,
      game.aiAnswer.selectedIndex,
      true,
    );
    scheduleAI(finishAIAnswer, 2100);
  }

  function finishAIAnswer() {
    if (!isAITurn() || game.phase !== "answer" || !game.aiAnswer) return;
    getPendingQuestion();
    const player = game.players[game.turn];
    const correct = game.aiAnswer.selectedIndex === currentQuestion.answer;
    game.aiAnswer = null;
    if (correct) {
      addLog(player, "Acertó la pregunta y conservó la tirada.");
      unlockMovement(true);
    } else {
      addLog(player, "Falló la pregunta y perdió el turno.");
      game.pendingQuestion = null;
      questionModal.hidden = true;
      questionModal.classList.remove("ai-question", "ai-thinking");
      currentQuestion = null;
      saveGame();
      advanceTurn(true);
    }
  }

  function resumeAITurn() {
    if (!isAITurn()) {
      cancelAI();
      return;
    }
    if (game.phase === "roll") scheduleAI(() => rollAndAsk(true), 650);
    else if (game.phase === "answer") {
      if (!game.aiAnswer) scheduleAI(beginAIAnswer, 350);
      else {
        getPendingQuestion();
        if (game.aiAnswer.revealed) {
          renderQuestionModal({
            automated: true,
            selectedIndex: game.aiAnswer.selectedIndex,
          });
          showQuestionResult(
            game.aiAnswer.selectedIndex === currentQuestion.answer,
            game.aiAnswer.selectedIndex,
            true,
          );
          scheduleAI(finishAIAnswer, 2100);
        } else {
          renderQuestionModal({ automated: true });
          scheduleAI(revealAIAnswer, 1050);
        }
      }
    } else if (game.phase === "choose") {
      scheduleAI(() => {
        const pieceIndex = chooseAIPiece();
        if (pieceIndex === null) {
          game.phase = "blocked";
          saveGame();
          renderGame();
          resumeAITurn();
          return;
        }
        movePiece(pieceIndex, true);
      });
    } else if (game.phase === "blocked") scheduleAI(() => advanceTurn(true), 700);
  }

  function openQuestion() {
    if (game.phase !== "answer" || isAITurn()) return;
    getPendingQuestion();
    saveGame();
    renderQuestionModal();
    window.setTimeout(
      () => document.querySelector('input[name="answer"]')?.focus(),
      50,
    );
  }

  function showQuestionResult(correct, selectedIndex, automated = false) {
    document.querySelectorAll(".question-options label").forEach((label, index) => {
      label.classList.toggle("correct", index === currentQuestion.answer);
      label.classList.toggle(
        "wrong",
        index === selectedIndex && index !== currentQuestion.answer,
      );
    });
    document.querySelectorAll('input[name="answer"]').forEach((input) => {
      input.disabled = true;
    });
    document.getElementById("questionForm").querySelector("button").hidden = true;
    const feedback = document.getElementById("questionFeedback");
    feedback.className = `question-feedback ${correct ? "success" : "failure"}`;
    if (automated) {
      const player = game.players[game.turn];
      const letter = String.fromCharCode(65 + selectedIndex);
      const respuestaCorrecta = currentQuestion.options[currentQuestion.answer];
      const desenlace = correct
        ? "Respuesta correcta."
        : `Respuesta incorrecta. La correcta era ${escapeHtml(respuestaCorrecta)}.`;
      feedback.innerHTML = `<strong>${escapeHtml(player.name)} eligió ${letter}: ${escapeHtml(currentQuestion.options[selectedIndex])}</strong><p><b>${desenlace}</b> ${escapeHtml(currentQuestion.explanation || "")}</p>`;
    } else {
      feedback.innerHTML = correct
        ? `<strong>¡Respuesta correcta!</strong><p>Conservas tu tirada de <b>${game.roll}</b>. ${escapeHtml(currentQuestion.explanation || "Elige la ficha que quieres mover.")}</p><button type="button" data-question-action="move">Elegir una ficha</button>`
        : `<strong>Respuesta incorrecta</strong><p>La respuesta era <b>${escapeHtml(currentQuestion.options[currentQuestion.answer])}</b>. ${escapeHtml(currentQuestion.explanation || "")}</p><button type="button" data-question-action="pass">Ceder el turno</button>`;
    }
    feedback.hidden = false;
  }

  async function rollAndAsk(automated = false) {
    if (game.phase !== "roll" || rolling || isAITurn() !== automated) return;
    rolling = true;
    const match = game;
    const turn = game.turn;
    const player = game.players[game.turn];
    game.roll = Math.floor(Math.random() * 6) + 1;
    // Si ninguna ficha puede usar la tirada, no tiene sentido preguntar
    const canUse = player.pieces.some((_, index) => canMovePiece(player, index, game.roll));
    game.phase = canUse ? "answer" : "blocked";
    addLog(player, `Lanzó el dado y obtuvo ${game.roll}.`);
    saveGame();

    const dice = document.getElementById("dice");
    const button = document.getElementById("questionButton");
    diceSpins += 3;
    dice.classList.add("rolling");
    renderDice(game.roll);
    button.disabled = true;
    button.textContent = "Rodando…";
    document.getElementById("phaseMessage").textContent = "El dado está en el aire…";
    // Pausa extra para que se vea el número antes de la pregunta
    await new Promise((resolve) => window.setTimeout(resolve, ROLL_MS + 600));
    if (game !== match || game.turn !== turn) return;
    dice.classList.remove("rolling");
    rolling = false;
    renderGame();
    if (automated) resumeAITurn();
    else if (game.phase === "answer") openQuestion();
  }

  function unlockMovement(automated = false) {
    if (!game || game.phase !== "answer" || isAITurn() !== automated) return;
    const player = game.players[game.turn];
    const valid = player.pieces.some((_, index) =>
      canMovePiece(player, index, game.roll),
    );
    game.phase = "choose";
    if (!valid) game.phase = "blocked";
    game.pendingQuestion = null;
    game.aiAnswer = null;
    questionModal.hidden = true;
    questionModal.classList.remove("ai-question", "ai-thinking");
    currentQuestion = null;
    saveGame();
    renderGame();
    if (automated) resumeAITurn();
  }

  function advanceTurn(automated = false) {
    if (!game || isAITurn() !== automated) return;
    cancelAI();
    game.turn = (game.turn + 1) % game.players.length;
    game.phase = "roll";
    game.roll = null;
    game.pendingQuestion = null;
    game.aiAnswer = null;
    saveGame();
    renderGame();
    resumeAITurn();
  }

  function captureOpponents(playerIndex, movedProgress) {
    if (movedProgress < 0 || movedProgress > 51) return [];
    const player = game.players[playerIndex];
    const target = globalTrackIndex(player, movedProgress);
    if (SAFE_CELLS.has(target)) return [];
    const captured = [];
    game.players.forEach((opponent, opponentIndex) => {
      if (opponentIndex === playerIndex) return;
      opponent.pieces.forEach((progress, pieceIndex) => {
        if (
          progress >= 0 &&
          progress <= 51 &&
          globalTrackIndex(opponent, progress) === target
        ) {
          opponent.pieces[pieceIndex] = -1;
          captured.push(opponent.name);
        }
      });
    });
    return captured;
  }

  async function animatePiece(player, playerIndex, pieceIndex, previous, progress, isCurrent) {
    const element = document.querySelector(
      `.board-piece[data-player="${playerIndex}"][data-piece="${pieceIndex}"]`,
    );
    if (!element) return false;
    element.classList.add("moving");
    const steps = previous === -1
      ? [0]
      : Array.from({ length: progress - previous }, (_, index) => previous + index + 1);
    for (const step of steps) {
      if (!isCurrent()) return false;
      const position = piecePositionAtProgress(player, pieceIndex, step);
      element.setAttribute("transform", `translate(${position.x} ${position.y})`);
      await new Promise((resolve) => window.setTimeout(resolve, 145));
      if (!isCurrent()) return false;
    }
    return true;
  }

  async function movePiece(pieceIndex, automated = false) {
    if (game.phase !== "choose" || movingPiece || isAITurn() !== automated) return;
    const player = game.players[game.turn];
    if (!canMovePiece(player, pieceIndex, game.roll)) return;
    if (automated) cancelAI();
    movingPiece = true;
    const action = ++moveToken;
    const match = game;
    const turn = game.turn;
    const roll = game.roll;
    const previous = player.pieces[pieceIndex];
    const progress = previous === -1 ? 0 : previous + game.roll;
    const isCurrent = () =>
      action === moveToken &&
      game === match &&
      game.turn === turn &&
      game.phase === "choose" &&
      game.roll === roll &&
      game.players[turn] === player;
    const animated = await animatePiece(
      player,
      turn,
      pieceIndex,
      previous,
      progress,
      isCurrent,
    );
    if (!animated || !isCurrent()) {
      if (action === moveToken) movingPiece = false;
      return;
    }
    player.pieces[pieceIndex] = progress;
    const captures = captureOpponents(turn, progress);
    let message =
      previous === -1
        ? `Sacó la ficha ${pieceIndex + 1} de casa.`
        : progress === FINISH_PROGRESS
          ? `Llevó la ficha ${pieceIndex + 1} al estadio.`
          : `Movió la ficha ${pieceIndex + 1} ${game.roll} casillas.`;
    if (captures.length)
      message += ` Capturó ${captures.length === 1 ? `a ${captures[0]}` : "fichas rivales"}.`;
    addLog(player, message);

    if (player.pieces.every((piece) => piece === FINISH_PROGRESS)) {
      game.winner = turn;
      game.phase = "finished";
      game.roll = null;
      saveGame();
      renderGame();
      showWinner();
      movingPiece = false;
      cancelAI();
      return;
    }
    movingPiece = false;
    advanceTurn(automated);
  }

  function showWinner() {
    const player = game.players[game.winner];
    document.getElementById("winnerTitle").textContent = `${player.name} gana ParchísFUT`;
    document.getElementById("winnerColor").style.background = COLORS[player.color].hex;
    winnerModal.hidden = false;
  }

  function resetGame() {
    cancelAI();
    moveToken += 1;
    localStorage.removeItem(STORAGE_KEY);
    game = null;
    currentQuestion = null;
    movingPiece = false;
    rolling = false;
    questionModal.hidden = true;
    questionModal.classList.remove("ai-question", "ai-thinking");
    winnerModal.hidden = true;
    gameScreen.hidden = true;
    setupScreen.hidden = false;
    renderPlayerSetup();
  }

  document.querySelector(".game-mode").addEventListener("click", (event) => {
    const button = event.target.closest("[data-game-mode]");
    if (!button) return;
    gameMode = button.dataset.gameMode;
    document.querySelectorAll("[data-game-mode]").forEach((item) => {
      item.classList.toggle("active", item === button);
    });
    renderPlayerSetup();
  });

  document.querySelector(".player-count").addEventListener("click", (event) => {
    const button = event.target.closest("[data-player-count]");
    if (!button) return;
    playerCount = Number(button.dataset.playerCount);
    document.querySelectorAll("[data-player-count]").forEach((item) => {
      item.classList.toggle("active", item === button);
    });
    renderPlayerSetup();
  });

  document.getElementById("playerSetup").addEventListener("input", (event) => {
    const input = event.target.closest("[data-player-name]");
    if (input) draftPlayers[Number(input.dataset.playerName)].name = input.value;
  });

  document.getElementById("playerSetup").addEventListener("click", (event) => {
    const button = event.target.closest("[data-player-color]");
    if (!button || button.disabled) return;
    draftPlayers[Number(button.dataset.playerColor)].color = button.dataset.color;
    renderPlayerSetup();
  });

  document.getElementById("setupForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const names = draftPlayers
      .slice(0, gameMode === "ai" ? 1 : playerCount)
      .map((player) => player.name.trim());
    const duplicateName = names.find(
      (name, index) => names.indexOf(name) !== index,
    );
    if (duplicateName) {
      const duplicateInput = document.querySelector(
        `[data-player-name="${names.lastIndexOf(duplicateName)}"]`,
      );
      duplicateInput.setCustomValidity("Cada jugador necesita un nombre diferente.");
      duplicateInput.reportValidity();
      duplicateInput.addEventListener(
        "input",
        () => duplicateInput.setCustomValidity(""),
        { once: true },
      );
      return;
    }
    startGame();
  });

  document.getElementById("questionButton").addEventListener("click", () => {
    if (!game || isAITurn() || movingPiece || rolling) return;
    if (game.phase === "blocked") advanceTurn();
    else if (game.phase === "answer") openQuestion();
    else rollAndAsk();
  });

  document.getElementById("questionForm").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!game || isAITurn() || game.phase !== "answer" || !currentQuestion) return;
    const selected = document.querySelector('input[name="answer"]:checked');
    if (!selected) return;
    const selectedIndex = Number(selected.value);
    const correct = selectedIndex === currentQuestion.answer;
    if (!correct) {
      const player = game.players[game.turn];
      addLog(player, "Falló la pregunta y perdió el turno.");
      saveGame();
    }
    showQuestionResult(correct, selectedIndex);
  });

  document.getElementById("questionFeedback").addEventListener("click", (event) => {
    if (!game || isAITurn() || game.phase !== "answer") return;
    const button = event.target.closest("[data-question-action]");
    if (!button) return;
    if (button.dataset.questionAction === "move") unlockMovement();
    else {
      questionModal.hidden = true;
      currentQuestion = null;
      game.pendingQuestion = null;
      advanceTurn();
    }
  });

  document.getElementById("board").addEventListener("click", (event) => {
    if (!game || isAITurn()) return;
    const piece = event.target.closest(".board-piece.selectable");
    if (piece) movePiece(Number(piece.dataset.piece));
  });

  document.getElementById("board").addEventListener("keydown", (event) => {
    if (!game || isAITurn()) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    const piece = event.target.closest(".board-piece.selectable");
    if (!piece) return;
    event.preventDefault();
    movePiece(Number(piece.dataset.piece));
  });

  document.getElementById("pieceChoices").addEventListener("click", (event) => {
    if (!game || isAITurn()) return;
    const button = event.target.closest("[data-piece-choice]");
    if (button && !button.disabled) movePiece(Number(button.dataset.pieceChoice));
  });

  document.getElementById("resetGame").addEventListener("click", () => {
    if (confirm("¿Reiniciar ParchísFUT y borrar el progreso actual?")) resetGame();
  });
  document.getElementById("playAgain").addEventListener("click", resetGame);

  renderPlayerSetup();
  if (game) showGame();
}

iniciarParchisFUT().catch((error) => {
  console.error("No se pudo iniciar ParchísFUT", error);
  document.getElementById("setupScreen").innerHTML = `<div class="data-error"><span>ERROR DE DATOS</span><h2>No se pudieron cargar las preguntas.</h2><p>Abre el proyecto mediante un servidor HTTP y vuelve a intentarlo.</p><button type="button" onclick="location.reload()">Reintentar</button></div>`;
});

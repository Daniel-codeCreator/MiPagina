async function iniciarAtacaFutbolero() {
const ATACA_DATA = await cargarDatosAtaca();
const ATACA_STORAGE_KEY = "ataca_futbolero_partida_v1";
const PLAYER_COLORS = ["blue", "red"];

const allClubs = ATACA_DATA.countries.flatMap((country) =>
  country.clubs.map((club) => ({ ...club, countryId: country.id })),
);
const clubsById = new Map(allClubs.map((club) => [club.id, club]));
const countriesById = new Map(
  ATACA_DATA.countries.map((country) => [country.id, country]),
);

function emptyTerritories() {
  return Object.fromEntries(
    allClubs.map((club) => [
      club.id,
      {
        owner: null,
        battles: 0,
        usedQuestions: [],
        neutralQuestions: { 0: null, 1: null },
      },
    ]),
  );
}

function readState() {
  try {
    const saved = JSON.parse(localStorage.getItem(ATACA_STORAGE_KEY) || "null");
    if (!saved?.players || !saved?.territories) return null;
    return saved;
  } catch {
    localStorage.removeItem(ATACA_STORAGE_KEY);
    return null;
  }
}

let state = readState() || {
  running: false,
  finished: false,
  players: ["Jugador 1", "Jugador 2"],
  activePlayer: 0,
  endAt: null,
  selectedCountry: "espana",
  territories: emptyTerritories(),
  log: [],
};

state.territories = Object.fromEntries(
  allClubs.map((club) => {
    const territory = state.territories?.[club.id] || {};
    return [
      club.id,
      {
        owner: territory.owner ?? null,
        battles: territory.battles || 0,
        usedQuestions: Array.isArray(territory.usedQuestions)
          ? territory.usedQuestions
          : [],
        neutralQuestions: {
          0: territory.neutralQuestions?.[0] ?? null,
          1: territory.neutralQuestions?.[1] ?? null,
        },
      },
    ];
  }),
);
if (!countriesById.has(state.selectedCountry)) state.selectedCountry = "espana";

let currentBattle = null;
let timerId = null;

const setupScreen = document.getElementById("setupScreen");
const gameScreen = document.getElementById("gameScreen");
const battleModal = document.getElementById("battleModal");
const finalModal = document.getElementById("finalModal");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function saveState() {
  localStorage.setItem(ATACA_STORAGE_KEY, JSON.stringify(state));
}

function normalizeAnswer(value) {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " y ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\b(el|la|los|las|the|fc|cf|club|estadio)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(left, right) {
  const a = normalizeAnswer(left);
  const b = normalizeAnswer(right);
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = previous[0];
    previous[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = previous[j];
      previous[j] = Math.min(
        previous[j] + 1,
        previous[j - 1] + 1,
        diagonal + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      diagonal = above;
    }
  }
  return previous[b.length];
}

function textScore(value, question) {
  const input = normalizeAnswer(value);
  const options = [question.answer, ...(question.aliases || [])]
    .map(normalizeAnswer)
    .filter(Boolean);
  if (!input) return { accepted: false, similarity: 0 };

  const similarity = Math.max(
    ...options.map((option) => {
      const longest = Math.max(input.length, option.length);
      return longest ? 1 - levenshtein(input, option) / longest : 0;
    }),
  );
  const threshold = input.length <= 5 ? 0.88 : input.length <= 8 ? 0.82 : 0.76;
  return { accepted: similarity >= threshold, similarity };
}

function numericValue(value) {
  const match = String(value).replace(",", ".").match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
}

window.AtacaCorrector = {
  normalizeAnswer,
  similarity(left, right) {
    const a = normalizeAnswer(left);
    const b = normalizeAnswer(right);
    const longest = Math.max(a.length, b.length);
    return longest ? 1 - levenshtein(a, b) / longest : 1;
  },
  accepts(value, answer, aliases = []) {
    return textScore(value, { answer, aliases }).accepted;
  },
};

function playerScores() {
  return state.players.map((_, player) =>
    Object.values(state.territories).filter((territory) => territory.owner === player)
      .length,
  );
}

function ownerLabel(owner) {
  return owner === null ? "Sin conquistar" : state.players[owner];
}

function clubBadge(club, className = "club-badge") {
  return `<span class="${className}" style="--club-color:${club.color}"><b>${escapeHtml(club.short)}</b><img src="${escapeHtml(club.crest)}" alt="Escudo de ${escapeHtml(club.name)}" onerror="this.remove()"></span>`;
}

function renderCommander(player) {
  const score = playerScores()[player];
  const initials = state.players[player].slice(0, 1).toUpperCase();
  return `<span class="avatar">${escapeHtml(initials)}</span><div><strong>${escapeHtml(state.players[player])}</strong><small>${state.activePlayer === player ? "Ataca ahora" : "Espera su turno"}</small></div><b>${score} club${score === 1 ? "" : "es"}</b>`;
}

function countryStats(country) {
  return country.clubs.reduce(
    (stats, club) => {
      const territory = state.territories[club.id];
      if (territory.owner === 0) stats.blue++;
      if (territory.owner === 1) stats.red++;
      if (territory.battles >= ATACA_DATA.maxBattlesPerClub) stats.locked++;
      return stats;
    },
    { blue: 0, red: 0, locked: 0 },
  );
}

function renderCountryMap() {
  document.getElementById("countryMap").innerHTML = ATACA_DATA.countries
    .map((country) => {
      const stats = countryStats(country);
      const control =
        stats.blue > stats.red
          ? "var(--blue)"
          : stats.red > stats.blue
            ? "var(--red)"
            : "#526a81";
      return `<button class="country-node ${country.mapClass} ${state.selectedCountry === country.id ? "active" : ""}" data-country="${country.id}" style="--control:${control}" type="button"><span class="flag">${country.flag}</span><span><strong>${escapeHtml(country.name)}</strong><small>${escapeHtml(country.league)} · ${country.clubs.length} club${country.clubs.length === 1 ? "" : "es"}</small></span><span class="country-score"><i class="score-blue">● ${stats.blue}</i><i class="score-red">● ${stats.red}</i><i class="score-locked">◆ ${stats.locked}/${country.clubs.length}</i></span></button>`;
    })
    .join("");
}

function renderClubMap() {
  const country = countriesById.get(state.selectedCountry);
  document.getElementById("countryHeader").innerHTML = `<span class="country-flag">${country.flag}</span><div><h2>${escapeHtml(country.name)}</h2><p>${escapeHtml(country.league)} · Selecciona el territorio que deseas atacar</p></div>`;
  document.getElementById("clubMap").innerHTML = country.clubs
    .map((club) => {
      const territory = state.territories[club.id];
      const locked = territory.battles >= ATACA_DATA.maxBattlesPerClub;
      const ownTerritory = territory.owner === state.activePlayer;
      const ownerClass =
        territory.owner === null ? "" : `owner-${PLAYER_COLORS[territory.owner]}`;
      const battleDots = Array.from(
        { length: ATACA_DATA.maxBattlesPerClub },
        (_, index) => `<i class="${index < territory.battles ? "used" : ""}"></i>`,
      ).join("");
      const status = locked
        ? `Cerrado · ${ownerLabel(territory.owner)}`
        : ownTerritory
          ? "Tu territorio"
          : ownerLabel(territory.owner);
      return `<button class="club-territory ${ownerClass} ${locked ? "locked" : ""}" data-club="${club.id}" style="--club-color:${club.color}" type="button" ${locked || ownTerritory || !state.running ? "disabled" : ""}>${clubBadge(club)}<strong>${escapeHtml(club.name)}</strong><span class="territory-owner">${escapeHtml(status)}</span><span class="club-status">${battleDots}</span></button>`;
    })
    .join("");
}

function renderBattleLog() {
  document.getElementById("battleLog").innerHTML = state.log.length
    ? state.log
        .slice(0, 6)
        .map(
          (entry) =>
            `<article class="log-entry"><span>${escapeHtml(entry.club)}</span><b>${escapeHtml(entry.message)}</b></article>`,
        )
        .join("")
    : '<span class="empty-log">Todavía no se ha disputado ningún territorio.</span>';
}

function renderGame() {
  document.getElementById("playerBlue").innerHTML = renderCommander(0);
  document.getElementById("playerRed").innerHTML = renderCommander(1);
  const currentTurn = document.getElementById("currentTurn");
  currentTurn.className = `current-turn ${PLAYER_COLORS[state.activePlayer]}`;
  currentTurn.textContent = state.running
    ? `Turno de ${state.players[state.activePlayer]}`
    : "Partida terminada";
  document.getElementById("turnMessage").textContent = state.running
    ? `${state.players[state.activePlayer]} elige el próximo ataque`
    : "Campaña terminada";
  renderCountryMap();
  renderClubMap();
  renderBattleLog();
}

function formatTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateClock() {
  if (!state.running || !state.endAt) return;
  const remaining = state.endAt - Date.now();
  const clock = document.getElementById("gameClock");
  clock.textContent = formatTime(remaining);
  clock.parentElement.classList.toggle("urgent", remaining <= 60_000);
  if (remaining <= 0) finishGame("Se agotaron los 20 minutos.");
}

function startTimer() {
  window.clearInterval(timerId);
  updateClock();
  timerId = window.setInterval(updateClock, 1000);
}

function showGame() {
  setupScreen.hidden = true;
  gameScreen.hidden = false;
  renderGame();
  if (state.running) startTimer();
}

function startGame(playerOne, playerTwo) {
  state = {
    running: true,
    finished: false,
    players: [playerOne, playerTwo],
    activePlayer: 0,
    endAt: Date.now() + ATACA_DATA.durationMinutes * 60_000,
    selectedCountry: "espana",
    territories: emptyTerritories(),
    log: [],
  };
  saveState();
  showGame();
}

function openBattle(clubId) {
  if (!state.running) return;
  const club = clubsById.get(clubId);
  const territory = state.territories[clubId];
  if (
    !club ||
    territory.owner === state.activePlayer ||
    territory.battles >= ATACA_DATA.maxBattlesPerClub
  )
    return;
  const firstConquest = territory.owner === null;
  let questionIndex;
  if (firstConquest) {
    questionIndex = territory.neutralQuestions[state.activePlayer];
    if (questionIndex === null) {
      const rivalQuestion = territory.neutralQuestions[1 - state.activePlayer];
      const availableQuestions = club.questions
        .map((_, index) => index)
        .filter((index) => index !== rivalQuestion);
      questionIndex =
        availableQuestions[Math.floor(Math.random() * availableQuestions.length)];
      territory.neutralQuestions[state.activePlayer] = questionIndex;
      saveState();
    }
  } else {
    const availableQuestions = club.questions
      .map((_, index) => index)
      .filter((index) => !territory.usedQuestions.includes(index));
    questionIndex =
      availableQuestions[Math.floor(Math.random() * availableQuestions.length)];
  }
  currentBattle = {
    club,
    country: countriesById.get(club.countryId),
    question: club.questions[questionIndex],
    questionIndex,
    firstConquest,
    order: firstConquest
      ? [state.activePlayer]
      : [state.activePlayer, territory.owner],
    answers: {},
  };
  renderBattleQuestion();
  battleModal.hidden = false;
}

function renderBattleQuestion() {
  const { club, country, question, order } = currentBattle;
  const territory = state.territories[club.id];
  document.getElementById("battleCountry").textContent =
    `${country.flag} ${country.name.toUpperCase()} · ${country.league}`;
  document.getElementById("battleCount").textContent =
    `BATALLA ${territory.battles + 1} DE ${ATACA_DATA.maxBattlesPerClub}`;
  document.getElementById("battleClub").innerHTML = `${clubBadge(club, "battle-badge")}<strong>${escapeHtml(club.name)}</strong>`;
  document.getElementById("battleType").textContent =
    currentBattle.firstConquest
      ? "NIVEL MEDIO · CONQUISTA INICIAL · DEBES ACERTAR"
      : question.type === "number"
        ? "NIVEL MEDIO · DUELO NUMÉRICO · GANA QUIEN MÁS SE ACERQUE"
        : "NIVEL MEDIO · DUELO · CORRECTOR INTELIGENTE LOCAL";
  document.getElementById("battleTitle").textContent = question.prompt;
  document.getElementById("answerPlayer").textContent =
    order.length === 1
      ? `${state.players[order[0]]}, escribe tu respuesta`
      : `${state.players[order[0]]} ataca y ${state.players[order[1]]} defiende`;
  const placeholder =
    question.type === "number" ? "Escribe una cifra" : "Escribe tu respuesta";
  const battleAnswers = document.getElementById("battleAnswers");
  battleAnswers.className = `battle-answers ${order.length === 1 ? "single" : ""}`;
  battleAnswers.innerHTML = order
    .map(
      (player, index) =>
        `<label class="answer-${PLAYER_COLORS[player]}"><span>${index === 0 ? "ATACANTE" : "DEFENSOR"} · ${escapeHtml(state.players[player])}</span><input type="${currentBattle.firstConquest ? "text" : "password"}" data-answer-player="${player}" maxlength="80" inputmode="${question.type === "number" ? "numeric" : "text"}" placeholder="${placeholder}" autocomplete="off" required></label>`,
    )
    .join("");
  document.getElementById("answerPhase").hidden = false;
  document.getElementById("battleResult").hidden = true;
  window.setTimeout(() => battleAnswers.querySelector("input")?.focus(), 50);
}

function evaluateBattle() {
  const { question, answers, firstConquest } = currentBattle;
  if (firstConquest) {
    const player = currentBattle.order[0];
    const accepted = [false, false];
    const details = [0, 0];
    if (question.type === "number") {
      const value = numericValue(answers[player]);
      accepted[player] = value === Number(question.answer);
      details[player] = value === null ? Number.POSITIVE_INFINITY : Math.abs(value - question.answer);
    } else {
      const score = textScore(answers[player], question);
      accepted[player] = score.accepted;
      details[player] = score.similarity;
    }
    return { winner: accepted[player] ? player : null, details, accepted };
  }
  if (question.type === "number") {
    const values = state.players.map((_, player) => numericValue(answers[player]));
    const distances = values.map((value) =>
      value === null ? Number.POSITIVE_INFINITY : Math.abs(value - question.answer),
    );
    const winner =
      distances[0] === distances[1] ? null : distances[0] < distances[1] ? 0 : 1;
    return { winner, details: distances, accepted: [true, true] };
  }

  const scores = state.players.map((_, player) => textScore(answers[player], question));
  const winner =
    scores[0].accepted === scores[1].accepted
      ? null
      : scores[0].accepted
        ? 0
        : 1;
  return {
    winner,
    details: scores.map((score) => score.similarity),
    accepted: scores.map((score) => score.accepted),
  };
}

function battleVerdict(result, previousOwner) {
  if (result.winner !== null) {
    const action = previousOwner === result.winner ? "defendió" : "conquistó";
    return {
      title: `${state.players[result.winner]} ${action} ${currentBattle.club.name}`,
      message: `El territorio ahora pertenece al jugador ${PLAYER_COLORS[result.winner] === "blue" ? "azul" : "rojo"}.`,
    };
  }
  if (previousOwner !== null) {
    return {
      title: `${state.players[previousOwner]} conserva el territorio`,
      message: "La batalla terminó empatada, así que el club permanece con su defensor.",
    };
  }
  return {
    title: "El territorio sigue neutral",
    message: "La batalla terminó empatada y nadie conquista el club.",
  };
}

function answerStatus(player, result) {
  const question = currentBattle.question;
  if (question.type === "number")
    return `Diferencia: ${result.details[player]}`;
  return result.accepted[player]
    ? `Aceptada · ${Math.round(result.details[player] * 100)}% coincidencia`
    : `No aceptada · ${Math.round(result.details[player] * 100)}% coincidencia`;
}

function resolveBattle() {
  const territory = state.territories[currentBattle.club.id];
  const previousOwner = territory.owner;
  const result = evaluateBattle();
  if (result.winner !== null) territory.owner = result.winner;
  territory.battles++;
  if (!territory.usedQuestions.includes(currentBattle.questionIndex))
    territory.usedQuestions.push(currentBattle.questionIndex);
  const verdict = battleVerdict(result, previousOwner);
  state.log.unshift({ club: currentBattle.club.name, message: verdict.title });
  state.log = state.log.slice(0, 10);
  state.activePlayer = 1 - state.activePlayer;
  saveState();
  renderGame();

  document.getElementById("answerPhase").hidden = true;
  const answer = currentBattle.question.answer;
  document.getElementById("battleResult").innerHTML = `<div class="result-verdict"><h3>${escapeHtml(verdict.title)}</h3><p>${escapeHtml(verdict.message)} Respuesta de referencia: <b>${escapeHtml(answer)}</b>.</p></div><div class="answer-review ${currentBattle.order.length === 1 ? "single" : ""}">${currentBattle.order
    .map(
      (player) =>
        `<div><span>${escapeHtml(state.players[player])} · ${escapeHtml(answerStatus(player, result))}</span><b>${escapeHtml(currentBattle.answers[player])}</b></div>`,
    )
    .join("")}</div><button id="closeBattleResult" type="button">Volver al mapa</button>`;
  document.getElementById("battleResult").hidden = false;

  const allClosed = Object.values(state.territories).every(
    (item) => item.battles >= ATACA_DATA.maxBattlesPerClub,
  );
  if (allClosed) {
    document.getElementById("closeBattleResult").textContent = "Ver resultado final";
    document.getElementById("closeBattleResult").dataset.finish = "true";
  }
}

function finishGame(reason) {
  if (!state.running && !state.finished) return;
  state.running = false;
  state.finished = true;
  saveState();
  window.clearInterval(timerId);
  battleModal.hidden = true;
  currentBattle = null;
  renderGame();

  const scores = playerScores();
  const winner = scores[0] === scores[1] ? null : scores[0] > scores[1] ? 0 : 1;
  document.getElementById("finalTitle").textContent = winner === null
    ? "Empate territorial"
    : `${state.players[winner]} domina el mapa`;
  document.getElementById("finalScore").innerHTML = state.players
    .map(
      (player, index) =>
        `<div><b>${scores[index]}</b><span>${escapeHtml(player)}</span></div>`,
    )
    .join("");
  document.getElementById("finalMessage").textContent =
    `${reason} ${winner === null ? "Los dos jugadores conquistaron la misma cantidad de clubes." : `${state.players[winner]} gana por controlar más clubes.`}`;
  finalModal.hidden = false;
}

function resetGame() {
  window.clearInterval(timerId);
  localStorage.removeItem(ATACA_STORAGE_KEY);
  state = {
    running: false,
    finished: false,
    players: ["Jugador 1", "Jugador 2"],
    activePlayer: 0,
    endAt: null,
    selectedCountry: "espana",
    territories: emptyTerritories(),
    log: [],
  };
  currentBattle = null;
  battleModal.hidden = true;
  finalModal.hidden = true;
  gameScreen.hidden = true;
  setupScreen.hidden = false;
  document.getElementById("setupForm").reset();
}

document.getElementById("setupForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const first = document.getElementById("playerOne").value.trim();
  const second = document.getElementById("playerTwo").value.trim();
  if (!first || !second) return;
  startGame(first, second);
});

document.getElementById("countryMap").addEventListener("click", (event) => {
  const button = event.target.closest("[data-country]");
  if (!button) return;
  state.selectedCountry = button.dataset.country;
  saveState();
  renderCountryMap();
  renderClubMap();
});

document.getElementById("clubMap").addEventListener("click", (event) => {
  const button = event.target.closest("[data-club]");
  if (button) openBattle(button.dataset.club);
});

document.getElementById("answerForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const inputs = [...document.querySelectorAll("[data-answer-player]")];
  for (const input of inputs) {
    const value = input.value.trim();
    if (!value || value.length > 80) return;
    if (currentBattle.question.type === "number" && numericValue(value) === null) {
      input.setCustomValidity("Escribe una cifra válida.");
      input.reportValidity();
      return;
    }
    input.setCustomValidity("");
    currentBattle.answers[Number(input.dataset.answerPlayer)] = value;
  }
  resolveBattle();
});

document.getElementById("battleResult").addEventListener("click", (event) => {
  if (event.target.id !== "closeBattleResult") return;
  const finish = event.target.dataset.finish === "true";
  battleModal.hidden = true;
  currentBattle = null;
  if (finish) finishGame("Todos los territorios alcanzaron su límite de ataques.");
});

document.getElementById("resetGame").addEventListener("click", () => {
  if (confirm("¿Reiniciar toda la conquista y borrar los territorios?")) resetGame();
});

document.getElementById("playAgain").addEventListener("click", resetGame);

if (state.running || state.finished) {
  showGame();
  if (state.running && state.endAt <= Date.now()) finishGame("Se agotaron los 20 minutos.");
  if (state.finished) finishGame("La campaña guardada ya terminó.");
}
}

iniciarAtacaFutbolero().catch((error) => {
  console.error("No se pudo iniciar Ataca Futbolero", error);
  const setup = document.getElementById("setupScreen");
  setup.innerHTML = `<div class="data-error"><span>ERROR DE DATOS</span><h2>No se pudieron cargar los clubes y preguntas.</h2><p>Abre el proyecto mediante un servidor HTTP local y vuelve a intentarlo.</p><button type="button" onclick="location.reload()">Reintentar</button></div>`;
});

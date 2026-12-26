async function iniciarAtacaFutbolero() {
const ATACA_DATA = await cargarDatosAtaca();
const ATACA_STORAGE_KEY = "ataca_futbolero_partida_v1";
const PLAYER_COLORS = ["blue", "red"];
const RESULT_RETURN_DELAY_MS = 1_800;
const duracionConfigurada = Number(window.ATACA_FUTBOLERO_DURACION_MINUTOS);
const DURACION_BATALLA_MINUTOS =
  Number.isFinite(duracionConfigurada) && duracionConfigurada > 0
    ? Math.max(1, Math.floor(duracionConfigurada))
    : ATACA_DATA.durationMinutes;
window.ATACA_FUTBOLERO_DURACION_MINUTOS = DURACION_BATALLA_MINUTOS;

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
let resultReturnId = null;
let mapView = "atlas";

const setupScreen = document.getElementById("setupScreen");
const gameScreen = document.getElementById("gameScreen");
const battleModal = document.getElementById("battleModal");
const finalModal = document.getElementById("finalModal");
const warLayout = document.getElementById("warLayout");
const atlasPanel = document.getElementById("atlasPanel");
const territoryPanel = document.getElementById("territoryPanel");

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

function clearResultReturn() {
  if (resultReturnId !== null) window.clearTimeout(resultReturnId);
  resultReturnId = null;
}

function returnToAtlas() {
  clearResultReturn();
  battleModal.hidden = true;
  battleModal.classList.remove("result-success", "result-failure", "winner-blue", "winner-red");
  currentBattle = null;
  setMapView("atlas");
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

function countryFlagPattern(country) {
  const id = `flag-${country.id}`;
  if (country.id === "inglaterra")
    return `<pattern id="${id}" width="100" height="120" patternUnits="userSpaceOnUse"><rect width="100" height="120" fill="#f4f4f1"></rect><rect x="43" width="14" height="120" fill="#d51f35"></rect><rect y="52" width="100" height="16" fill="#d51f35"></rect></pattern>`;
  const vertical = ["italia", "francia", "guatemala"].includes(country.id);
  const colors = {
    espana: ["#aa151b", "#f1bf00", "#aa151b"],
    italia: ["#16834b", "#f5f5f1", "#d52b35"],
    alemania: ["#161616", "#d51f35", "#f6cf2d"],
    francia: ["#1d4f9c", "#f5f5f1", "#e02b3e"],
    guatemala: ["#58a8d4", "#f5f5f1", "#58a8d4"],
  }[country.id];
  const direction = vertical ? 'x1="0" y1="0" x2="1" y2="0"' : 'x1="0" y1="0" x2="0" y2="1"';
  return `<linearGradient id="${id}" ${direction}><stop offset="0" stop-color="${colors[0]}"></stop><stop offset=".333" stop-color="${colors[0]}"></stop><stop offset=".334" stop-color="${colors[1]}"></stop><stop offset=".666" stop-color="${colors[1]}"></stop><stop offset=".667" stop-color="${colors[2]}"></stop><stop offset="1" stop-color="${colors[2]}"></stop></linearGradient>`;
}

function renderCountryMap() {
  const countryShapes = ATACA_DATA.countries
    .map(
      (country) =>
        `<button class="atlas-country atlas-${country.id} ${state.selectedCountry === country.id ? "active" : ""}" data-country="${country.id}" type="button" aria-label="Abrir ${escapeHtml(country.league)}"><svg viewBox="0 0 100 120" aria-hidden="true"><defs>${countryFlagPattern(country)}</defs><path d="${country.mapPath}" fill="url(#flag-${country.id})"></path></svg><span>${country.flag}</span></button>`,
    )
    .join("");
  const leagueCards = ATACA_DATA.countries
    .map((country) => {
      const stats = countryStats(country);
      const controlClass =
        stats.blue > stats.red ? "blue-control" : stats.red > stats.blue ? "red-control" : "";
      return `<button class="country-node card-${country.id} ${controlClass} ${state.selectedCountry === country.id ? "active" : ""}" data-country="${country.id}" type="button" aria-pressed="${state.selectedCountry === country.id}"><span class="flag flag-${country.id}" aria-hidden="true"></span><span class="country-node-copy"><strong>${escapeHtml(country.name)}</strong><small>${escapeHtml(country.league)}</small></span><span class="country-score"><i class="score-blue">● ${stats.blue}</i><i class="score-red">● ${stats.red}</i><b>${stats.blue + stats.red}/${country.clubs.length}</b></span></button>`;
    })
    .join("");
  document.getElementById("countryMap").innerHTML = `<div class="league-atlas"><svg class="atlas-backdrop" viewBox="0 0 600 520" aria-hidden="true"><path d="M115 80 L208 46 L282 64 L340 42 L455 79 L525 145 L500 226 L548 303 L485 370 L418 354 L357 430 L269 455 L195 420 L128 439 L75 368 L101 286 L53 225 Z"></path><path d="M30 145 L96 116 L118 181 L79 235 L17 213 Z"></path><path d="M476 380 L566 362 L588 446 L512 487 L455 450 Z"></path></svg><span class="atlas-title">EUROPA <small>+ GUATEMALA</small></span>${countryShapes}${leagueCards}</div>`;
}

function territoryView(club) {
  const territory = state.territories[club.id];
  const locked = territory.battles >= ATACA_DATA.maxBattlesPerClub;
  const ownTerritory = territory.owner === state.activePlayer;
  const ownerClass =
    territory.owner === null ? "" : `owner-${PLAYER_COLORS[territory.owner]}`;
  const status = locked
    ? `Cerrado · ${ownerLabel(territory.owner)}`
    : ownTerritory
      ? "Tu territorio"
      : ownerLabel(territory.owner);
  return { territory, locked, ownTerritory, ownerClass, status };
}

function renderCountryStage() {
  const country = countriesById.get(state.selectedCountry);
  const countryIndex = ATACA_DATA.countries.findIndex((item) => item.id === country.id);
  const previous = ATACA_DATA.countries.at(countryIndex - 1);
  const next = ATACA_DATA.countries[(countryIndex + 1) % ATACA_DATA.countries.length];
  const stats = countryStats(country);
  const horizontalScale = {
    espana: 1.35,
    inglaterra: 2,
    italia: 1.3,
    alemania: 1.45,
    francia: 1.4,
    guatemala: 1.3,
  }[country.id];
  const mapOffset = 70 - 50 * horizontalScale;
  const geometryTransform = `translate(${mapOffset} 0) scale(${horizontalScale} 1)`;
  const neutralColors = ["#1c4665", "#285978", "#173b58", "#32617d"];
  const regions = country.clubs
    .map((club, index) => {
      const view = territoryView(club);
      const [x, y] = club.map || [50, 50];
      const displayX = mapOffset + x * horizontalScale;
      const unavailable = view.locked || view.ownTerritory || !state.running;
      return `<g class="territory-region ${view.ownerClass} ${view.locked ? "locked" : ""} ${unavailable ? "unavailable" : ""}" data-club="${club.id}" role="button" tabindex="${unavailable ? "-1" : "0"}" aria-label="${escapeHtml(club.name)}: ${escapeHtml(view.status)}" style="--neutral-fill:${neutralColors[index % neutralColors.length]}"><title>${escapeHtml(club.name)} · ${escapeHtml(view.status)}</title><g transform="${geometryTransform}" clip-path="url(#country-clip-${country.id})"><path class="territory-area" d="${club.territoryPath}"></path></g><circle class="region-badge-ring" cx="${displayX}" cy="${y}" r="9.25"></circle><text class="region-fallback" x="${displayX}" y="${y + 1.5}">${escapeHtml(club.short)}</text><image href="${escapeHtml(club.crest)}" x="${displayX - 7.5}" y="${y - 7.5}" width="15" height="15" preserveAspectRatio="xMidYMid meet"></image><text class="region-name" x="${displayX}" y="${y + 14.5}">${escapeHtml(club.name)}</text><text class="region-status" x="${displayX}" y="${y + 19.5}">${escapeHtml(view.status)} · ${view.territory.battles}/${ATACA_DATA.maxBattlesPerClub}</text></g>`;
    })
    .join("");
  document.getElementById("countryStage").innerHTML = `<div class="stage-toolbar"><button data-country="${previous.id}" type="button" aria-label="Ir a ${escapeHtml(previous.name)}"><span>←</span>${previous.flag}<small>${escapeHtml(previous.league)}</small></button><div><span>${String(countryIndex + 1).padStart(2, "0")} / ${String(ATACA_DATA.countries.length).padStart(2, "0")}</span><strong>${country.flag} ${escapeHtml(country.name)}</strong><small>${stats.blue + stats.red}/${country.clubs.length} territorios conquistados</small></div><button data-country="${next.id}" type="button" aria-label="Ir a ${escapeHtml(next.name)}"><small>${escapeHtml(next.league)}</small>${next.flag}<span>→</span></button></div><div class="map-viewport"><div class="map-grid" aria-hidden="true"></div><span class="map-watermark" aria-hidden="true">${escapeHtml(country.name)}</span><svg class="territory-map" viewBox="0 0 140 120" role="group" aria-label="Territorios de ${escapeHtml(country.name)}"><defs><clipPath id="country-clip-${country.id}"><path d="${country.mapPath}"></path></clipPath></defs><g transform="${geometryTransform}"><path class="country-shadow" d="${country.mapPath}"></path></g>${regions}<path class="country-outline" d="${country.mapPath}" transform="${geometryTransform}"></path></svg><span class="map-compass" aria-hidden="true"><b>N</b><i></i></span></div>`;
}

function renderCountryHeader() {
  const country = countriesById.get(state.selectedCountry);
  const stats = countryStats(country);
  document.getElementById("countryHeader").innerHTML = `<span class="country-flag">${country.flag}</span><div><span class="league-label">${escapeHtml(country.league)}</span><h2>${escapeHtml(country.name)}</h2><p>${stats.locked} de ${country.clubs.length} territorios cerrados</p></div>`;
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

function syncMapView() {
  const showTerritory = mapView === "territory";
  atlasPanel.hidden = showTerritory;
  territoryPanel.hidden = !showTerritory;
  warLayout.classList.toggle("atlas-view", !showTerritory);
  warLayout.classList.toggle("territory-view", showTerritory);
}

function setMapView(view) {
  mapView = view;
  syncMapView();
  warLayout.scrollIntoView({ block: "start" });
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
  renderCountryStage();
  renderCountryHeader();
  renderBattleLog();
  syncMapView();
}

function formatTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function renderConfiguredDuration() {
  document.querySelectorAll("[data-duration-minutes]").forEach((element) => {
    element.textContent = String(DURACION_BATALLA_MINUTOS);
  });
  document.querySelectorAll("[data-duration-clock]").forEach((element) => {
    element.textContent = formatTime(DURACION_BATALLA_MINUTOS * 60_000);
  });
}

function updateClock() {
  if (!state.running || !state.endAt) return;
  const remaining = state.endAt - Date.now();
  const clock = document.getElementById("gameClock");
  clock.textContent = formatTime(remaining);
  clock.parentElement.classList.toggle("urgent", remaining <= 60_000);
  if (remaining <= 0)
    finishGame(`Se agotaron los ${DURACION_BATALLA_MINUTOS} minutos.`);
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
  mapView = "atlas";
  state = {
    running: true,
    finished: false,
    players: [playerOne, playerTwo],
    activePlayer: 0,
    endAt: Date.now() + DURACION_BATALLA_MINUTOS * 60_000,
    selectedCountry: "espana",
    territories: emptyTerritories(),
    log: [],
  };
  saveState();
  showGame();
}

function openBattle(clubId) {
  if (!state.running) return;
  clearResultReturn();
  battleModal.classList.remove("result-success", "result-failure", "winner-blue", "winner-red");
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
  const winnerColor = result.winner === null ? null : PLAYER_COLORS[result.winner];
  battleModal.classList.remove("result-success", "result-failure", "winner-blue", "winner-red");
  if (winnerColor) {
    battleModal.classList.add("result-success", `winner-${winnerColor}`);
  } else {
    battleModal.classList.add("result-failure");
  }

  const resultAction = winnerColor
    ? `<button id="closeBattleResult" type="button">Ver mapa general</button>`
    : `<p class="returning-to-atlas" role="status">Sin conquista. Regresando al mapa general…</p>`;
  const celebration = winnerColor
    ? `<div class="conquest-effect" role="status"><span>✓</span><div><b>¡ACIERTO!</b><small>${escapeHtml(state.players[result.winner])} controla el territorio</small></div></div>`
    : "";
  document.getElementById("battleResult").innerHTML = `${celebration}<div class="result-verdict"><h3>${escapeHtml(verdict.title)}</h3><p>${escapeHtml(verdict.message)} Respuesta de referencia: <b>${escapeHtml(answer)}</b>.</p></div><div class="answer-review ${currentBattle.order.length === 1 ? "single" : ""}">${currentBattle.order
    .map(
      (player) =>
        `<div><span>${escapeHtml(state.players[player])} · ${escapeHtml(answerStatus(player, result))}</span><b>${escapeHtml(currentBattle.answers[player])}</b></div>`,
    )
    .join("")}</div>${resultAction}`;
  document.getElementById("battleResult").hidden = false;

  const allClosed = Object.values(state.territories).every(
    (item) => item.battles >= ATACA_DATA.maxBattlesPerClub,
  );
  if (allClosed) {
    document.querySelector(".returning-to-atlas")?.remove();
    let closeButton = document.getElementById("closeBattleResult");
    if (!closeButton) {
      document.getElementById("battleResult").insertAdjacentHTML(
        "beforeend",
        '<button id="closeBattleResult" type="button">Ver resultado final</button>',
      );
      closeButton = document.getElementById("closeBattleResult");
    }
    closeButton.textContent = "Ver resultado final";
    closeButton.dataset.finish = "true";
  } else if (!winnerColor) {
    clearResultReturn();
    resultReturnId = window.setTimeout(returnToAtlas, RESULT_RETURN_DELAY_MS);
  }
}

function finishGame(reason) {
  if (!state.running && !state.finished) return;
  state.running = false;
  state.finished = true;
  saveState();
  window.clearInterval(timerId);
  clearResultReturn();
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
  clearResultReturn();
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
  mapView = "atlas";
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

function selectCountry(countryId) {
  if (!countriesById.has(countryId)) return;
  state.selectedCountry = countryId;
  saveState();
  renderCountryMap();
  renderCountryStage();
  renderCountryHeader();
  setMapView("territory");
}

document.getElementById("countryMap").addEventListener("click", (event) => {
  const button = event.target.closest("[data-country]");
  if (!button) return;
  selectCountry(button.dataset.country);
});

document.getElementById("countryStage").addEventListener("click", (event) => {
  const countryButton = event.target.closest("[data-country]");
  if (countryButton) {
    selectCountry(countryButton.dataset.country);
    return;
  }
  const clubButton = event.target.closest("[data-club]");
  if (clubButton) openBattle(clubButton.dataset.club);
});

document.getElementById("countryStage").addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const territory = event.target.closest("[data-club]");
  if (!territory) return;
  event.preventDefault();
  openBattle(territory.dataset.club);
});

document.getElementById("backToAtlas").addEventListener("click", () => {
  renderCountryMap();
  setMapView("atlas");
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
  if (finish) finishGame("Todos los territorios alcanzaron su límite de ataques.");
  else returnToAtlas();
});

document.getElementById("resetGame").addEventListener("click", () => {
  if (confirm("¿Reiniciar toda la conquista y borrar los territorios?")) resetGame();
});

document.getElementById("playAgain").addEventListener("click", resetGame);

renderConfiguredDuration();

if (state.running || state.finished) {
  showGame();
  if (state.running && state.endAt <= Date.now())
    finishGame(`Se agotaron los ${DURACION_BATALLA_MINUTOS} minutos.`);
  if (state.finished) finishGame("La campaña guardada ya terminó.");
}
}

iniciarAtacaFutbolero().catch((error) => {
  console.error("No se pudo iniciar Ataca Futbolero", error);
  const setup = document.getElementById("setupScreen");
  setup.innerHTML = `<div class="data-error"><span>ERROR DE DATOS</span><h2>No se pudieron cargar los clubes y preguntas.</h2><p>Abre el proyecto mediante un servidor HTTP local y vuelve a intentarlo.</p><button type="button" onclick="location.reload()">Reintentar</button></div>`;
});

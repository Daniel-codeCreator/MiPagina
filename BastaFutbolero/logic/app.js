import {
  categoriasDeSala,
  contextoDeRonda,
  elegirLetra,
  modoDeSala,
  normalizarRespuesta,
  respuestaElegible,
} from "./categories.js?v=2";
import { elegirClub } from "./clubs.js?v=1";
import { crearServicioSalas } from "./room-service.js";

const MAX_JUGADORES = 5;
const CUENTA_BASTA_MS = 5000;
const state = {
  service: null,
  online: false,
  room: null,
  code: "",
  unsubscribe: null,
  playerId:
    sessionStorage.getItem("bastaPlayerId") ||
    crypto.randomUUID().replaceAll("-", ""),
  draft: {},
  roundKey: "",
  timer: null,
  submitting: false,
  starting: false,
  confirmingReview: false,
};
sessionStorage.setItem("bastaPlayerId", state.playerId);

const $ = (selector) => document.querySelector(selector);
const screens = [
  "setupScreen",
  "lobbyScreen",
  "gameScreen",
  "reviewScreen",
  "resultsScreen",
];

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showScreen(id) {
  screens.forEach((screen) => {
    document.getElementById(screen).hidden = screen !== id;
  });
}

function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");
  window.clearTimeout(toast.timeout);
  toast.timeout = window.setTimeout(
    () => element.classList.remove("show"),
    2600,
  );
}

function cleanName(value) {
  return value.trim().replace(/\s+/g, " ").slice(0, 18);
}

function now() {
  return state.service?.now?.() ?? Date.now();
}

function randomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(
    { length: 6 },
    () => chars[Math.floor(Math.random() * chars.length)],
  ).join("");
}

function currentPlayer(room = state.room) {
  return room?.players?.[state.playerId];
}

function isHost(room = state.room) {
  return room?.hostId === state.playerId;
}

async function createRoom(name) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = randomCode();
    const room = {
      code,
      hostId: state.playerId,
      status: "lobby",
      mode: "letters",
      theme: "futbol",
      duration: 90,
      round: 0,
      letter: "",
      clubId: "",
      players: {
        [state.playerId]: { name, score: 0, joinedAt: now() },
      },
      answers: {},
      createdAt: now(),
    };
    if (await state.service.create(code, room)) {
      connectRoom(code);
      return;
    }
  }
  throw new Error("No se pudo generar un código. Inténtalo otra vez.");
}

async function joinRoom(code, name) {
  const normalizedCode = code.trim().toUpperCase();
  const existing = await state.service.get(normalizedCode);
  if (!existing) throw new Error("La sala no existe.");
  if (existing.status !== "lobby") throw new Error("La partida ya comenzó.");
  if (
    !existing.players?.[state.playerId] &&
    Object.keys(existing.players || {}).length >= MAX_JUGADORES
  )
    throw new Error("La sala ya tiene cinco jugadores.");
  const joined = await state.service.mutate(normalizedCode, (room) => {
    if (!room || room.status !== "lobby") return room;
    if (room.players?.[state.playerId]) return room;
    if (Object.keys(room.players || {}).length >= MAX_JUGADORES) return room;
    room.players ||= {};
    room.players[state.playerId] = { name, score: 0, joinedAt: now() };
    return room;
  });
  if (!joined?.players?.[state.playerId])
    throw new Error("No fue posible entrar. La sala pudo llenarse o comenzar.");
  connectRoom(normalizedCode);
}

function connectRoom(code) {
  state.unsubscribe?.();
  state.code = code;
  state.unsubscribe = state.service.subscribe(code, syncRoom);
}

function syncRoom(room) {
  if (!room) {
    if (state.code) toast("La sala fue cerrada.");
    resetToSetup();
    return;
  }
  state.room = room;
  if (room.status === "lobby") renderLobby();
  if (room.status === "playing") renderGame();
  if (room.status === "review") renderReview();
  if (room.status === "results") renderResults();
}

function renderLobby() {
  stopTimer();
  showScreen("lobbyScreen");
  $("#roomCode").textContent = state.room.code;
  const players = Object.entries(state.room.players || {}).sort(
    ([, a], [, b]) => a.joinedAt - b.joinedAt,
  );
  $("#playerCount").textContent = `${players.length} / ${MAX_JUGADORES}`;
  $("#playersList").innerHTML = players
    .map(
      ([id, player]) =>
        `<div class="player-row"><i></i><span>${escapeHtml(player.name)}</span><small>${id === state.room.hostId ? "ANFITRIÓN" : "LISTO"}</small></div>`,
    )
    .join("");
  document.querySelectorAll("[data-theme]").forEach((button) => {
    button.classList.toggle(
      "selected",
      button.dataset.theme === state.room.theme,
    );
  });
  const mode = modoDeSala(state.room);
  document.querySelectorAll("[data-mode]").forEach((button) => {
    button.classList.toggle("selected", button.dataset.mode === mode);
  });
  document.querySelectorAll("[data-duration]").forEach((button) => {
    button.classList.toggle(
      "selected",
      Number(button.dataset.duration) === state.room.duration,
    );
  });
  const host = isHost();
  $("#modeOptions").disabled = !host;
  $("#themeOptions").hidden = mode === "clubs";
  $("#themeOptions").disabled = !host;
  $("#durationOptions").disabled = !host;
  $("#startRound").hidden = !host;
  $("#startRound").disabled = players.length < 2;
  $("#modeDescription").textContent =
    mode === "clubs"
      ? "Un club aleatorio y seis categorías históricas. El anfitrión revisa las respuestas."
      : "Una letra aleatoria y categorías de fútbol o del Basta clásico.";
  $("#hostHelp").textContent = host
    ? players.length < 2
      ? "Necesitas al menos dos jugadores para empezar."
      : "Todos están listos. Puedes iniciar la ronda."
    : "El anfitrión elegirá la modalidad y comenzará la ronda.";
}

async function updateSetting(key, value) {
  await state.service.mutate(state.code, (room) => {
    if (!room || room.hostId !== state.playerId || room.status !== "lobby")
      return room;
    room[key] = value;
    return room;
  });
}

async function startRound() {
  if (state.starting) return;
  state.starting = true;
  try {
    await state.service.mutate(state.code, (room) => {
      if (!room || room.hostId !== state.playerId) return room;
      if (room.status !== "lobby" && room.status !== "results") return room;
      if (Object.keys(room.players || {}).length < 2) return room;
      room.status = "playing";
      room.round = (room.round || 0) + 1;
      if (modoDeSala(room) === "clubs") {
        const club = elegirClub(room.clubId);
        room.clubId = club.id;
        room.letter = "";
      } else {
        room.letter = elegirLetra(room.letter);
        room.clubId = "";
      }
      room.startedAt = now();
      room.endsAt = room.startedAt + room.duration * 1000;
      room.stopAt = null;
      room.stoppedBy = null;
      room.answers = {};
      room.validations = null;
      room.roundResults = null;
      return room;
    });
  } finally {
    state.starting = false;
  }
}

function renderGame() {
  showScreen("gameScreen");
  $("#roundNumber").textContent = state.room.round;
  const context = contextoDeRonda(state.room);
  $("#roundPromptLabel").textContent = context.label;
  $("#roundPrompt").textContent = context.value;
  $("#roundPromptCard").classList.toggle(
    "club-prompt",
    modoDeSala(state.room) === "clubs",
  );
  $("#stopNotice").hidden = !state.room.stopAt;
  const key = `${state.code}-${state.room.round}-${modoDeSala(state.room)}-${state.room.clubId || state.room.letter}`;
  if (state.roundKey !== key) {
    state.roundKey = key;
    state.draft = {};
    state.submitting = false;
    const categories = categoriasDeSala(state.room);
    $("#answersForm").style.setProperty("--category-count", categories.length);
    $("#answersForm").innerHTML = categories
      .map(
        (category) =>
          `<label class="answer-field"><span>${escapeHtml(category)}</span><input data-answer="${escapeHtml(category)}" autocomplete="off" maxlength="40" placeholder="${escapeHtml(context.placeholder)}" /><b>${escapeHtml(context.marker)}</b></label>`,
      )
      .join("");
    $("#answersForm input")?.focus();
  }
  const submitted = Boolean(state.room.answers?.[state.playerId]);
  $("#bastaButton").disabled = submitted;
  document
    .querySelectorAll("[data-answer]")
    .forEach((input) => (input.disabled = submitted));
  $("#submitState").textContent = submitted
    ? "Respuestas entregadas. Esperando al resto..."
    : "Completa tus respuestas y pulsa BASTA";
  startTimer();
}

function deadline(room = state.room) {
  return Math.min(room.endsAt, room.stopAt || Number.POSITIVE_INFINITY);
}

function startTimer() {
  if (state.timer) return;
  const tick = async () => {
    if (state.room?.status !== "playing") return stopTimer();
    const remaining = Math.max(0, deadline() - now());
    const seconds = Math.ceil(remaining / 1000);
    $("#roundTimer").textContent =
      `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    if (remaining <= 0 && !state.submitting) {
      state.submitting = true;
      await submitAnswers(false);
      window.setTimeout(finalizeRound, 900);
    }
  };
  tick();
  state.timer = window.setInterval(tick, 250);
}

function stopTimer() {
  window.clearInterval(state.timer);
  state.timer = null;
}

async function submitAnswers(callBasta) {
  document.querySelectorAll("[data-answer]").forEach((input) => {
    state.draft[input.dataset.answer] = input.value.trim();
  });
  await state.service.mutate(state.code, (room) => {
    if (!room || room.status !== "playing") return room;
    room.answers ||= {};
    room.answers[state.playerId] ||= {
      values: state.draft,
      submittedAt: now(),
    };
    if (callBasta && !room.stopAt) {
      room.stopAt = now() + CUENTA_BASTA_MS;
      room.stoppedBy = state.playerId;
    }
    return room;
  });
}

async function callBasta() {
  if (state.submitting) return;
  state.submitting = true;
  await submitAnswers(true);
  toast("¡BASTA! Todos tienen cinco segundos.");
  window.setTimeout(finalizeRound, CUENTA_BASTA_MS + 1000);
}

function scoreRound(room) {
  const categories = categoriasDeSala(room);
  const players = Object.keys(room.players || {});
  const scores = Object.fromEntries(players.map((id) => [id, 0]));
  const breakdown = Object.fromEntries(players.map((id) => [id, {}]));
  categories.forEach((category) => {
    const values = players
      .map((id, index) => {
        const rawValue = room.answers?.[id]?.values?.[category] || "";
        return respuestaElegible(room, rawValue) &&
          room.validations?.[players[index]]?.[category] === true
          ? normalizarRespuesta(rawValue)
          : "";
      });
    const counts = values.map((value) =>
      value
        ? values.filter((other) => equivalentAnswers(value, other)).length
        : 0,
    );
    players.forEach((id, index) => {
      const value = values[index];
      const points = value ? (counts[index] === 1 ? 10 : 5) : 0;
      scores[id] += points;
      breakdown[id][category] = points;
    });
  });
  return { scores, breakdown };
}

function equivalentAnswers(first, second) {
  if (first === second) return true;
  if (Math.max(first.length, second.length) < 5) return false;
  if (Math.abs(first.length - second.length) > 1) return false;
  const sameLength = first.length === second.length;
  const longer = first.length >= second.length ? first : second;
  const shorter = first.length >= second.length ? second : first;
  let differences = 0;
  let longIndex = 0;
  let shortIndex = 0;
  while (longIndex < longer.length && shortIndex < shorter.length) {
    if (longer[longIndex] === shorter[shortIndex]) {
      longIndex++;
      shortIndex++;
      continue;
    }
    if (++differences > 1) return false;
    longIndex++;
    if (sameLength) shortIndex++;
  }
  if (longIndex < longer.length) differences++;
  return differences <= 1;
}

async function finalizeRound() {
  await state.service.mutate(state.code, (room) => {
    if (!room || room.status !== "playing" || now() < deadline(room))
      return room;
    const categories = categoriasDeSala(room);
    room.validations = Object.fromEntries(
      Object.keys(room.players || {}).map((id) => [
        id,
        Object.fromEntries(
          categories.map((category) => {
            const value = room.answers?.[id]?.values?.[category] || "";
            return [
              category,
              respuestaElegible(room, value) ? "pending" : false,
            ];
          }),
        ),
      ]),
    );
    room.status = "review";
    return room;
  });
}

function renderReview() {
  stopTimer();
  showScreen("reviewScreen");
  const categories = categoriasDeSala(state.room);
  const context = contextoDeRonda(state.room);
  $("#reviewTarget").textContent = `${context.label}: ${context.value}`;
  const players = Object.entries(state.room.players || {});
  const host = isHost();
  const pending = players.reduce(
    (total, [id]) =>
      total +
      categories.filter(
        (category) => state.room.validations?.[id]?.[category] === "pending",
      ).length,
    0,
  );
  $("#reviewHelp").textContent = host
    ? pending
      ? `Quedan ${pending} respuestas por revisar.`
      : "Todo revisado. Ya puedes confirmar la puntuación."
    : "El anfitrión está comprobando las respuestas.";
  $("#confirmReview").hidden = !host;
  $("#confirmReview").disabled = state.confirmingReview || pending > 0;
  $("#reviewBoard").style.setProperty("--review-columns", categories.length);
  $("#reviewBoard").innerHTML = `
    <div class="review-table">
      <b class="review-corner">JUGADOR</b>
      ${categories.map((category) => `<b class="review-category">${escapeHtml(category)}</b>`).join("")}
      ${players
        .map(
          ([id, player]) => `
            <b class="review-player">${escapeHtml(player.name)}</b>
            ${categories
              .map((category, categoryIndex) => {
                const rawValue =
                  state.room.answers?.[id]?.values?.[category]?.trim() || "";
                const value = rawValue || "—";
                const eligible = respuestaElegible(state.room, rawValue);
                const decision = state.room.validations?.[id]?.[category];
                const status =
                  decision === "pending"
                    ? "pending"
                    : decision
                      ? "valid"
                      : "invalid";
                return `<div class="review-answer ${status}"><span>${escapeHtml(value)}</span>${
                  host && eligible
                    ? `<div class="review-decisions"><button type="button" data-review-player="${id}" data-review-category="${categoryIndex}" data-review-value="true" class="${decision === true ? "selected valid" : ""}">Válida</button><button type="button" data-review-player="${id}" data-review-category="${categoryIndex}" data-review-value="false" class="${decision === false ? "selected invalid" : ""}">Inválida</button></div>`
                    : `<small>${status === "pending" ? "PENDIENTE" : status === "valid" ? "VÁLIDA" : "INVÁLIDA"}</small>`
                }</div>`;
              })
              .join("")}`,
        )
        .join("")}
    </div>`;
}

async function setValidation(playerId, categoryIndex, valid) {
  await state.service.mutate(state.code, (room) => {
    if (!room || room.status !== "review" || room.hostId !== state.playerId)
      return room;
    const category = categoriasDeSala(room)[categoryIndex];
    if (!category) return room;
    const value = room.answers?.[playerId]?.values?.[category] || "";
    if (!respuestaElegible(room, value)) return room;
    room.validations[playerId][category] = valid;
    return room;
  });
}

async function confirmReview() {
  if (state.confirmingReview) return;
  state.confirmingReview = true;
  $("#confirmReview").disabled = true;
  try {
    await state.service.mutate(state.code, (room) => {
      if (!room || room.status !== "review" || room.hostId !== state.playerId)
        return room;
      const categories = categoriasDeSala(room);
      const hasPending = Object.keys(room.players || {}).some((id) =>
        categories.some(
          (category) => room.validations?.[id]?.[category] === "pending",
        ),
      );
      if (hasPending) return room;
      const { scores, breakdown } = scoreRound(room);
      Object.entries(scores).forEach(([id, score]) => {
        if (room.players[id]) room.players[id].score += score;
      });
      room.roundResults = {
        scores,
        breakdown,
        answers: room.answers || {},
        validations: room.validations || {},
      };
      room.status = "results";
      return room;
    });
  } finally {
    state.confirmingReview = false;
  }
}

function renderResults() {
  stopTimer();
  showScreen("resultsScreen");
  const categories = categoriasDeSala(state.room);
  const context = contextoDeRonda(state.room);
  $("#resultsTarget").textContent = `${context.label}: ${context.value}`;
  const players = Object.entries(state.room.players || {});
  $("#roundResults").innerHTML = categories
    .map(
      (category) =>
        `<section class="result-category"><h3>${escapeHtml(category)}</h3>${players
          .map(([id, player]) => {
            const value =
              state.room.roundResults?.answers?.[id]?.values?.[category] || "—";
            const points =
              state.room.roundResults?.breakdown?.[id]?.[category] || 0;
            const valid = Boolean(
              state.room.roundResults?.validations?.[id]?.[category],
            );
            return `<div class="result-row"><b>${escapeHtml(player.name)}</b><span>${escapeHtml(value)}</span><b class="${valid ? "" : "invalid-result"}">${valid ? `+${points}` : "INVÁLIDA"}</b></div>`;
          })
          .join("")}</section>`,
    )
    .join("");
  const ranking = players.sort(([, a], [, b]) => b.score - a.score);
  $("#leaderboard").innerHTML = ranking
    .map(
      ([, player], index) =>
        `<div class="leader-row"><i>${index + 1}</i><span>${escapeHtml(player.name)}</span><b>${player.score} pts</b></div>`,
    )
    .join("");
  $("#nextRound").hidden = !isHost();
  $("#nextRound").textContent = isHost()
    ? "Jugar otra ronda"
    : "Esperando al anfitrión";
}

async function leaveRoom() {
  if (!state.code) return resetToSetup();
  const code = state.code;
  await state.service.mutate(code, (room) => {
    if (!room?.players?.[state.playerId]) return room;
    delete room.players[state.playerId];
    const remaining = Object.keys(room.players);
    if (!remaining.length) return null;
    if (room.hostId === state.playerId) room.hostId = remaining[0];
    return room;
  });
  resetToSetup();
}

function resetToSetup() {
  stopTimer();
  state.unsubscribe?.();
  state.unsubscribe = null;
  state.room = null;
  state.code = "";
  state.roundKey = "";
  state.draft = {};
  state.submitting = false;
  state.starting = false;
  state.confirmingReview = false;
  showScreen("setupScreen");
}

$("#createForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = cleanName($("#createName").value);
  if (!name) return;
  try {
    $("#setupMessage").textContent = "Creando sala...";
    await createRoom(name);
    $("#setupMessage").textContent = "";
  } catch (error) {
    $("#setupMessage").textContent = error.message;
  }
});

$("#joinForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = cleanName($("#joinName").value);
  if (!name) {
    $("#setupMessage").textContent = "Escribe un nombre válido.";
    return;
  }
  try {
    $("#setupMessage").textContent = "Entrando a la sala...";
    await joinRoom($("#roomCodeInput").value, name);
    $("#setupMessage").textContent = "";
  } catch (error) {
    $("#setupMessage").textContent = error.message;
  }
});

$("#roomCodeInput").addEventListener("input", (event) => {
  event.target.value = event.target.value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
});
$("#copyCode").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(state.code);
    toast("Código copiado.");
  } catch {
    toast(`Código de sala: ${state.code}`);
  }
});
$("#themeOptions").addEventListener("click", (event) => {
  const button = event.target.closest("[data-theme]");
  if (button) updateSetting("theme", button.dataset.theme);
});
$("#modeOptions").addEventListener("click", (event) => {
  const button = event.target.closest("[data-mode]");
  if (button) updateSetting("mode", button.dataset.mode);
});
$("#durationOptions").addEventListener("click", (event) => {
  const button = event.target.closest("[data-duration]");
  if (button) updateSetting("duration", Number(button.dataset.duration));
});
$("#startRound").addEventListener("click", startRound);
$("#answersForm").addEventListener("input", (event) => {
  const input = event.target.closest("[data-answer]");
  if (input) state.draft[input.dataset.answer] = input.value;
});
$("#bastaButton").addEventListener("click", callBasta);
$("#reviewBoard").addEventListener("click", (event) => {
  const button = event.target.closest("[data-review-value]");
  if (button)
    setValidation(
      button.dataset.reviewPlayer,
      Number(button.dataset.reviewCategory),
      button.dataset.reviewValue === "true",
    );
});
$("#confirmReview").addEventListener("click", confirmReview);
$("#nextRound").addEventListener("click", startRound);
$("#leaveLobby").addEventListener("click", leaveRoom);
$("#leaveGame").addEventListener("click", leaveRoom);
$("#leaveReview").addEventListener("click", leaveRoom);
$("#leaveResults").addEventListener("click", leaveRoom);

try {
  const connection = await crearServicioSalas();
  state.service = connection.service;
  state.online = connection.online;
  document
    .querySelectorAll("#createForm button, #joinForm button")
    .forEach((button) => (button.disabled = false));
  $("#connectionBadge").textContent = connection.online
    ? "ONLINE · FIREBASE"
    : "MODO LOCAL · CONFIGURA FIREBASE";
  $("#connectionBadge").classList.toggle("online", connection.online);
} catch (error) {
  $("#setupMessage").textContent = `No se pudo conectar: ${error.message}`;
  $("#connectionBadge").textContent = "SIN CONEXIÓN";
}

const KEY = "champions_quiniela_2026_27_uefa_v1";
const FAVORITE_TEAM_KEY = "champions_favorite_team";
const matches = UEFA_CHAMPIONS_DATA.matches.map((match, id) => ({
  id,
  ...match,
  homeScore: match.score?.home ?? null,
  awayScore: match.score?.away ?? null,
}));
function parseStored(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    localStorage.removeItem(key);
    return null;
  }
}
const savedState = parseStored(KEY);
let state = {
  simulated: {},
  winners: {},
  tieScores: {},
  lockedTies: {},
  playerStats: null,
  ...(savedState || {}),
};
let activeSimulationMatchday = null;
let simulacionIAEnCurso = false;
let modoActivo = "real";
let jornadaSeleccionada = "5";
const jornadaPorModo = { real: "5", propia: "5", ia: "5" };
let filtroEstado = "todos";
let textoBusqueda = "";
let favoriteTeam = localStorage.getItem(FAVORITE_TEAM_KEY) || "";
const teamLogos = new Map(
  UEFA_CHAMPIONS_DATA.standings.map((team) => [
    team.name,
    `https://img.uefa.com/imgml/TP/teams/logos/70x70/${team.team}.png`,
  ]),
);
const playerStats = {
  scorers: [
    ["Luis Suarez", "Sporting CP", 6],
    ["Tasos Douvikas", "Como", 6],
    ["Kylian Mbappe", "Real Madrid", 6],
    ["Nicolo Tresoldi", "Club Brugge", 5],
    ["Erling Haaland", "Man City", 5],
  ],
  assisters: [
    ["Arda Guler", "Real Madrid", 5],
    ["Nico Paz", "Como", 5],
    ["Lamine Yamal", "Barcelona", 4],
    ["Brahim Diaz", "Real Madrid", 4],
    ["Yvan Dibango", "LASK", 3],
  ],
};

function tieneFavorito(partido) {
  return (
    !!favoriteTeam &&
    (partido.home === favoriteTeam || partido.away === favoriteTeam)
  );
}

function priorizarFavorito(partidos) {
  return partidos
    .slice()
    .sort((a, b) => Number(tieneFavorito(b)) - Number(tieneFavorito(a)));
}

function configurarClubFavorito() {
  const selector = document.getElementById("favoriteTeam");
  const equipos = UEFA_CHAMPIONS_DATA.standings
    .map((equipo) => equipo.name)
    .sort((a, b) => a.localeCompare(b, "es"));
  selector.innerHTML = `<option value="">Sin club favorito</option>${equipos
    .map((equipo) => `<option value="${esc(equipo)}">${esc(equipo)}</option>`)
    .join("")}`;
  selector.value = equipos.includes(favoriteTeam) ? favoriteTeam : "";
  actualizarClubFavorito();
  selector.addEventListener("change", (evento) => {
    favoriteTeam = evento.target.value;
    localStorage.setItem(FAVORITE_TEAM_KEY, favoriteTeam);
    actualizarClubFavorito();
    renderMatches();
    renderKnockout();
  });
}

function actualizarClubFavorito() {
  const display = document.getElementById("favoriteTeamDisplay");
  display.hidden = !favoriteTeam;
  if (!favoriteTeam) return;
  document.getElementById("favoriteTeamCrest").src =
    teamLogos.get(favoriteTeam) || "";
  document.getElementById("favoriteTeamCrest").alt =
    `Escudo de ${favoriteTeam}`;
  document.getElementById("favoriteTeamName").textContent = favoriteTeam;
}
const jugadoresIA = {
  "Real Madrid": [
    "Kylian Mbappé",
    "Vinícius Júnior",
    "Jude Bellingham",
    "Rodrygo",
  ],
  Paris: ["Ousmane Dembélé", "Khvicha Kvaratskhelia", "Désiré Doué", "Vitinha"],
  Barcelona: ["Lamine Yamal", "Raphinha", "Pedri", "Dani Olmo"],
  Liverpool: ["Alexander Isak", "Florian Wirtz", "Mohamed Salah", "Cody Gakpo"],
  Arsenal: ["Bukayo Saka", "Viktor Gyökeres", "Martin Ødegaard", "Declan Rice"],
  "Man City": ["Erling Haaland", "Phil Foden", "Jérémy Doku", "Rayan Cherki"],
  "Bayern München": [
    "Harry Kane",
    "Jamal Musiala",
    "Michael Olise",
    "Luis Díaz",
  ],
  Inter: [
    "Lautaro Martínez",
    "Marcus Thuram",
    "Nicolò Barella",
    "Hakan Çalhanoğlu",
  ],
  "Man Utd": [
    "Bruno Fernandes",
    "Benjamin Šeško",
    "Bryan Mbeumo",
    "Matheus Cunha",
  ],
  "B. Dortmund": ["Serhou Guirassy", "Karim Adeyemi", "Julian Brandt"],
  Napoli: ["Rasmus Højlund", "Kevin De Bruyne", "Scott McTominay"],
  Atleti: ["Julián Álvarez", "Álex Baena", "Antoine Griezmann"],
  Porto: ["Samu Aghehowa", "Pepê", "Rodrigo Mora"],
};

function jugadorDelEquipo(equipo, indice = 0) {
  const jugadores = jugadoresIA[equipo];
  return jugadores?.length
    ? jugadores[indice % jugadores.length]
    : "Jugador destacado";
}

const save = () => {
  const prediccion = {
    resultados: Object.fromEntries(
      Object.entries(state.simulated).map(([id, marcador]) => [
        id,
        { local: marcador.home, visita: marcador.away },
      ]),
    ),
    ganadores: state.winners,
    marcadoresLlaves: state.tieScores,
    bloqueadasLlaves: state.lockedTies,
    estadisticasJugadores: state.playerStats,
  };
  if (modoActivo === "propia") LogicaPredictPropia.reemplazar(prediccion);
  if (modoActivo === "ia") LogicaPredictIA.reemplazar(prediccion);
  localStorage.setItem(KEY, JSON.stringify(state));
};
const esc = (value) =>
  String(value || "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
const crest = (team) =>
  teamLogos.has(team)
    ? `<img class="crest" src="${teamLogos.get(team)}" alt="" onerror="this.hidden=true">`
    : "";
const matchScore = (match) =>
  match.status === "FINISHED"
    ? { home: match.homeScore, away: match.awayScore, official: true }
    : state.simulated[match.id]
      ? { ...state.simulated[match.id], official: false }
      : null;

function cambiarModo(modo) {
  if (simulacionIAEnCurso) return;
  modoActivo = modo;
  jornadaSeleccionada = jornadaPorModo[modo];
  const origen =
    modo === "propia"
      ? LogicaPredictPropia.cargar()
      : modo === "ia"
        ? LogicaPredictIA.cargar()
        : { resultados: {}, ganadores: {}, marcadoresLlaves: {} };
  state = {
    simulated: Object.fromEntries(
      Object.entries(origen.resultados || {}).map(([id, valor]) => [
        id,
        { home: valor.local, away: valor.visita },
      ]),
    ),
    winners: origen.ganadores || {},
    tieScores: origen.marcadoresLlaves || {},
    lockedTies: origen.bloqueadasLlaves || {},
    playerStats: origen.estadisticasJugadores || null,
  };
  if (modo === "ia")
    Object.keys(state.winners).forEach((id) => {
      state.lockedTies[id] = true;
    });
  document
    .querySelectorAll(".mode-tab")
    .forEach((boton) =>
      boton.classList.toggle("active", boton.dataset.mode === modo),
    );
  const notas = {
    real: "<strong>Resultados reales:</strong> muestra solo resultados oficiales de UEFA. Los proximos partidos no se pueden editar.",
    propia:
      "<strong>Prediccion propia:</strong> los resultados oficiales se mantienen fijos. Tus marcadores solo se aplican a partidos pendientes.",
    ia: "<strong>Prediccion IA:</strong> genera resultados aleatorios pero coherentes segun rendimiento actual. Puedes volver a simular para cambiar el escenario.",
  };
  document.getElementById("modoNota").innerHTML = notas[modo];
  document.querySelector(".header-actions").innerHTML =
    `${modo === "ia" ? `<button id="simulateAI" class="ai-button" ${simulacionIAEnCurso ? "disabled" : ""}>Simular con IA</button>` : ""}<button id="reiniciar" class="ghost" ${simulacionIAEnCurso ? "disabled" : ""}>Reiniciar datos</button>`;
  render();
}

function renderMatches() {
  const matchdays = [...new Set(matches.map((match) => match.matchday))];
  document.getElementById("nombreJornada").textContent =
    `Jornada ${jornadaSeleccionada}`;
  document.getElementById("matchdays").innerHTML = matchdays
    .map((matchday) => {
      const games = matches
        .filter(
          (match) =>
            match.matchday === matchday &&
            String(matchday) === jornadaSeleccionada,
        )
        .filter((match) => {
          const jugado = !!matchScore(match);
          return (
            (filtroEstado === "todos" ||
              (filtroEstado === "jugados" && jugado) ||
              (filtroEstado === "pendientes" && !jugado)) &&
            `${match.home} ${match.away}`.toLowerCase().includes(textoBusqueda)
          );
        });
      const partidosOrdenados = priorizarFavorito(games);
      if (!games.length) return "";
      return `<h3 class="day-title">Jornada ${matchday}</h3><div class="matches">${partidosOrdenados
        .map((match) => {
          const score = matchScore(match);
          const result = score
            ? `<div class="locked">${score.official ? "Resultado oficial" : "Simulacion guardada"}: ${score.home} - ${score.away}</div>`
            : modoActivo === "real"
              ? `<div class="locked">Partido pendiente. Disponible en Prediccion propia o IA.</div>`
              : modoActivo === "ia"
                ? `<div class="locked">La IA generara este resultado al pulsar Simular con IA.</div>`
                : `<div class="result-entry"><span>Tu prediccion:</span><input type="number" min="0" max="20" data-score="${match.id}-home"><b>-</b><input type="number" min="0" max="20" data-score="${match.id}-away"><button class="save-result" data-save="${match.id}">Guardar</button></div>`;
          return `<article class="match ${score ? "done" : ""} ${activeSimulationMatchday === matchday ? "ai-active" : ""}"><div class="meta"><span>${match.date}</span><span>${score?.official ? "OFICIAL" : "POR JUGAR"}</span></div><div class="teams"><span>${crest(match.home)}${esc(match.home)}</span><strong>${score ? score.home : "-"}</strong><span>${esc(match.away)}${crest(match.away)} ${score ? score.away : ""}</span></div>${result}</article>`;
        })
        .join("")}</div>`;
    })
    .join("");
}

function renderAIProgress() {
  const target = document.getElementById("aiProgress");
  if (!activeSimulationMatchday) {
    target.innerHTML = "";
    return;
  }
  const leaders = table().slice(0, 8);
  target.innerHTML = `<div class="ai-progress"><strong>IA simulando jornada ${activeSimulationMatchday}</strong><div class="ai-top">${leaders.map((team, index) => `<span>${index + 1}. ${esc(team.team)} <b>${team.pts}</b></span>`).join("")}</div></div>`;
}

function table() {
  const teams = Object.fromEntries(
    UEFA_CHAMPIONS_DATA.standings.map((item) => [
      item.name,
      {
        team: item.name,
        pts: 0,
        pj: 0,
        pg: 0,
        pe: 0,
        pp: 0,
        pgVisitante: 0,
        gf: 0,
        gc: 0,
        df: 0,
      },
    ]),
  );
  matches.forEach((match) => {
    const score = matchScore(match);
    if (!score) return;
    const home = teams[match.home];
    const away = teams[match.away];
    home.pj++;
    away.pj++;
    home.gf += score.home;
    home.gc += score.away;
    away.gf += score.away;
    away.gc += score.home;
    if (score.home > score.away) {
      home.pg++;
      home.pts += 3;
      away.pp++;
    } else if (score.away > score.home) {
      away.pg++;
      away.pgVisitante++;
      away.pts += 3;
      home.pp++;
    } else {
      home.pe++;
      away.pe++;
      home.pts++;
      away.pts++;
    }
  });
  return Object.values(teams)
    .map((item) => ({ ...item, df: item.gf - item.gc }))
    .sort(
      (a, b) =>
        b.pts - a.pts ||
        b.df - a.df ||
        b.gf - a.gf ||
        b.pg - a.pg ||
        b.pgVisitante - a.pgVisitante ||
        a.team.localeCompare(b.team),
    );
}

function renderTable() {
  const posicionesReales = new Map(
    UEFA_CHAMPIONS_DATA.standings.map((team, indice) => [
      team.name,
      indice + 1,
    ]),
  );
  document.getElementById("standingsBody").innerHTML = table()
    .map((team, index) => {
      const variacion = posicionesReales.get(team.team) - (index + 1);
      const flecha = variacion
        ? `<small>${variacion > 0 ? "▲" : "▼"}${Math.abs(variacion)}</small>`
        : "";
      return `<tr class="${index < 8 ? "direct" : index < 24 ? "playoff" : "out"}"><td>${index + 1} ${flecha}</td><td>${crest(team.team)}${esc(team.team)}</td><td>${team.pts}</td><td>${team.pj}</td><td>${team.pg}</td><td>${team.pe}</td><td>${team.pp}</td><td>${team.gf}</td><td>${team.gc}</td><td>${team.df}</td></tr>`;
    })
    .join("");
}

function winner(id) {
  return state.winners[id] || "";
}
function faseLigaCompleta() {
  return matches.every((match) => !!matchScore(match));
}
const championsPrevias = {
  "Real Madrid": 15,
  Barcelona: 5,
  "Bayern München": 6,
  Liverpool: 6,
  Inter: 3,
  "Man Utd": 3,
  Chelsea: 2,
  Juventus: 2,
  Benfica: 2,
  Porto: 2,
  "Man City": 1,
  Paris: 2,
  "B. Dortmund": 1,
  Feyenoord: 1,
  "Aston Villa": 1,
  PSV: 1,
  "Club Brugge": 0,
  "Real Betis": 0,
  Arsenal: 0,
  Atleti: 0,
};
let contextoCelebracion;
let focoAnteriorModal;

function sonarCelebracion() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  contextoCelebracion ||= new AudioContext();
  contextoCelebracion.resume();
  const inicio = contextoCelebracion.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((nota, indice) => {
    const oscilador = contextoCelebracion.createOscillator();
    const volumen = contextoCelebracion.createGain();
    const momento = inicio + indice * 0.16;
    oscilador.type = indice === 3 ? "triangle" : "sine";
    oscilador.frequency.setValueAtTime(nota, momento);
    volumen.gain.setValueAtTime(0.001, momento);
    volumen.gain.exponentialRampToValueAtTime(0.13, momento + 0.025);
    volumen.gain.exponentialRampToValueAtTime(0.001, momento + 0.42);
    oscilador.connect(volumen).connect(contextoCelebracion.destination);
    oscilador.start(momento);
    oscilador.stop(momento + 0.45);
  });
}

function celebrarCampeon(equipo) {
  if (!equipo) return;
  const modal = document.getElementById("modalCampeon");
  if (modal.hidden) focoAnteriorModal = document.activeElement;
  const anteriores = championsPrevias[equipo] || 0;
  document.getElementById("nombreCampeon").textContent = equipo;
  document.getElementById("escudoCampeon").src = teamLogos.get(equipo) || "";
  document.getElementById("mensajeCampeon").textContent = anteriores
    ? `Felicidades: gana su ${anteriores + 1}a Champions League`
    : "Felicidades: gana su primera Champions League";
  const confeti = document.getElementById("confeti");
  confeti.innerHTML = Array.from(
    { length: 70 },
    (_, indice) =>
      `<i class="confetti" style="left:${Math.random() * 100}%;background:${["#f5ca52", "#4c83ff", "#ffffff", "#e74c64"][indice % 4]};--drift:${Math.round((Math.random() - 0.5) * 260)}px;animation-delay:${Math.random() * 0.8}s"></i>`,
  ).join("");
  sonarCelebracion();
  modal.hidden = false;
  document.getElementById("cerrarCampeon").focus();
}

function cerrarCelebracion() {
  document.getElementById("modalCampeon").hidden = true;
  focoAnteriorModal?.focus();
}

function resumenCuadro() {
  const campeon = state.winners.f || "Por definir";
  const finalistas = [winner("s0"), winner("s1")].filter(Boolean).join(" vs ");
  return `Mi cuadro de eliminatorias Champions League 2026/27\nFinal: ${finalistas || "Por definir"}\nCampeon: ${campeon}`;
}

function descargarCuadro() {
  document.body.classList.add("print-bracket");
  window.print();
  window.setTimeout(() => document.body.classList.remove("print-bracket"), 500);
}

async function compartirCuadro() {
  const texto = resumenCuadro();
  if (navigator.share) {
    try {
      await navigator.share({
        title: "Cuadro Champions League 2026/27",
        text: texto,
        url: location.href,
      });
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  }
  await navigator.clipboard?.writeText(texto);
  alert("El resumen del cuadro se copio para compartirlo.");
}

function tie(id, label, home, away) {
  const scores = state.tieScores[id] || {};
  const faseCompleta = faseLigaCompleta();
  const locked = !!state.lockedTies[id] || !faseCompleta;
  const isFinal = id === "f";
  const complete = isFinal
    ? scores.h1 !== undefined && scores.a1 !== undefined
    : scores.h1 !== undefined &&
      scores.a1 !== undefined &&
      scores.h2 !== undefined &&
      scores.a2 !== undefined;
  const totalHome =
    Number(scores.h1 || 0) + (isFinal ? 0 : Number(scores.h2 || 0));
  const totalAway =
    Number(scores.a1 || 0) + (isFinal ? 0 : Number(scores.a2 || 0));
  const tied = complete && totalHome === totalAway;
  const automaticWinner = !complete
    ? ""
    : totalHome > totalAway
      ? home
      : totalAway > totalHome
        ? away
        : scores.penales === "local"
          ? home
          : scores.penales === "visita"
            ? away
            : "";
  if (automaticWinner) state.winners[id] = automaticWinner;
  else if (complete) delete state.winners[id];
  const fields = isFinal
    ? `<div class="leg-scores"><span>Final</span><input ${locked ? "disabled" : ""} data-leg="${id}:h1" value="${scores.h1 ?? ""}" type="number" min="0"><b>-</b><input ${locked ? "disabled" : ""} data-leg="${id}:a1" value="${scores.a1 ?? ""}" type="number" min="0"></div>${tied ? `<div class="penalty-score">Penales: <input ${locked ? "disabled" : ""} data-leg="${id}:ph" value="${scores.ph ?? ""}" type="number" min="0"> - <input ${locked ? "disabled" : ""} data-leg="${id}:pa" value="${scores.pa ?? ""}" type="number" min="0"><label><input ${locked ? "disabled" : ""} type="radio" name="${id}" data-penalty="${id}:local" ${scores.penales === "local" ? "checked" : ""}> Pasa ${esc(home)}</label><label><input ${locked ? "disabled" : ""} type="radio" name="${id}" data-penalty="${id}:visita" ${scores.penales === "visita" ? "checked" : ""}> Pasa ${esc(away)}</label></div>` : ""}`
    : `<div class="leg-scores"><span>Ida</span><input ${locked ? "disabled" : ""} data-leg="${id}:h1" value="${scores.h1 ?? ""}" type="number" min="0"><b>-</b><input ${locked ? "disabled" : ""} data-leg="${id}:a1" value="${scores.a1 ?? ""}" type="number" min="0"></div><div class="leg-scores"><span>Vuelta</span><input ${locked ? "disabled" : ""} data-leg="${id}:h2" value="${scores.h2 ?? ""}" type="number" min="0"><b>-</b><input ${locked ? "disabled" : ""} data-leg="${id}:a2" value="${scores.a2 ?? ""}" type="number" min="0"></div>${tied ? `<div class="penalty-score">Penales: <input ${locked ? "disabled" : ""} data-leg="${id}:ph" value="${scores.ph ?? ""}" type="number" min="0"> - <input ${locked ? "disabled" : ""} data-leg="${id}:pa" value="${scores.pa ?? ""}" type="number" min="0"><label><input ${locked ? "disabled" : ""} type="radio" name="${id}" data-penalty="${id}:local" ${scores.penales === "local" ? "checked" : ""}> Pasa ${esc(home)}</label><label><input ${locked ? "disabled" : ""} type="radio" name="${id}" data-penalty="${id}:visita" ${scores.penales === "visita" ? "checked" : ""}> Pasa ${esc(away)}</label></div>` : ""}`;
  return `<article class="tie ${tieneFavorito({ home, away }) ? "favorite-tie" : ""}"><label>${label}</label><div>${crest(home)}${esc(home || "Por definir")} vs ${crest(away)}${esc(away || "Por definir")}</div>${fields}<div class="locked">${!faseCompleta ? "Completa la fase liga para habilitar eliminatorias." : automaticWinner ? `Avanza: ${esc(automaticWinner)}` : "El ganador se calcula con el marcador."}</div><button class="lock-tie" data-lock-tie="${id}" ${locked ? "disabled" : ""}>${locked ? (faseCompleta ? "Resultado bloqueado" : "Eliminatoria bloqueada") : "Guardar y bloquear resultado"}</button></article>`;
}

function renderPlayerStats() {
  const stats =
    modoActivo === "ia" && state.playerStats ? state.playerStats : playerStats;
  const renderList = (items, unit) =>
    items
      .map(
        (item, index) =>
          `<div class="player-row"><span class="player-rank">${index + 1}</span><div><div class="player-name">${esc(item[0])}</div><div class="player-club">${crest(item[1])}${esc(item[1])}</div></div><span class="player-total">${item[2]} ${unit}</span></div>`,
      )
      .join("");
  document.getElementById("scorers").innerHTML = renderList(stats.scorers, "G");
  document.getElementById("assisters").innerHTML = renderList(
    stats.assisters,
    "A",
  );
  const equipos = table()
    .slice()
    .sort((a, b) => b.gf - a.gf)
    .slice(0, 5);
  const ceros = table()
    .map((equipo) => ({
      ...equipo,
      ceros: matches.filter(
        (partido) =>
          (partido.away === equipo.team && matchScore(partido)?.home === 0) ||
          (partido.home === equipo.team && matchScore(partido)?.away === 0),
      ).length,
    }))
    .sort((a, b) => b.ceros - a.ceros)
    .slice(0, 5);
  document.getElementById("equiposGoleadores").innerHTML = renderList(
    equipos.map((e) => [e.team, e.team, e.gf]),
    "GF",
  );
  document.getElementById("porteriasCero").innerHTML = renderList(
    ceros.map((e) => [e.team, e.team, e.ceros]),
    "PC",
  );
  const campeon = modoActivo === "ia" ? winner("f") : "";
  const mvpFinalGuardado = stats.mvpFinal;
  const plantillaFinalista = jugadoresIA[campeon] || [];
  const mvpFinalValido =
    mvpFinalGuardado?.[1] === campeon &&
    (!plantillaFinalista.length ||
      plantillaFinalista.includes(mvpFinalGuardado[0]));
  const mvpFinal = mvpFinalValido
    ? mvpFinalGuardado
    : campeon
      ? [jugadorDelEquipo(campeon), campeon]
      : null;
  document.getElementById("mvpChampions").innerHTML = stats.mvp
    ? `<div class="mvp-card"><span>MVP CHAMPIONS</span><b>${esc(stats.mvp[0])}</b><small>${crest(stats.mvp[1])}${esc(stats.mvp[1])} · ${stats.mvp[2]} contribuciones</small></div>${mvpFinal ? `<div class="mvp-card final"><span>MVP FINAL</span><b>${esc(mvpFinal[0])}</b><small>${crest(mvpFinal[1])}${esc(mvpFinal[1])}</small></div>` : ""}`
    : "";
  const historial = JSON.parse(
    localStorage.getItem("historial_champions") || "[]",
  );
  document.getElementById("historialEscenarios").innerHTML = historial.length
    ? `<h3 class="stat-heading">Escenarios guardados</h3>${historial.map((item) => `<div class="history-item">${esc(item.nombre)}: ${esc(item.campeon || "Sin campeon")}</div>`).join("")}`
    : "";
}
function renderKnockout() {
  const standings = table();
  const team = (position) => standings[position - 1]?.team || "";
  const playoffPairs = [
    [9, 24],
    [10, 23],
    [11, 22],
    [12, 21],
    [13, 20],
    [14, 19],
    [15, 18],
    [16, 17],
  ];
  const crearLlave = (id, label, home, away) => ({
    home,
    away,
    html: tie(id, label, home, away),
  });
  const renderLlaves = (llaves) =>
    priorizarFavorito(llaves)
      .map((llave) => llave.html)
      .join("");
  const playoff = playoffPairs.map((pair, index) =>
    crearLlave(
      `po${index}`,
      `PLAYOFF ${index + 1} · IDA/VUELTA`,
      team(pair[0]),
      team(pair[1]),
    ),
  );
  const round16 = Array.from({ length: 8 }, (_, index) =>
    crearLlave(
      `r${index}`,
      `OCTAVOS ${index + 1} · IDA/VUELTA`,
      team(index + 1),
      winner(`po${7 - index}`),
    ),
  );
  const quarters = Array.from({ length: 4 }, (_, index) =>
    crearLlave(
      `q${index}`,
      `CUARTOS ${index + 1} · IDA/VUELTA`,
      winner(`r${index * 2}`),
      winner(`r${index * 2 + 1}`),
    ),
  );
  const semis = Array.from({ length: 2 }, (_, index) =>
    crearLlave(
      `s${index}`,
      `SEMIFINAL ${index + 1} · IDA/VUELTA`,
      winner(`q${index * 2}`),
      winner(`q${index * 2 + 1}`),
    ),
  );
  const stage = (id, title, llaves, side = "") =>
    `<section class="bracket-stage ${side}" ${id ? `id="${id}"` : ""}><h3>${title}</h3><div class="bracket-ties">${renderLlaves(llaves)}</div></section>`;
  document.getElementById("bracket").innerHTML =
    `<div class="bracket-scroll"><div class="bracket-board">${stage("ronda-playoff", "Playoff", playoff.slice(0, 4), "stage-playoff left")} ${stage("ronda-octavos", "Octavos", round16.slice(0, 4), "stage-octavos left")} ${stage("ronda-cuartos", "Cuartos", quarters.slice(0, 2), "stage-cuartos left")} ${stage("ronda-semifinales", "Semifinales", semis.slice(0, 1), "stage-semifinales left")} <section class="bracket-stage stage-final" id="ronda-final"><h3>Final</h3><div class="final-emblem">★<span>CHAMPIONS</span></div><div class="bracket-ties">${tie("f", "FINAL · PARTIDO UNICO", winner("s0"), winner("s1"))}</div></section> ${stage("", "Semifinales", semis.slice(1), "stage-semifinales right")} ${stage("", "Cuartos", quarters.slice(2), "stage-cuartos right")} ${stage("", "Octavos", round16.slice(4), "stage-octavos right")} ${stage("", "Playoff", playoff.slice(4), "stage-playoff right")}</div></div>${winner("f") ? `<div class="champion">CAMPEON: <b>${esc(winner("f"))}</b><button id="verCelebracion" class="champion-replay">Ver celebracion</button></div>` : ""}`;
}

function poisson(mean) {
  let goals = 0;
  let probability = Math.exp(-mean);
  let cumulative = probability;
  const roll = Math.random();
  while (roll > cumulative && goals < 6) {
    goals++;
    probability *= mean / goals;
    cumulative += probability;
  }
  return goals;
}

function strength(team) {
  return EQUIPOS[team]?.fuerza ?? 5;
}
function pickWinner(home, away) {
  const strengthDifference = strength(home) - strength(away);
  const homeChance = Math.max(
    0.22,
    Math.min(0.78, 0.5 + strengthDifference / 24),
  );
  return Math.random() < homeChance ? home : away;
}

function simulateTieScores(id, home, away, advancing) {
  const penalties = Math.random() < 0.2;
  if (penalties) {
    state.tieScores[id] = {
      h1: 1,
      a1: 1,
      h2: 1,
      a2: 1,
      ph: advancing === home ? 5 : 4,
      pa: advancing === away ? 5 : 4,
      penales: advancing === home ? "local" : "visita",
    };
    return;
  }
  state.tieScores[id] =
    advancing === home
      ? { h1: 2, a1: 0, h2: 1, a2: 1 }
      : { h1: 0, a1: 2, h2: 1, a2: 1 };
}

function generarEstadisticasIA() {
  const contribuciones = new Map();
  const registrar = (equipo, esAsistencia = false) => {
    const candidatos = jugadoresIA[equipo] || [];
    if (!candidatos.length) return;
    const jugador = candidatos[Math.floor(Math.random() * candidatos.length)];
    const clave = `${jugador}|${equipo}`;
    const dato = contribuciones.get(clave) || {
      jugador,
      equipo,
      goles: 0,
      asistencias: 0,
    };
    dato[esAsistencia ? "asistencias" : "goles"]++;
    contribuciones.set(clave, dato);
  };

  Object.entries(state.simulated).forEach(([id, marcador]) => {
    const partido = matches[Number(id)];
    for (let gol = 0; gol < marcador.home; gol++) {
      registrar(partido.home);
      if (Math.random() < 0.72) registrar(partido.home, true);
    }
    for (let gol = 0; gol < marcador.away; gol++) {
      registrar(partido.away);
      if (Math.random() < 0.72) registrar(partido.away, true);
    }
  });
  const lista = [...contribuciones.values()];
  const ordenar = (campo) =>
    lista
      .slice()
      .sort(
        (a, b) =>
          b[campo] - a[campo] ||
          b.goles - a.goles ||
          a.jugador.localeCompare(b.jugador),
      );
  const goleadores = ordenar("goles")
    .slice(0, 5)
    .map((dato) => [dato.jugador, dato.equipo, dato.goles]);
  const asistentes = ordenar("asistencias")
    .slice(0, 5)
    .map((dato) => [dato.jugador, dato.equipo, dato.asistencias]);
  const destacados = lista.sort(
    (a, b) =>
      b.goles * 4 + b.asistencias * 2 - (a.goles * 4 + a.asistencias * 2),
  );
  const mvp = destacados[0] || {
    jugador: "Por definir",
    equipo: "",
    goles: 0,
    asistencias: 0,
  };
  const campeon = state.winners.f;
  const mvpFinal = destacados.find((dato) => dato.equipo === campeon) || {
    jugador: jugadorDelEquipo(campeon),
    equipo: campeon,
  };
  state.playerStats = {
    scorers: goleadores,
    assisters: asistentes,
    mvp: [mvp.jugador, mvp.equipo, mvp.goles + mvp.asistencias],
    mvpFinal: [mvpFinal.jugador, mvpFinal.equipo],
  };
}

function mostrarRondaIA(id) {
  render();
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));
function bloquearControlesIA(bloqueado) {
  document
    .querySelectorAll(".mode-tab, #reiniciar, #simulateAI")
    .forEach((control) => (control.disabled = bloqueado));
}
function activateTab(id) {
  document
    .querySelectorAll(".tab,.tab-panel")
    .forEach((element) => element.classList.remove("active"));
  document.querySelector(`[data-tab="${id}"]`).classList.add("active");
  document.getElementById(id).classList.add("active");
}
async function simulateWithAI() {
  if (simulacionIAEnCurso) return;
  if (
    !confirm(
      "La IA reemplazara las simulaciones guardadas y completara todas las eliminatorias. Continuar?",
    )
  )
    return;
  simulacionIAEnCurso = true;
  bloquearControlesIA(true);
  try {
    state.simulated = {};
    state.winners = {};
    state.tieScores = {};
    state.lockedTies = {};
    state.playerStats = null;
    activateTab("matches");
    const matchdays = [
      ...new Set(
        matches
          .filter((match) => match.status !== "FINISHED")
          .map((match) => match.matchday),
      ),
    ];
    for (const matchday of matchdays) {
      activeSimulationMatchday = matchday;
      jornadaSeleccionada = String(matchday);
      jornadaPorModo.ia = jornadaSeleccionada;
      matches
        .filter(
          (match) => match.matchday === matchday && match.status !== "FINISHED",
        )
        .forEach((match) => {
          const strengthDifference =
            strength(match.home) - strength(match.away);
          const homeMean = Math.max(
            0.35,
            Math.min(3, 1.1 + strengthDifference * 0.12),
          );
          const awayMean = Math.max(
            0.35,
            Math.min(3, 1.1 - strengthDifference * 0.12),
          );
          state.simulated[match.id] = {
            home: poisson(homeMean),
            away: poisson(awayMean),
          };
        });
      save();
      render();
      await wait(2500);
    }
    activeSimulationMatchday = null;
    const projected = table();
    const team = (position) => projected[position - 1]?.team || "";
    const playoffPairs = [
      [9, 24],
      [10, 23],
      [11, 22],
      [12, 21],
      [13, 20],
      [14, 19],
      [15, 18],
      [16, 17],
    ];
    render();
    activateTab("standings");
    await wait(8000);
    activateTab("knockout");
    playoffPairs.forEach((pair, index) => {
      const id = `po${index}`;
      state.winners[id] = pickWinner(team(pair[0]), team(pair[1]));
      simulateTieScores(id, team(pair[0]), team(pair[1]), state.winners[id]);
      state.lockedTies[id] = true;
    });
    save();
    mostrarRondaIA("ronda-playoff");
    await wait(3000);
    Array.from({ length: 8 }, (_, index) => {
      const id = `r${index}`;
      state.winners[id] = pickWinner(
        team(index + 1),
        state.winners[`po${7 - index}`],
      );
      simulateTieScores(
        id,
        team(index + 1),
        state.winners[`po${7 - index}`],
        state.winners[id],
      );
      state.lockedTies[id] = true;
    });
    save();
    mostrarRondaIA("ronda-octavos");
    await wait(3000);
    Array.from({ length: 4 }, (_, index) => {
      const id = `q${index}`;
      state.winners[id] = pickWinner(
        state.winners[`r${index * 2}`],
        state.winners[`r${index * 2 + 1}`],
      );
      simulateTieScores(
        id,
        state.winners[`r${index * 2}`],
        state.winners[`r${index * 2 + 1}`],
        state.winners[id],
      );
      state.lockedTies[id] = true;
    });
    save();
    mostrarRondaIA("ronda-cuartos");
    await wait(3000);
    Array.from({ length: 2 }, (_, index) => {
      const id = `s${index}`;
      state.winners[id] = pickWinner(
        state.winners[`q${index * 2}`],
        state.winners[`q${index * 2 + 1}`],
      );
      simulateTieScores(
        id,
        state.winners[`q${index * 2}`],
        state.winners[`q${index * 2 + 1}`],
        state.winners[id],
      );
      state.lockedTies[id] = true;
    });
    save();
    mostrarRondaIA("ronda-semifinales");
    await wait(3000);
    state.winners.f = pickWinner(state.winners.s0, state.winners.s1);
    state.tieScores.f =
      state.winners.f === state.winners.s0
        ? { h1: 2, a1: 1 }
        : { h1: 1, a1: 2 };
    state.lockedTies.f = true;
    Object.keys(state.winners).forEach((id) => {
      state.lockedTies[id] = true;
    });
    generarEstadisticasIA();
    save();
    mostrarRondaIA("ronda-final");
    celebrarCampeon(state.winners.f);
  } finally {
    activeSimulationMatchday = null;
    simulacionIAEnCurso = false;
    bloquearControlesIA(false);
  }
}

function render() {
  renderMatches();
  renderTable();
  renderKnockout();
  renderPlayerStats();
  renderAIProgress();
}

function cerrarIntro() {
  const intro = document.getElementById("intro");
  if (intro.classList.contains("is-leaving")) return;
  const video = document.getElementById("introVideo");
  video.pause();
  video.currentTime = 0;
  intro.classList.add("is-leaving");
  window.setTimeout(() => {
    intro.hidden = true;
  }, 350);
}

document.addEventListener("click", (event) => {
  const id = event.target.dataset.save;
  if (id === undefined) return;
  const home = document.querySelector(`[data-score="${id}-home"]`).value;
  const away = document.querySelector(`[data-score="${id}-away"]`).value;
  if (home === "" || away === "") {
    alert("Ingresa ambos marcadores.");
    return;
  }
  const marcador = { home: Number(home), away: Number(away) };
  if (
    !Number.isInteger(marcador.home) ||
    !Number.isInteger(marcador.away) ||
    marcador.home < 0 ||
    marcador.away < 0 ||
    marcador.home > 20 ||
    marcador.away > 20
  ) {
    alert("Usa marcadores enteros entre 0 y 20.");
    return;
  }
  if (
    Object.keys(state.winners).length &&
    !confirm(
      "Cambiar la fase liga reiniciara las eliminatorias guardadas. Continuar?",
    )
  )
    return;
  if (Object.keys(state.winners).length) {
    state.winners = {};
    state.tieScores = {};
    state.lockedTies = {};
  }
  state.simulated[id] = marcador;
  save();
  render();
});
document.addEventListener("change", (event) => {
  if (event.target.dataset.penalty) {
    const [id, side] = event.target.dataset.penalty.split(":");
    state.tieScores[id] ||= {};
    state.tieScores[id].penales = side;
    render();
    save();
  }
  if (event.target.dataset.leg) {
    const [id, field] = event.target.dataset.leg.split(":");
    state.tieScores[id] ||= {};
    const valor =
      event.target.value === "" ? undefined : Number(event.target.value);
    if (
      valor !== undefined &&
      (!Number.isInteger(valor) || valor < 0 || valor > 20)
    ) {
      alert("Usa un marcador entero entre 0 y 20.");
      event.target.value = "";
      return;
    }
    state.tieScores[id][field] = valor;
    render();
    save();
  }
});
document
  .querySelectorAll(".tab")
  .forEach((button) =>
    button.addEventListener("click", () => activateTab(button.dataset.tab)),
  );
document
  .querySelectorAll(".mode-tab")
  .forEach((boton) =>
    boton.addEventListener("click", () => cambiarModo(boton.dataset.mode)),
  );
document.getElementById("jornadaAnterior").addEventListener("click", () => {
  jornadaSeleccionada = String(Math.max(1, Number(jornadaSeleccionada) - 1));
  jornadaPorModo[modoActivo] = jornadaSeleccionada;
  renderMatches();
});
document.getElementById("jornadaSiguiente").addEventListener("click", () => {
  jornadaSeleccionada = String(Math.min(8, Number(jornadaSeleccionada) + 1));
  jornadaPorModo[modoActivo] = jornadaSeleccionada;
  renderMatches();
});
document.getElementById("filtroEstado").addEventListener("change", (evento) => {
  filtroEstado = evento.target.value;
  renderMatches();
});
document.getElementById("buscarEquipo").addEventListener("input", (evento) => {
  textoBusqueda = evento.target.value.trim().toLowerCase();
  renderMatches();
});
const introVideo = document.getElementById("introVideo");
introVideo.addEventListener("ended", cerrarIntro);
introVideo.addEventListener("error", cerrarIntro);
function iniciarIntro(conSonido) {
  introVideo.muted = !conSonido;
  introVideo.volume = 0.8;
  document.getElementById("audioGate").hidden = true;
  introVideo.play().catch(cerrarIntro);
}
document
  .getElementById("entrarPaginaConSonido")
  .addEventListener("click", () => iniciarIntro(true));
document
  .getElementById("entrarPaginaSinSonido")
  .addEventListener("click", () => iniciarIntro(false));
document.getElementById("saltarIntro").addEventListener("click", cerrarIntro);
document.addEventListener("click", (evento) => {
  if (evento.target.id === "simulateAI") simulateWithAI();
  if (evento.target.dataset.lockTie) {
    const id = evento.target.dataset.lockTie;
    if (!state.winners[id]) {
      alert(
        "Completa el marcador y, si hay empate, indica quien avanza por penales.",
      );
      return;
    }
    state.lockedTies[id] = true;
    save();
    render();
    if (id === "f") celebrarCampeon(state.winners.f);
  }
  if (evento.target.id === "cerrarCampeon") cerrarCelebracion();
  if (evento.target.id === "verCelebracion") celebrarCampeon(state.winners.f);
  if (evento.target.id === "guardarEscenario") {
    const nombre = prompt(
      "Nombre del escenario:",
      `Escenario ${new Date().toLocaleDateString()}`,
    );
    if (nombre) {
      const historial = JSON.parse(
        localStorage.getItem("historial_champions") || "[]",
      );
      historial.unshift({ nombre, campeon: state.winners.f || "" });
      localStorage.setItem(
        "historial_champions",
        JSON.stringify(historial.slice(0, 8)),
      );
      renderPlayerStats();
    }
  }
  if (evento.target.id === "compartirEscenario") {
    compartirCuadro();
  }
  if (evento.target.id === "descargarCuadro") {
    descargarCuadro();
  }
  if (
    evento.target.id === "reiniciar" &&
    confirm("Borrar los datos de este modo?")
  ) {
    if (modoActivo === "propia") LogicaPredictPropia.reiniciar();
    if (modoActivo === "ia") LogicaPredictIA.reiniciar();
    cambiarModo(modoActivo);
  }
});
document.addEventListener("keydown", (evento) => {
  if (
    evento.key === "Escape" &&
    !document.getElementById("modalCampeon").hidden
  )
    cerrarCelebracion();
});
configurarClubFavorito();
cambiarModo("real");
document.getElementById("cargando").classList.add("done");

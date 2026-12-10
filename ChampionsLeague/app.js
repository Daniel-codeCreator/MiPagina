const KEY = "champions_quiniela_2026_27_uefa_v1";
const FAVORITE_TEAM_KEY = "champions_favorite_team";
const REAL_BRACKET_KEY = "champions_cuadro_real_2026_27_v1";
const LIVE_SCORE_URL =
  "https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard";
const LIVE_REFRESH_MS = 60_000;
const ESPN_STATS_URL =
  "https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/statistics?season=2026";
const ESPN_STANDINGS_URL =
  "https://site.api.espn.com/apis/v2/sports/soccer/uefa.champions/standings?season=2026";
const ESPN_STATS_CACHE_KEY = "champions_espn_stats_2026_27_v1";
const ESPN_STATS_REFRESH_MS = 15 * 60_000;
const BRACKET_FORMAT_VERSION = 3;
const PLAYOFF_DRAW_GROUPS = [
  { seeded: [9, 10], unseeded: [23, 24] },
  { seeded: [11, 12], unseeded: [21, 22] },
  { seeded: [13, 14], unseeded: [19, 20] },
  { seeded: [15, 16], unseeded: [17, 18] },
];
const ROUND_OF_16_DRAW_GROUPS = [
  { slots: [0, 4], seeded: [1, 2], playoffs: ["po6", "po7"] },
  { slots: [2, 6], seeded: [3, 4], playoffs: ["po4", "po5"] },
  { slots: [3, 7], seeded: [5, 6], playoffs: ["po2", "po3"] },
  { slots: [1, 5], seeded: [7, 8], playoffs: ["po0", "po1"] },
];
const ESPN_TEAM_ALIASES = {
  "AS Roma": "Roma",
  "Atletico Madrid": "Atleti",
  "Atlético Madrid": "Atleti",
  "Bayern Munich": "Bayern München",
  "Bodo/Glimt": "Bodø/Glimt",
  "Borussia Dortmund": "B. Dortmund",
  Fenerbahce: "Fenerbahçe",
  "FC Porto": "Porto",
  "Feyenoord Rotterdam": "Feyenoord",
  Internazionale: "Inter",
  "LASK Linz": "LASK",
  "Manchester City": "Man City",
  "Manchester United": "Man Utd",
  "Paris Saint-Germain": "Paris",
  "PSV Eindhoven": "PSV",
  "RB Leipzig": "Leipzig",
  "Sabah FK": "Sabah",
  "Shakhtar Donetsk": "Shakhtar",
  "Slavia Prague": "Slavia Praha",
  "Slovan Bratislava": "S. Bratislava",
  "VfB Stuttgart": "Stuttgart",
  "Viking FK": "Viking",
};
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
  bracketFormat: BRACKET_FORMAT_VERSION,
  draws: { playoff: null, round16: null },
  ...(savedState || {}),
};
if (state.bracketFormat !== BRACKET_FORMAT_VERSION) {
  state.winners = {};
  state.tieScores = {};
  state.lockedTies = {};
  state.draws = { playoff: null, round16: null };
  state.bracketFormat = BRACKET_FORMAT_VERSION;
}
let activeSimulationMatchday = null;
let simulacionIAEnCurso = false;
let modoActivo = "real";
let jornadaSeleccionada = "6";
const jornadaPorModo = { real: "6", propia: "6", ia: "6" };
let filtroEstado = "todos";
let textoBusqueda = "";
let favoriteTeam = localStorage.getItem(FAVORITE_TEAM_KEY) || "";
let sincronizacionEnCurso = false;
let ultimaSincronizacion = null;
let sincronizacionEstadisticasEnCurso = false;
const teamLogos = new Map(
  UEFA_CHAMPIONS_DATA.standings.map((team) => [
    team.name,
    `https://img.uefa.com/imgml/TP/teams/logos/70x70/${team.team}.png`,
  ]),
);
const playerStats = {
  scorers: [
    ["Kylian Mbappé", "Real Madrid", 8],
    ["Nicolo Tresoldi", "Club Brugge", 6],
    ["Luis Suárez", "Sporting CP", 6],
    ["Tasos Douvikas", "Como", 6],
    ["Erling Haaland", "Man City", 6],
  ],
  assisters: [
    ["Nico Paz", "Como", 5],
    ["Zlatko Tripic", "Viking", 4],
    ["Lamine Yamal", "Barcelona", 4],
    ["Arda Güler", "Real Madrid", 4],
    ["Brahim Díaz", "Real Madrid", 4],
  ],
};
const estadisticasESPNGuardadas = parseStored(ESPN_STATS_CACHE_KEY);
let espnPlayerStats = estadisticasESPNGuardadas?.playerStats?.scorers?.length
  ? estadisticasESPNGuardadas.playerStats
  : null;
let espnStandings = Array.isArray(estadisticasESPNGuardadas?.standings)
  ? estadisticasESPNGuardadas.standings
  : [];
let ultimaSincronizacionEstadisticas = estadisticasESPNGuardadas?.updatedAt
  ? new Date(estadisticasESPNGuardadas.updatedAt)
  : null;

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
    formatoCuadro: BRACKET_FORMAT_VERSION,
    sorteos: state.draws,
  };
  if (modoActivo === "propia") LogicaPredictPropia.reemplazar(prediccion);
  if (modoActivo === "ia") LogicaPredictIA.reemplazar(prediccion);
  if (modoActivo === "real")
    localStorage.setItem(REAL_BRACKET_KEY, JSON.stringify(prediccion));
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
  match.status === "FINISHED" || match.status === "LIVE"
    ? {
        home: match.homeScore,
        away: match.awayScore,
        official: true,
        live: match.status === "LIVE",
      }
    : state.simulated[match.id]
      ? { ...state.simulated[match.id], official: false }
      : null;

function fechaConsultaApi(fecha) {
  return fecha.toISOString().slice(0, 10).replaceAll("-", "");
}

function nombreEquipoInterno(nombre) {
  return ESPN_TEAM_ALIASES[nombre] || nombre;
}

function marcadorCompetidor(competidor) {
  const valor = competidor?.score?.value ?? competidor?.score;
  const marcador = Number(valor);
  return Number.isFinite(marcador) ? marcador : null;
}

function actualizarEstadoEnVivo(estado, detalle = "") {
  const contenedor = document.getElementById("liveStatus");
  if (!contenedor) return;
  contenedor.dataset.state = estado;
  const texto = contenedor.querySelector("span");
  if (estado === "loading") texto.textContent = "Actualizando marcadores...";
  if (estado === "error")
    texto.textContent = "No se pudo conectar. Se conservan los ultimos datos.";
  if (estado === "ready") {
    const hora = ultimaSincronizacion?.toLocaleTimeString("es", {
      hour: "2-digit",
      minute: "2-digit",
    });
    texto.textContent = detalle || `Marcadores actualizados a las ${hora}`;
  }
}

function actualizarEstadoEstadisticas(estado, detalle = "") {
  const contenedor = document.getElementById("statsLiveStatus");
  if (!contenedor) return;
  contenedor.dataset.state = estado;
  const texto = contenedor.querySelector("span");
  if (estado === "loading") texto.textContent = "Actualizando datos de ESPN...";
  if (estado === "error")
    texto.textContent =
      "ESPN no esta disponible. Se conservan las ultimas estadisticas.";
  if (estado === "ready") {
    const hora = ultimaSincronizacionEstadisticas?.toLocaleTimeString("es", {
      hour: "2-digit",
      minute: "2-digit",
    });
    texto.textContent = detalle || `Datos de ESPN actualizados a las ${hora}`;
  }
}

function valorEstadistica(estadisticas, nombre) {
  const valor = estadisticas?.find((item) => item.name === nombre)?.value;
  return Number.isFinite(Number(valor)) ? Number(valor) : 0;
}

function extraerLideresESPN(datos, categoria) {
  const lideres = datos.stats?.find((item) => item.name === categoria)?.leaders;
  if (!Array.isArray(lideres)) return [];
  return lideres.slice(0, 10).map((lider) => [
    lider.athlete?.displayName || "Jugador sin identificar",
    nombreEquipoInterno(lider.athlete?.team?.displayName || ""),
    Number(lider.value) || 0,
  ]);
}

function extraerTablaESPN(datos) {
  const entradas = datos.children?.[0]?.standings?.entries;
  if (!Array.isArray(entradas)) return [];
  return entradas
    .map((entrada) => ({
      team: nombreEquipoInterno(entrada.team?.displayName || ""),
      pts: valorEstadistica(entrada.stats, "points"),
      pj: valorEstadistica(entrada.stats, "gamesPlayed"),
      pg: valorEstadistica(entrada.stats, "wins"),
      pe: valorEstadistica(entrada.stats, "ties"),
      pp: valorEstadistica(entrada.stats, "losses"),
      gf: valorEstadistica(entrada.stats, "pointsFor"),
      gc: valorEstadistica(entrada.stats, "pointsAgainst"),
      df: valorEstadistica(entrada.stats, "pointDifferential"),
      rank: valorEstadistica(entrada.stats, "rank"),
    }))
    .filter((equipo) => equipo.team)
    .sort((a, b) => a.rank - b.rank);
}

async function sincronizarEstadisticasESPN(forzar = false) {
  if (sincronizacionEstadisticasEnCurso || document.hidden) return;
  const cacheVigente =
    ultimaSincronizacionEstadisticas &&
    Date.now() - ultimaSincronizacionEstadisticas.getTime() <
      ESPN_STATS_REFRESH_MS;
  if (!forzar && cacheVigente && espnPlayerStats && espnStandings.length) {
    actualizarEstadoEstadisticas("ready");
    return;
  }

  sincronizacionEstadisticasEnCurso = true;
  actualizarEstadoEstadisticas("loading");
  try {
    const [respuestaStats, respuestaTabla] = await Promise.all([
      fetch(ESPN_STATS_URL, { cache: "no-store" }),
      fetch(ESPN_STANDINGS_URL, { cache: "no-store" }),
    ]);
    if (!respuestaStats.ok || !respuestaTabla.ok)
      throw new Error(
        `ESPN HTTP ${respuestaStats.status}/${respuestaTabla.status}`,
      );
    const [datosStats, datosTabla] = await Promise.all([
      respuestaStats.json(),
      respuestaTabla.json(),
    ]);
    const scorers = extraerLideresESPN(datosStats, "goalsLeaders");
    const assisters = extraerLideresESPN(datosStats, "assistsLeaders");
    const standings = extraerTablaESPN(datosTabla);
    if (!scorers.length || !assisters.length || standings.length !== 36)
      throw new Error("ESPN devolvio estadisticas incompletas");

    espnPlayerStats = { scorers, assisters };
    espnStandings = standings;
    ultimaSincronizacionEstadisticas = new Date();
    localStorage.setItem(
      ESPN_STATS_CACHE_KEY,
      JSON.stringify({
        playerStats: espnPlayerStats,
        standings: espnStandings,
        updatedAt: ultimaSincronizacionEstadisticas.toISOString(),
      }),
    );
    actualizarEstadoEstadisticas("ready");
    render();
  } catch (error) {
    console.warn("No se pudieron actualizar las estadisticas de ESPN", error);
    actualizarEstadoEstadisticas("error");
  } finally {
    sincronizacionEstadisticasEnCurso = false;
  }
}

function aplicarEventosEnVivo(eventos) {
  let actualizados = 0;
  eventos.forEach((evento) => {
    const competencia = evento.competitions?.[0];
    if (!competencia) return;
    const local = competencia.competitors?.find(
      (equipo) => equipo.homeAway === "home",
    );
    const visita = competencia.competitors?.find(
      (equipo) => equipo.homeAway === "away",
    );
    const localNombre = nombreEquipoInterno(local?.team?.displayName || "");
    const visitaNombre = nombreEquipoInterno(visita?.team?.displayName || "");
    const fecha = String(evento.date || "").slice(0, 10);
    const partido = matches.find(
      (item) =>
        item.date === fecha &&
        item.home === localNombre &&
        item.away === visitaNombre,
    );
    if (!partido) return;

    const estado = competencia.status?.type?.state || evento.status?.type?.state;
    const localScore = marcadorCompetidor(local);
    const visitaScore = marcadorCompetidor(visita);
    if (estado === "in" || estado === "post") {
      if (localScore === null || visitaScore === null) return;
      partido.homeScore = localScore;
      partido.awayScore = visitaScore;
      partido.status = estado === "post" ? "FINISHED" : "LIVE";
      partido.liveDetail =
        competencia.status?.type?.shortDetail ||
        evento.status?.type?.shortDetail ||
        "EN VIVO";
      actualizados++;
    }
  });
  return actualizados;
}

async function consultarFecha(fecha) {
  const respuesta = await fetch(`${LIVE_SCORE_URL}?dates=${fecha}`, {
    cache: "no-store",
  });
  if (!respuesta.ok) throw new Error(`Marcadores HTTP ${respuesta.status}`);
  const datos = await respuesta.json();
  return datos.events || [];
}

async function sincronizarResultadosEnVivo(incluirAyer = false) {
  if (sincronizacionEnCurso || document.hidden) return;
  sincronizacionEnCurso = true;
  actualizarEstadoEnVivo("loading");
  try {
    const hoy = new Date();
    const fechas = [fechaConsultaApi(hoy)];
    if (incluirAyer) {
      const ayer = new Date(hoy);
      ayer.setUTCDate(ayer.getUTCDate() - 1);
      fechas.unshift(fechaConsultaApi(ayer));
    }
    const respuestas = await Promise.all(fechas.map(consultarFecha));
    const actualizados = aplicarEventosEnVivo(respuestas.flat());
    ultimaSincronizacion = new Date();
    actualizarEstadoEnVivo(
      "ready",
      actualizados
        ? `${actualizados} partidos sincronizados · ${ultimaSincronizacion.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}`
        : "Sin partidos en vivo ahora · revision automatica cada minuto",
    );
    render();
  } catch (error) {
    console.warn("No se pudieron actualizar los marcadores en vivo", error);
    actualizarEstadoEnVivo("error");
  } finally {
    sincronizacionEnCurso = false;
  }
}

function cambiarModo(modo) {
  if (simulacionIAEnCurso) return;
  modoActivo = modo;
  jornadaSeleccionada = jornadaPorModo[modo];
  const origen =
    modo === "propia"
      ? LogicaPredictPropia.cargar()
      : modo === "ia"
        ? LogicaPredictIA.cargar()
        : parseStored(REAL_BRACKET_KEY) || {
            resultados: {},
            ganadores: {},
            marcadoresLlaves: {},
          };
  const cuadroCompatible = origen.formatoCuadro === BRACKET_FORMAT_VERSION;
  state = {
    simulated: Object.fromEntries(
      Object.entries(origen.resultados || {}).map(([id, valor]) => [
        id,
        { home: valor.local, away: valor.visita },
      ]),
    ),
    winners: cuadroCompatible ? origen.ganadores || {} : {},
    tieScores: cuadroCompatible ? origen.marcadoresLlaves || {} : {},
    lockedTies: cuadroCompatible ? origen.bloqueadasLlaves || {} : {},
    playerStats: origen.estadisticasJugadores || null,
    bracketFormat: BRACKET_FORMAT_VERSION,
    draws: cuadroCompatible
      ? origen.sorteos || { playoff: null, round16: null }
      : { playoff: null, round16: null },
  };
  if (modo === "ia")
    Object.keys(state.winners).forEach((id) => {
      state.lockedTies[id] = true;
    });
  document
    .querySelectorAll(".mode-tab")
    .forEach((boton) => {
      const activo = boton.dataset.mode === modo;
      boton.classList.toggle("active", activo);
      boton.setAttribute("aria-selected", String(activo));
    });
  const notas = {
    real: "<strong>Resultados reales:</strong> muestra marcadores finales y en vivo. Los proximos partidos no se pueden editar.",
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
            ? `<div class="locked ${score.live ? "live-result" : ""}">${score.live ? `EN VIVO · ${esc(match.liveDetail)}` : score.official ? "Resultado final" : "Simulacion guardada"}: ${score.home} - ${score.away}</div>`
            : modoActivo === "real"
              ? `<div class="locked">Partido pendiente. Disponible en Prediccion propia o IA.</div>`
              : modoActivo === "ia"
                ? `<div class="locked">La IA generara este resultado al pulsar Simular con IA.</div>`
                : `<div class="result-entry"><span>Tu prediccion:</span><input type="number" min="0" max="20" data-score="${match.id}-home"><b>-</b><input type="number" min="0" max="20" data-score="${match.id}-away"><button class="save-result" data-save="${match.id}">Guardar</button></div>`;
          return `<article class="match ${score ? "done" : ""} ${score?.live ? "live" : ""} ${activeSimulationMatchday === matchday ? "ai-active" : ""}"><div class="meta"><span>${match.date}</span><span>${score?.live ? "EN VIVO" : score?.official ? "FINAL" : "POR JUGAR"}</span></div><div class="teams"><span>${crest(match.home)}${esc(match.home)}</span><strong>${score ? score.home : "-"}</strong><span>${esc(match.away)}${crest(match.away)} ${score ? score.away : ""}</span></div>${result}</article>`;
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
  if (modoActivo === "real" && espnStandings.length)
    return espnStandings.map((equipo) => ({ ...equipo }));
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
    if (!score || score.live) return;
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
function mezclarPareja(pareja) {
  return Math.random() < 0.5 ? [...pareja] : [pareja[1], pareja[0]];
}
function generarSorteoPlayoff() {
  return PLAYOFF_DRAW_GROUPS.flatMap((grupo) => {
    const rivales = mezclarPareja(grupo.unseeded);
    return grupo.seeded.map((seed, index) => ({
      id: `po${seed - 9}`,
      seed,
      opponent: rivales[index],
    }));
  });
}
function generarSorteoOctavos() {
  const slots = Array(8);
  ROUND_OF_16_DRAW_GROUPS.forEach((grupo) => {
    const cabezas = mezclarPareja(grupo.seeded);
    const ganadoresPlayoff = mezclarPareja(grupo.playoffs);
    grupo.slots.forEach((slot, index) => {
      slots[slot] = {
        seed: cabezas[index],
        playoff: ganadoresPlayoff[index],
      };
    });
  });
  return slots;
}
function sorteoPlayoffValido(sorteo) {
  if (!Array.isArray(sorteo) || sorteo.length !== 8) return false;
  const cabezas = new Set(sorteo.map((pair) => pair.seed));
  const rivales = new Set(sorteo.map((pair) => pair.opponent));
  return (
    cabezas.size === 8 &&
    rivales.size === 8 &&
    sorteo.every(
      (pair) =>
        pair.id === `po${pair.seed - 9}` &&
        PLAYOFF_DRAW_GROUPS.some(
          (grupo) =>
            grupo.seeded.includes(pair.seed) &&
            grupo.unseeded.includes(pair.opponent),
        ),
    )
  );
}
function sorteoOctavosValido(sorteo) {
  if (!Array.isArray(sorteo) || sorteo.length !== 8) return false;
  const cabezas = new Set(sorteo.map((path) => path.seed));
  const playoffs = new Set(sorteo.map((path) => path.playoff));
  return (
    cabezas.size === 8 &&
    playoffs.size === 8 &&
    sorteo.every((path, slot) =>
      ROUND_OF_16_DRAW_GROUPS.some(
        (grupo) =>
          grupo.slots.includes(slot) &&
          grupo.seeded.includes(path.seed) &&
          grupo.playoffs.includes(path.playoff),
      ),
    )
  );
}
function playoffsCompletos() {
  return Array.from({ length: 8 }, (_, index) => `po${index}`).every(
    (id) => !!winner(id) && !!state.lockedTies[id],
  );
}
function faseLigaCompleta() {
  return matches.every(
    (match) => match.status === "FINISHED" || !!state.simulated[match.id],
  );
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

function tie(id, label, home, away, options = {}) {
  const scores = state.tieScores[id] || {};
  const faseCompleta = faseLigaCompleta();
  const equiposDefinidos = !!home && !!away;
  const locked =
    !!state.lockedTies[id] || !faseCompleta || !equiposDefinidos;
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
  const notaVuelta = options.secondLegHome
    ? `<p class="tie-seed-note">Vuelta en casa: ${crest(options.secondLegHome)}${esc(options.secondLegHome)}</p>`
    : "";
  const fields = isFinal
    ? `<div class="leg-scores"><span>Final</span><input ${locked ? "disabled" : ""} data-leg="${id}:h1" value="${scores.h1 ?? ""}" type="number" min="0"><b>-</b><input ${locked ? "disabled" : ""} data-leg="${id}:a1" value="${scores.a1 ?? ""}" type="number" min="0"></div>${tied ? `<div class="penalty-score">Penales: <input ${locked ? "disabled" : ""} data-leg="${id}:ph" value="${scores.ph ?? ""}" type="number" min="0"> - <input ${locked ? "disabled" : ""} data-leg="${id}:pa" value="${scores.pa ?? ""}" type="number" min="0"><label><input ${locked ? "disabled" : ""} type="radio" name="${id}" data-penalty="${id}:local" ${scores.penales === "local" ? "checked" : ""}> Pasa ${esc(home)}</label><label><input ${locked ? "disabled" : ""} type="radio" name="${id}" data-penalty="${id}:visita" ${scores.penales === "visita" ? "checked" : ""}> Pasa ${esc(away)}</label></div>` : ""}`
    : `<div class="leg-scores"><span>Ida</span><input ${locked ? "disabled" : ""} data-leg="${id}:h1" value="${scores.h1 ?? ""}" type="number" min="0"><b>-</b><input ${locked ? "disabled" : ""} data-leg="${id}:a1" value="${scores.a1 ?? ""}" type="number" min="0"></div><div class="leg-scores"><span>Vuelta</span><input ${locked ? "disabled" : ""} data-leg="${id}:h2" value="${scores.h2 ?? ""}" type="number" min="0"><b>-</b><input ${locked ? "disabled" : ""} data-leg="${id}:a2" value="${scores.a2 ?? ""}" type="number" min="0"></div>${tied ? `<div class="penalty-score">Penales: <input ${locked ? "disabled" : ""} data-leg="${id}:ph" value="${scores.ph ?? ""}" type="number" min="0"> - <input ${locked ? "disabled" : ""} data-leg="${id}:pa" value="${scores.pa ?? ""}" type="number" min="0"><label><input ${locked ? "disabled" : ""} type="radio" name="${id}" data-penalty="${id}:local" ${scores.penales === "local" ? "checked" : ""}> Pasa ${esc(home)}</label><label><input ${locked ? "disabled" : ""} type="radio" name="${id}" data-penalty="${id}:visita" ${scores.penales === "visita" ? "checked" : ""}> Pasa ${esc(away)}</label></div>` : ""}`;
  const estadoLlave = !faseCompleta
    ? "Completa la fase liga para habilitar eliminatorias."
    : !equiposDefinidos
      ? "Esperando a los ganadores de la ronda anterior."
      : automaticWinner
        ? `Avanza: ${esc(automaticWinner)}`
        : "El ganador se calcula con el marcador global.";
  const textoBoton = !equiposDefinidos
    ? "Rivales por definir"
    : locked
      ? faseCompleta
        ? "Resultado bloqueado"
        : "Eliminatoria bloqueada"
      : "Guardar y bloquear resultado";
  return `<article class="tie ${tieneFavorito({ home, away }) ? "favorite-tie" : ""}"><label>${label}</label><div class="tie-teams">${crest(home)}${esc(home || "Por definir")} <span>vs</span> ${crest(away)}${esc(away || "Por definir")}</div>${notaVuelta}${fields}<div class="locked">${estadoLlave}</div><button class="lock-tie" data-lock-tie="${id}" ${locked ? "disabled" : ""}>${textoBoton}</button></article>`;
}

function renderPlayerStats() {
  const stats =
    modoActivo === "ia" && state.playerStats
      ? state.playerStats
      : espnPlayerStats || playerStats;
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
let sorteoEnCurso = false;
let focoAnteriorSorteo = null;
function cerrarSorteo() {
  if (sorteoEnCurso) return;
  document.getElementById("drawModal").hidden = true;
  focoAnteriorSorteo?.focus();
}
function nombresParaSorteo(tipo, team) {
  if (tipo === "playoff")
    return PLAYOFF_DRAW_GROUPS.flatMap((grupo) => [
      ...grupo.seeded.map(team),
      ...grupo.unseeded.map(team),
    ]);
  return [
    ...Array.from({ length: 8 }, (_, index) => team(index + 1)),
    ...Array.from({ length: 8 }, (_, index) => winner(`po${index}`)),
  ];
}
function resultadosSorteo(tipo, team, sorteo) {
  if (tipo === "playoff")
    return sorteo.map(
      (pair) =>
        `${crest(team(pair.seed))}<b>${esc(team(pair.seed))}</b><span>vs</span>${crest(team(pair.opponent))}<b>${esc(team(pair.opponent))}</b>`,
    );
  return sorteo.map(
    (path) =>
      `${crest(team(path.seed))}<b>${esc(team(path.seed))}</b><span>vs</span>${crest(winner(path.playoff))}<b>${esc(winner(path.playoff))}</b>`,
  );
}
async function ejecutarSorteo(tipo, automatico = false) {
  if (sorteoEnCurso) return false;
  if (tipo === "playoff" && (!faseLigaCompleta() || state.draws.playoff))
    return false;
  if (
    tipo === "round16" &&
    (!state.draws.playoff || !playoffsCompletos() || state.draws.round16)
  )
    return false;

  const standings = table();
  const team = (position) => standings[position - 1]?.team || "";
  const modal = document.getElementById("drawModal");
  const titulo = document.getElementById("drawTitle");
  const fase = document.getElementById("drawPhase");
  const bola = document.getElementById("drawBall");
  const resultados = document.getElementById("drawResults");
  const cerrar = document.getElementById("closeDraw");
  const candidatos = nombresParaSorteo(tipo, team).filter(Boolean);
  const sorteo =
    tipo === "playoff" ? generarSorteoPlayoff() : generarSorteoOctavos();
  const sorteoValido =
    tipo === "playoff"
      ? sorteoPlayoffValido(sorteo)
      : sorteoOctavosValido(sorteo);
  if (!sorteoValido) {
    console.error("El sorteo generado no cumple las restricciones UEFA.");
    return false;
  }
  const cruces = resultadosSorteo(tipo, team, sorteo);
  const movimientoReducido = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  sorteoEnCurso = true;
  focoAnteriorSorteo = document.activeElement;
  modal.hidden = false;
  modal.querySelector(".draw-card").focus();
  modal.dataset.phase = tipo;
  cerrar.disabled = true;
  resultados.innerHTML = "";
  titulo.textContent =
    tipo === "playoff" ? "Sorteo de playoff" : "Sorteo de octavos";
  fase.textContent =
    tipo === "playoff"
      ? "Cabezas 9–16 contra no cabezas 17–24"
      : "Cabezas 1–8 contra ganadores del playoff";
  for (const [index, cruce] of cruces.entries()) {
    bola.classList.add("is-drawing");
    const intervalo = window.setInterval(() => {
      bola.innerHTML = `<i></i><span>${esc(candidatos[Math.floor(Math.random() * candidatos.length)])}</span>`;
    }, 75);
    await wait(movimientoReducido ? 40 : 360);
    window.clearInterval(intervalo);
    bola.classList.remove("is-drawing");
    bola.innerHTML = `<i></i><span>Cruce ${index + 1} de ${cruces.length} confirmado</span>`;
    resultados.insertAdjacentHTML(
      "beforeend",
      `<div class="draw-result" style="--draw-order:0">${cruce}</div>`,
    );
    await wait(movimientoReducido ? 20 : 140);
  }
  if (tipo === "playoff") state.draws.playoff = sorteo;
  else state.draws.round16 = sorteo;
  state.bracketFormat = BRACKET_FORMAT_VERSION;
  save();
  render();

  bola.innerHTML = '<i></i><span>Sorteo completado</span>';
  sorteoEnCurso = false;
  cerrar.disabled = false;
  cerrar.focus();
  if (automatico) {
    await wait(2600);
    cerrarSorteo();
  }
  return true;
}

function renderKnockout() {
  const standings = table();
  const team = (position) => standings[position - 1]?.team || "";
  const crearLlave = (id, label, home, away, options = {}) => ({
    home,
    away,
    html: tie(id, label, home, away, options),
  });
  const renderLlaves = (llaves) => llaves.map((llave) => llave.html).join("");
  const playoffBase = state.draws.playoff ||
    Array.from({ length: 8 }, (_, index) => ({
      id: `po${index}`,
      seed: null,
      opponent: null,
    }));
  const playoffPorId = new Map(
    playoffBase.map((pair) => [
      pair.id,
      crearLlave(
        pair.id,
        pair.seed
          ? `PLAYOFF · ${pair.seed}° VS ${pair.opponent}°`
          : "PLAYOFF · SORTEO PENDIENTE",
        pair.seed ? team(pair.seed) : "",
        pair.opponent ? team(pair.opponent) : "",
        { secondLegHome: pair.seed ? team(pair.seed) : "" },
      ),
    ]),
  );
  const caminosOctavos = state.draws.round16 ||
    Array.from({ length: 8 }, () => ({ seed: null, playoff: null }));
  const playoff = state.draws.round16
    ? caminosOctavos.map((path) => playoffPorId.get(path.playoff))
    : [...playoffPorId.values()];
  const round16 = caminosOctavos.map((path, index) =>
    crearLlave(
      `r${index}`,
      path.seed
        ? `OCTAVOS · CABEZA ${path.seed}°`
        : "OCTAVOS · SORTEO PENDIENTE",
      path.seed ? team(path.seed) : "",
      path.playoff ? winner(path.playoff) : "",
      { secondLegHome: path.seed ? team(path.seed) : "" },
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
    `<section class="bracket-stage ${side}" ${id ? `id="${id}"` : ""}><h3>${title}<small>${llaves.length} cruces</small></h3><div class="bracket-ties">${renderLlaves(llaves)}</div></section>`;
  const faseCompleta = faseLigaCompleta();
  const playoffListo = !!state.draws.playoff;
  const octavosDisponibles = playoffListo && playoffsCompletos();
  const octavosListos = !!state.draws.round16;
  const controlesSorteo = `<div class="draw-controls"><article class="draw-control ${playoffListo ? "done" : ""}"><span>01</span><div><b>Sorteo de playoff</b><small>${playoffListo ? "Sorteo realizado y guardado" : faseCompleta ? "Bombos 9–16 y 17–24 preparados" : "Disponible al completar la fase liga"}</small></div><button type="button" data-draw="playoff" ${!faseCompleta || playoffListo ? "disabled" : ""}>${playoffListo ? "Sorteado" : "Iniciar sorteo"}</button></article><article class="draw-control ${octavosListos ? "done" : ""}"><span>02</span><div><b>Sorteo de octavos</b><small>${octavosListos ? "Camino a la final definido" : octavosDisponibles ? "Cabezas 1–8 y ganadores preparados" : "Disponible al terminar el playoff"}</small></div><button type="button" data-draw="round16" ${!octavosDisponibles || octavosListos ? "disabled" : ""}>${octavosListos ? "Sorteado" : "Iniciar sorteo"}</button></article></div>`;
  document.getElementById("bracket").innerHTML =
    `${controlesSorteo}<div class="uefa-bracket-rules"><strong>Camino UEFA</strong><span>1–8: directo a octavos</span><span>9–16: cabezas de serie del playoff</span><span>17–24: no cabezas de serie</span><span>25–36: eliminados</span><span>Playoff y octavos: el cabeza de serie cierra en casa</span><span>Los sorteos respetan las parejas de posiciones y las mitades opuestas</span></div><div class="bracket-scroll"><div class="bracket-board">${stage("ronda-playoff", "Playoff", playoff, "stage-playoff")} ${stage("ronda-octavos", "Octavos", round16, "stage-octavos")} ${stage("ronda-cuartos", "Cuartos", quarters, "stage-cuartos")} ${stage("ronda-semifinales", "Semifinales", semis, "stage-semifinales")} <section class="bracket-stage stage-final" id="ronda-final"><h3>Final<small>partido único</small></h3><div class="final-content"><div class="final-emblem">★<span>CHAMPIONS</span></div><div class="bracket-ties">${tie("f", "FINAL · PARTIDO UNICO", winner("s0"), winner("s1"))}</div></div></section></div></div>${winner("f") ? `<div class="champion">CAMPEON: <b>${esc(winner("f"))}</b><button id="verCelebracion" class="champion-replay">Ver celebracion</button></div>` : ""}`;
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
  document.querySelectorAll(".tab").forEach((element) => {
    const activo = element.dataset.tab === id;
    element.classList.toggle("active", activo);
    element.setAttribute("aria-selected", String(activo));
  });
  document
    .querySelectorAll(".tab-panel")
    .forEach((element) => element.classList.remove("active"));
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
    state.draws = { playoff: null, round16: null };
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
    render();
    activateTab("standings");
    await wait(8000);
    activateTab("knockout");
    await ejecutarSorteo("playoff", true);
    state.draws.playoff.forEach((pair) => {
      const id = pair.id;
      state.winners[id] = pickWinner(team(pair.seed), team(pair.opponent));
      simulateTieScores(
        id,
        team(pair.seed),
        team(pair.opponent),
        state.winners[id],
      );
      state.lockedTies[id] = true;
    });
    save();
    mostrarRondaIA("ronda-playoff");
    await wait(3000);
    await ejecutarSorteo("round16", true);
    state.draws.round16.forEach((path, index) => {
      const id = `r${index}`;
      state.winners[id] = pickWinner(
        team(path.seed),
        state.winners[path.playoff],
      );
      simulateTieScores(
        id,
        team(path.seed),
        state.winners[path.playoff],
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
  const cuadroIniciado =
    Object.keys(state.winners).length ||
    state.draws.playoff ||
    state.draws.round16;
  if (
    cuadroIniciado &&
    !confirm(
      "Cambiar la fase liga reiniciara las eliminatorias guardadas. Continuar?",
    )
  )
    return;
  if (cuadroIniciado) {
    state.winners = {};
    state.tieScores = {};
    state.lockedTies = {};
    state.draws = { playoff: null, round16: null };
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
document.getElementById("refreshLive").addEventListener("click", () =>
  sincronizarResultadosEnVivo(true),
);
document.getElementById("refreshStats").addEventListener("click", () =>
  sincronizarEstadisticasESPN(true),
);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    sincronizarResultadosEnVivo(true);
    sincronizarEstadisticasESPN();
  }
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
  if (evento.target.dataset.draw) ejecutarSorteo(evento.target.dataset.draw);
  if (evento.target.id === "closeDraw") cerrarSorteo();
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
    if (modoActivo === "real") localStorage.removeItem(REAL_BRACKET_KEY);
    cambiarModo(modoActivo);
  }
});
document.addEventListener("keydown", (evento) => {
  if (
    evento.key === "Escape" &&
    !document.getElementById("drawModal").hidden
  )
    cerrarSorteo();
  if (
    evento.key === "Escape" &&
    !document.getElementById("modalCampeon").hidden
  )
    cerrarCelebracion();
});
configurarClubFavorito();
cambiarModo("real");
document.getElementById("cargando").classList.add("done");
sincronizarResultadosEnVivo(true);
sincronizarEstadisticasESPN();
window.setInterval(sincronizarResultadosEnVivo, LIVE_REFRESH_MS);
window.setInterval(sincronizarEstadisticasESPN, ESPN_STATS_REFRESH_MS);

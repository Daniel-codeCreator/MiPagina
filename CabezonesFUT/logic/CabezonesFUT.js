import { avanzarPartida, CANCHA, copiarPartida, crearPartida, entradaVacia } from "./motor.js?v=12";
import { crearControladorPC } from "./modo-pc.js?v=12";
import {
  codigoSalaAleatorio,
  crearSincronizadorOnline,
  limpiarNombre,
  obtenerServicioOnline,
} from "./modo-online.js?v=12";
import {
  CLUBES_ELIMINATORIA,
  LogicEliminatoria,
  obtenerClub,
} from "./logicEliminatoria.js?v=1";

const DURACION_PARTIDO_SEGUNDOS = Math.max(
  10,
  Number(window.CABEZONESFUT_DURACION_PARTIDO_SEGUNDOS) || 180,
);
const PASO_MS = 1000 / 60;
const RADIO_VISUAL_BALON = 16;

const porId = (id) => document.getElementById(id);
const setupScreen = porId("setupScreen");
const gameScreen = porId("gameScreen");
const pcSetup = porId("pcSetup");
const onlineSetup = porId("onlineSetup");
const onlineLobby = porId("onlineLobby");
const modeSelector = porId("modeSelector");
const tournamentSetup = porId("tournamentSetup");
const onlineMessage = porId("onlineMessage");
const onlineName = porId("onlineName");
const roomCodeInput = porId("roomCodeInput");
const startOnlineButton = porId("startOnline");
const canvas = porId("gameCanvas");
const context = canvas.getContext("2d");

let modo = "pc";
let competicion = "amistoso";
let dificultadPC = "pro";
let clubSeleccionadoId = "barcelona";
let eliminatoria = null;
let resultadoEliminatoria = null;
let clubLocal = obtenerClub("barcelona");
let clubVisitante = obtenerClub("bayern");
let partida = crearPartida(DURACION_PARTIDO_SEGUNDOS);
let controladorPC = crearControladorPC("pro");
let juegoActivo = false;
let resultadoMostrado = false;
let servicio = null;
let sala = null;
let codigoSala = "";
let desuscribirSala = null;
let sincronizador = null;
let secuenciaRemota = -1;
let finalOnlinePublicado = false;
let ultimoTiempo = performance.now();
let acumulador = 0;
let ultimoTotalGoles = 0;
let particulasConfeti = [];

const entradaLocal = entradaVacia();
document.querySelector(".time-badge b").textContent = formatearTiempo(DURACION_PARTIDO_SEGUNDOS * 1000);

function mostrarMensaje(texto, error = false) {
  onlineMessage.textContent = texto;
  onlineMessage.classList.toggle("error", error);
}

function seleccionarModo(nuevoModo) {
  modo = nuevoModo;
  document.querySelectorAll("[data-mode]").forEach((boton) => {
    const seleccionado = boton.dataset.mode === modo;
    boton.classList.toggle("selected", seleccionado);
    boton.setAttribute("aria-checked", String(seleccionado));
  });
  pcSetup.hidden = modo !== "pc";
  onlineSetup.hidden = modo !== "online";
  onlineLobby.hidden = true;
}

function renderizarClubes() {
  const contenedor = porId("clubGrid");
  contenedor.replaceChildren(...CLUBES_ELIMINATORIA.map((club) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = `club-option${club.id === clubSeleccionadoId ? " selected" : ""}`;
    boton.setAttribute("role", "radio");
    boton.setAttribute("aria-checked", String(club.id === clubSeleccionadoId));
    boton.style.setProperty("--club-primary", club.colores[0]);
    boton.style.setProperty("--club-secondary", club.colores[1]);
    boton.style.setProperty("--club-accent", club.colores[2]);
    boton.innerHTML = `<small>${club.corto}</small><b>${club.nombre}</b>`;
    boton.addEventListener("click", () => {
      clubSeleccionadoId = club.id;
      renderizarClubes();
      actualizarCruceInicial();
    });
    return boton;
  }));
}

function actualizarCruceInicial() {
  const previa = new LogicEliminatoria(clubSeleccionadoId);
  porId("tournamentPairing").textContent = `${previa.clubJugador.nombre} vs ${previa.rival.nombre}`;
}

function seleccionarCompeticion(nuevaCompeticion) {
  competicion = nuevaCompeticion;
  document.querySelectorAll("[data-competition]").forEach((boton) => {
    const seleccionado = boton.dataset.competition === competicion;
    boton.classList.toggle("selected", seleccionado);
    boton.setAttribute("aria-checked", String(seleccionado));
  });
  const esEliminatoria = competicion === "eliminatoria";
  if (esEliminatoria) modo = "pc";
  modeSelector.hidden = esEliminatoria;
  tournamentSetup.hidden = !esEliminatoria;
  pcSetup.hidden = false;
  porId("startPc").hidden = esEliminatoria;
  onlineSetup.hidden = true;
  onlineLobby.hidden = true;
  if (!esEliminatoria) seleccionarModo(modo);
}

function formatearTiempo(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutos = Math.floor(total / 60);
  return `${String(minutos).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function limpiarEntrada() {
  Object.assign(entradaLocal, entradaVacia());
}

function abrirPartido(nombreLocal, nombreVisitante, etiquetaRonda = "AMISTOSO") {
  setupScreen.hidden = true;
  gameScreen.hidden = false;
  porId("homeName").textContent = nombreLocal;
  porId("awayName").textContent = nombreVisitante;
  porId("roundLabel").textContent = etiquetaRonda.toUpperCase();
  document.querySelector(".team.home").style.borderColor = clubLocal.colores[0];
  document.querySelector(".team.away").style.borderColor = clubVisitante.colores[0];
  porId("resultOverlay").hidden = true;
  resultadoMostrado = false;
  juegoActivo = true;
  acumulador = 0;
  ultimoTotalGoles = partida.marcador.home + partida.marcador.away;
  particulasConfeti = [];
  ultimoTiempo = performance.now();
  limpiarEntrada();
  gameScreen.scrollIntoView({ behavior: "smooth", block: "start" });
}

function iniciarContraPC() {
  modo = "pc";
  competicion = "amistoso";
  clubLocal = obtenerClub("barcelona");
  clubVisitante = obtenerClub("bayern");
  controladorPC = crearControladorPC(dificultadPC);
  partida = crearPartida(DURACION_PARTIDO_SEGUNDOS);
  abrirPartido(clubLocal.nombre, clubVisitante.nombre, "Amistoso");
}

function iniciarRondaEliminatoria() {
  if (!eliminatoria) return;
  modo = "pc";
  clubLocal = eliminatoria.clubJugador;
  clubVisitante = eliminatoria.rival;
  controladorPC = crearControladorPC(dificultadPC);
  partida = crearPartida(DURACION_PARTIDO_SEGUNDOS, { eliminatoria: true });
  resultadoEliminatoria = null;
  abrirPartido(clubLocal.nombre, clubVisitante.nombre, eliminatoria.ronda);
}

function iniciarEliminatoria() {
  eliminatoria = new LogicEliminatoria(clubSeleccionadoId);
  iniciarRondaEliminatoria();
}

async function cargarServicio() {
  if (!servicio) servicio = await obtenerServicioOnline();
  return servicio;
}

function jugadoresSala() {
  return Object.entries(sala?.players || {}).sort(([, a], [, b]) => a.unidoEn - b.unidoEn);
}

function renderizarLobby() {
  if (!sala || sala.status !== "lobby") return;
  porId("roomCode").textContent = codigoSala;
  const jugadores = jugadoresSala();
  const lista = porId("onlinePlayers");
  lista.replaceChildren(...jugadores.map(([uid, jugador]) => {
    const fila = document.createElement("div");
    fila.className = "online-player";
    const nombre = document.createElement("span");
    nombre.textContent = jugador.nombre;
    const asiento = document.createElement("small");
    asiento.textContent = uid === sala.hostId ? "LOCAL" : "VISITANTE";
    fila.append(nombre, asiento);
    return fila;
  }));
  porId("lobbyStatus").textContent = jugadores.length < 2 ? "Esperando rival..." : "Los dos jugadores están listos.";
  startOnlineButton.hidden = servicio?.uid !== sala.hostId || jugadores.length !== 2;
}

function entrarPartidoOnline() {
  if (!sala || !servicio || sala.status !== "playing") return;
  const jugadores = jugadoresSala();
  const local = sala.players[servicio.uid];
  if (!local) return;
  const anfitrion = sala.players[sala.hostId];
  const visitante = jugadores.find(([uid]) => uid !== sala.hostId)?.[1];

  if (!juegoActivo) {
    clubLocal = obtenerClub("barcelona");
    clubVisitante = obtenerClub("bayern");
    partida = sala.state?.partida ? copiarPartida(sala.state.partida) : crearPartida(sala.durationSeconds || DURACION_PARTIDO_SEGUNDOS);
    sincronizador = crearSincronizadorOnline(servicio, codigoSala, servicio.uid);
    secuenciaRemota = sala.state?.secuencia ?? -1;
    abrirPartido(anfitrion?.nombre || "LOCAL", visitante?.nombre || "VISITANTE", "Online 1v1");
  }

  if (servicio.uid !== sala.hostId && sala.state?.partida && (sala.state.secuencia ?? 0) > secuenciaRemota) {
    secuenciaRemota = sala.state.secuencia;
    partida = copiarPartida(sala.state.partida);
  }
}

function sincronizarSala(nuevaSala) {
  sala = nuevaSala;
  if (!sala || sala.game !== "cabezonesfut") {
    mostrarMensaje("La sala ya no está disponible.", true);
    volverInicio();
    return;
  }
  if (sala.status === "lobby") renderizarLobby();
  if (sala.status === "playing") entrarPartidoOnline();
  if (sala.status === "finished" && juegoActivo) {
    if (sala.state?.partida) partida = copiarPartida(sala.state.partida);
    partida.estado = "finished";
    mostrarResultado(Boolean(sala.abandonoId));
  }
}

function conectarSala() {
  desuscribirSala?.();
  desuscribirSala = servicio.escuchar(
    codigoSala,
    sincronizarSala,
    () => mostrarMensaje("Se perdió la conexión con la sala.", true),
  );
}

async function crearSala() {
  try {
    mostrarMensaje("Creando sala...");
    await cargarServicio();
    const nombre = limpiarNombre(onlineName.value);
    for (let intento = 0; intento < 5; intento += 1) {
      const codigo = codigoSalaAleatorio();
      const ahora = servicio.ahora();
      const nuevaSala = {
        game: "cabezonesfut",
        code: codigo,
        hostId: servicio.uid,
        status: "lobby",
        durationSeconds: DURACION_PARTIDO_SEGUNDOS,
        players: {
          [servicio.uid]: { nombre, asiento: "home", unidoEn: ahora },
        },
        creadaEn: ahora,
      };
      if (await servicio.crear(codigo, nuevaSala)) {
        codigoSala = codigo;
        sala = nuevaSala;
        onlineSetup.hidden = true;
        onlineLobby.hidden = false;
        conectarSala();
        renderizarLobby();
        return;
      }
    }
    throw new Error("No se pudo reservar un código de sala.");
  } catch (error) {
    mostrarMensaje(error instanceof Error ? error.message : "No se pudo crear la sala.", true);
  }
}

async function unirseSala() {
  const codigo = roomCodeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  if (codigo.length !== 6) return mostrarMensaje("Escribe un código válido de seis caracteres.", true);
  try {
    mostrarMensaje("Entrando a la sala...");
    await cargarServicio();
    const nombre = limpiarNombre(onlineName.value);
    const actualizada = await servicio.mutar(codigo, (actual) => {
      if (!actual || actual.game !== "cabezonesfut" || actual.status !== "lobby") return undefined;
      if (Object.keys(actual.players || {}).length >= 2 && !actual.players[servicio.uid]) return undefined;
      actual.players[servicio.uid] = actual.players[servicio.uid] || {
        nombre,
        asiento: "away",
        unidoEn: servicio.ahora(),
      };
      return actual;
    });
    if (!actualizada?.players?.[servicio.uid]) throw new Error("La sala no existe, ya comenzó o está completa.");
    codigoSala = codigo;
    sala = actualizada;
    onlineSetup.hidden = true;
    onlineLobby.hidden = false;
    conectarSala();
    renderizarLobby();
  } catch (error) {
    mostrarMensaje(error instanceof Error ? error.message : "No se pudo entrar a la sala.", true);
  }
}

async function iniciarOnline() {
  if (!servicio || !codigoSala) return;
  await servicio.mutar(codigoSala, (actual) => {
    if (!actual || actual.game !== "cabezonesfut" || actual.hostId !== servicio.uid) return undefined;
    if (actual.status !== "lobby" || Object.keys(actual.players || {}).length !== 2) return undefined;
    actual.status = "playing";
    actual.startedAt = servicio.ahora();
    actual.state = {
      partida: crearPartida(actual.durationSeconds || DURACION_PARTIDO_SEGUNDOS),
      secuencia: 0,
      enviadoEn: servicio.ahora(),
    };
    return actual;
  });
}

async function salirSala() {
  if (servicio && codigoSala) {
    const uid = servicio.uid;
    try {
      await servicio.mutar(codigoSala, (actual) => {
        if (!actual?.players?.[uid]) return actual;
        if (actual.status === "lobby") {
          if (actual.hostId === uid) return null;
          delete actual.players[uid];
        } else if (actual.status === "playing") {
          actual.status = "finished";
          actual.abandonoId = uid;
        }
        return actual;
      });
    } catch {
      // La interfaz local debe poder salir aunque la red falle.
    }
  }
  volverInicio();
}

function volverInicio() {
  juegoActivo = false;
  limpiarEntrada();
  desuscribirSala?.();
  desuscribirSala = null;
  sala = null;
  codigoSala = "";
  sincronizador = null;
  finalOnlinePublicado = false;
  gameScreen.hidden = true;
  setupScreen.hidden = false;
  onlineLobby.hidden = true;
  seleccionarCompeticion(competicion);
}

function publicarFinalOnline() {
  if (finalOnlinePublicado || !servicio || !sala || servicio.uid !== sala.hostId) return;
  finalOnlinePublicado = true;
  sincronizador?.enviarEstado(partida, Number.POSITIVE_INFINITY);
  void servicio.mutar(codigoSala, (actual) => {
    if (!actual || actual.status !== "playing") return actual;
    actual.status = "finished";
    actual.finishedAt = servicio.ahora();
    return actual;
  });
}

function mostrarResultado(abandono = false) {
  if (resultadoMostrado) return;
  resultadoMostrado = true;
  juegoActivo = false;
  const localEsVisitante = modo === "online" && servicio && sala?.hostId !== servicio.uid;
  const golesLocal = localEsVisitante ? partida.marcador.away : partida.marcador.home;
  const golesRival = localEsVisitante ? partida.marcador.home : partida.marcador.away;
  const etiquetaResultado = porId("resultOverlay").querySelector("span");
  if (competicion === "eliminatoria" && eliminatoria && !abandono) {
    const rondaTerminada = eliminatoria.ronda;
    resultadoEliminatoria = eliminatoria.registrarResultado(partida.marcador.home, partida.marcador.away);
    etiquetaResultado.textContent = rondaTerminada.toUpperCase();
    if (resultadoEliminatoria === "avanza") {
      porId("resultTitle").textContent = "¡Clasificaste!";
      porId("playAgain").textContent = `Jugar ${eliminatoria.ronda}`;
    } else if (resultadoEliminatoria === "campeon") {
      porId("resultTitle").textContent = "¡Campeón!";
      porId("playAgain").textContent = "Volver al inicio";
      lanzarConfeti("home");
      lanzarConfeti("home");
    } else {
      porId("resultTitle").textContent = "Eliminado";
      porId("playAgain").textContent = "Volver al inicio";
    }
  } else {
    etiquetaResultado.textContent = "FINAL DEL PARTIDO";
    porId("resultTitle").textContent = abandono ? "Partido abandonado" : golesLocal === golesRival ? "Empate" : golesLocal > golesRival ? "¡Ganaste!" : "Ganó el rival";
    porId("playAgain").textContent = modo === "pc" ? "Jugar otra vez" : "Volver al inicio";
  }
  porId("resultScore").textContent = `${partida.marcador.home} - ${partida.marcador.away}`;
  porId("resultOverlay").hidden = false;
}

function actualizarMarcador() {
  const totalGoles = partida.marcador.home + partida.marcador.away;
  if (totalGoles > ultimoTotalGoles && partida.pausaGolMs > 0) {
    for (let gol = ultimoTotalGoles; gol < totalGoles; gol += 1) lanzarConfeti(partida.ultimoGol);
  }
  ultimoTotalGoles = totalGoles;
  porId("homeScore").textContent = partida.marcador.home;
  porId("awayScore").textContent = partida.marcador.away;
  porId("matchTime").textContent = formatearTiempo(partida.tiempoMs);
  if (competicion === "eliminatoria" && partida.tiempoMs === 0 && partida.estado === "playing") {
    porId("roundLabel").textContent = "MUERTE SÚBITA";
  }
  porId("goalBanner").hidden = partida.pausaGolMs <= 0;
}

function lanzarConfeti(lado) {
  const clubGol = lado === "home" ? clubLocal : clubVisitante;
  const colores = [...clubGol.colores, "#c9ff4a", "#ffffff"];
  const origenX = lado === "home" ? CANCHA.ancho - 86 : 86;
  for (let indice = 0; indice < 170; indice += 1) {
    const angulo = -Math.PI * (0.12 + Math.random() * 0.76);
    const fuerza = 4.5 + Math.random() * 9;
    particulasConfeti.push({
      x: origenX + (Math.random() - 0.5) * 45,
      y: CANCHA.suelo - 35 - Math.random() * 70,
      vx: Math.cos(angulo) * fuerza + (lado === "home" ? -2 : 2),
      vy: Math.sin(angulo) * fuerza - Math.random() * 3,
      ancho: 5 + Math.random() * 7,
      alto: 3 + Math.random() * 7,
      giro: Math.random() * Math.PI * 2,
      velocidadGiro: (Math.random() - 0.5) * 0.38,
      color: colores[indice % colores.length],
      vida: 2500 + Math.random() * 1700,
    });
  }
}

function actualizarConfeti(deltaMs) {
  const escala = deltaMs / PASO_MS;
  particulasConfeti.forEach((particula) => {
    particula.vy += 0.2 * escala;
    particula.vx *= Math.pow(0.992, escala);
    particula.x += particula.vx * escala;
    particula.y += particula.vy * escala;
    particula.giro += particula.velocidadGiro * escala;
    particula.vida -= deltaMs;
  });
  particulasConfeti = particulasConfeti.filter((particula) => particula.vida > 0 && particula.y < CANCHA.alto + 30);
}

function dibujarConfeti() {
  particulasConfeti.forEach((particula) => {
    context.save();
    context.translate(particula.x, particula.y);
    context.rotate(particula.giro);
    context.globalAlpha = Math.min(1, particula.vida / 500);
    context.fillStyle = particula.color;
    context.fillRect(-particula.ancho / 2, -particula.alto / 2, particula.ancho, particula.alto);
    context.restore();
  });
}

function dibujarResplandorGol() {
  if (partida.pausaGolMs <= 0 || !partida.ultimoGol) return;
  const x = partida.ultimoGol === "home" ? CANCHA.ancho - 45 : 45;
  const intensidad = Math.min(1, partida.pausaGolMs / 650);
  const luz = context.createRadialGradient(x, CANCHA.suelo - 95, 5, x, CANCHA.suelo - 95, 180);
  luz.addColorStop(0, `rgba(220, 255, 108, ${0.42 * intensidad})`);
  luz.addColorStop(1, "rgba(220, 255, 108, 0)");
  context.fillStyle = luz;
  context.fillRect(Math.max(0, x - 190), CANCHA.techoPorteria - 40, 380, 260);
}

function dibujarPublico() {
  const cielo = context.createLinearGradient(0, 0, 0, 170);
  cielo.addColorStop(0, "#45a7ef");
  cielo.addColorStop(1, "#bce8ff");
  context.fillStyle = cielo;
  context.fillRect(0, 0, CANCHA.ancho, 180);

  context.fillStyle = "#ffffff9c";
  [[115, 75, 65], [690, 58, 85], [835, 108, 52]].forEach(([x, y, ancho]) => {
    context.beginPath();
    context.ellipse(x, y, ancho, 18, 0, 0, Math.PI * 2);
    context.ellipse(x + ancho * .45, y - 8, ancho * .55, 20, 0, 0, Math.PI * 2);
    context.fill();
  });

  const edificios = [
    [0, 108, 82, 72], [76, 128, 64, 52], [134, 93, 90, 87], [218, 119, 61, 61],
    [272, 102, 98, 78], [362, 130, 72, 50], [426, 88, 76, 92], [494, 122, 110, 58],
    [596, 98, 74, 82], [662, 116, 88, 64], [742, 78, 70, 102], [805, 112, 85, 68], [884, 92, 76, 88],
  ];
  edificios.forEach(([x, y, ancho, alto], indice) => {
    context.fillStyle = indice % 3 === 0 ? "#77858c" : indice % 3 === 1 ? "#9aa3a4" : "#67777f";
    context.fillRect(x, y, ancho, alto);
    context.fillStyle = "#d8eff05e";
    for (let ventanaX = x + 10; ventanaX < x + ancho - 5; ventanaX += 18) {
      context.fillRect(ventanaX, y + 13, 7, 8);
    }
  });

  context.fillStyle = "#17211f";
  context.fillRect(0, 166, CANCHA.ancho, 188);
  context.fillStyle = "#2a3530";
  for (let fila = 0; fila < 10; fila += 1) context.fillRect(0, 173 + fila * 17, CANCHA.ancho, 2);
  for (let fila = 0; fila < 11; fila += 1) {
    for (let columna = 0; columna < 84; columna += 1) {
      const x = columna * 12 - (fila % 2) * 6;
      const y = 172 + fila * 16;
      context.fillStyle = ["#f0bd91", "#b87652", "#74442f", "#d89b70"][(fila * 3 + columna) % 4];
      context.beginPath(); context.arc(x + 4, y, 3.3, 0, Math.PI * 2); context.fill();
      const clubGrada = columna < 42 ? clubLocal : clubVisitante;
      context.fillStyle = clubGrada.colores[(fila * 7 + columna * 5) % clubGrada.colores.length];
      context.fillRect(x, y + 3, 8, 8);
      if ((fila + columna) % 19 === 0) {
        context.strokeStyle = "#f3eee0";
        context.lineWidth = 2;
        context.beginPath(); context.moveTo(x - 2, y + 3); context.lineTo(x + 10, y - 5); context.stroke();
      }
    }
  }
  const faseDestellos = Math.floor(performance.now() / 220);
  for (let destello = 0; destello < 9; destello += 1) {
    if ((faseDestellos + destello * 3) % 11 !== 0) continue;
    const x = 55 + ((destello * 137) % 860);
    const y = 182 + ((destello * 47) % 135);
    context.save();
    context.shadowColor = "#ffffff";
    context.shadowBlur = 13;
    context.fillStyle = "#ffffff";
    context.fillRect(x, y, 3, 3);
    context.restore();
  }

  const dibujarBandera = (x, y, ancho, alto, club, cuadros = false) => {
    context.strokeStyle = "#e8ece9";
    context.lineWidth = 3;
    context.beginPath(); context.moveTo(x, y - 8); context.lineTo(x, y + alto + 10); context.stroke();
    if (cuadros) {
      for (let fila = 0; fila < 3; fila += 1) {
        for (let columna = 0; columna < 4; columna += 1) {
          context.fillStyle = (fila + columna) % 2 ? club.colores[0] : club.colores[1];
          context.fillRect(x + columna * ancho / 4, y + fila * alto / 3, ancho / 4 + 1, alto / 3 + 1);
        }
      }
    } else {
      context.fillStyle = club.colores[0]; context.fillRect(x, y, ancho, alto / 3);
      context.fillStyle = club.colores[1]; context.fillRect(x, y + alto / 3, ancho, alto / 3);
      context.fillStyle = club.colores[2]; context.fillRect(x, y + alto * 2 / 3, ancho, alto / 3);
    }
  };
  dibujarBandera(98, 190, 72, 48, clubLocal);
  dibujarBandera(252, 214, 58, 40, clubLocal, true);
  dibujarBandera(430, 176, 76, 52, clubLocal);
  dibujarBandera(650, 205, 64, 44, clubVisitante);
  dibujarBandera(812, 181, 72, 50, clubVisitante, true);

  context.fillStyle = "#f2eee0";
  context.fillRect(92, 303, 365, 35);
  context.fillRect(586, 303, 292, 35);
  context.lineWidth = 4;
  context.strokeStyle = clubLocal.colores[0];
  context.strokeRect(92, 303, 365, 35);
  context.strokeStyle = clubVisitante.colores[0];
  context.strokeRect(586, 303, 292, 35);
  context.fillStyle = "#15191d";
  context.font = "900 18px Barlow Condensed, sans-serif";
  context.textAlign = "center";
  context.fillText(`AFICIÓN ${clubLocal.nombre.toUpperCase()}`, 274, 327);
  context.fillText(`AFICIÓN ${clubVisitante.nombre.toUpperCase()}`, 732, 327);

  context.fillStyle = "#09150f";
  context.fillRect(0, 342, CANCHA.ancho, 30);
  context.font = "900 13px Manrope, sans-serif";
  context.textAlign = "center";
  for (let indice = 0, x = 70; x < CANCHA.ancho; indice += 1, x += 175) {
    const club = indice % 2 ? clubVisitante : clubLocal;
    context.fillStyle = club.colores[2];
    context.fillText(club.corto, x, 362);
  }

}

function dibujarCancha() {
  dibujarPublico();
  const inicioCesped = 372;
  const cesped = context.createLinearGradient(0, inicioCesped, 0, CANCHA.alto);
  cesped.addColorStop(0, "#3a9647");
  cesped.addColorStop(1, "#176c34");
  context.fillStyle = cesped;
  context.fillRect(0, inicioCesped, CANCHA.ancho, CANCHA.alto - inicioCesped);
  for (let franja = 0; franja < 12; franja += 1) {
    context.fillStyle = franja % 2 ? "#ffffff0b" : "#003c1b18";
    context.fillRect(franja * 80, inicioCesped, 80, CANCHA.alto - inicioCesped);
  }
  const luzCampo = context.createRadialGradient(CANCHA.ancho / 2, 388, 20, CANCHA.ancho / 2, 430, 520);
  luzCampo.addColorStop(0, "#b8ffb51d");
  luzCampo.addColorStop(1, "#001a0c2c");
  context.fillStyle = luzCampo;
  context.fillRect(0, inicioCesped, CANCHA.ancho, CANCHA.alto - inicioCesped);
  context.fillStyle = "#d8ffd02c";
  for (let brizna = 0; brizna < 150; brizna += 1) {
    const x = (brizna * 83) % CANCHA.ancho;
    const y = inicioCesped + ((brizna * 47) % (CANCHA.alto - inicioCesped));
    context.fillRect(x, y, 1, 3);
  }
  context.strokeStyle = "#f4fff0dc";
  context.lineWidth = 4;
  context.beginPath(); context.moveTo(0, CANCHA.suelo); context.lineTo(CANCHA.ancho, CANCHA.suelo); context.stroke();
  context.beginPath(); context.moveTo(CANCHA.ancho / 2, inicioCesped); context.lineTo(CANCHA.ancho / 2, CANCHA.suelo); context.stroke();
  context.beginPath(); context.arc(CANCHA.ancho / 2, CANCHA.suelo, 112, Math.PI, Math.PI * 2); context.stroke();
}

function dibujarPorteria(derecha) {
  const posteX = derecha ? CANCHA.ancho - CANCHA.fondoPorteria : CANCHA.fondoPorteria;
  const fondoX = derecha ? CANCHA.ancho : 0;
  const izquierda = Math.min(posteX, fondoX);
  const ancho = Math.abs(posteX - fondoX);
  context.fillStyle = "#eaf7ff1c";
  context.fillRect(izquierda, CANCHA.techoPorteria, ancho, CANCHA.suelo - CANCHA.techoPorteria);
  context.fillStyle = "#03120c55";
  context.fillRect(izquierda, CANCHA.suelo - 7, ancho, 12);
  context.save();
  context.beginPath();
  context.rect(izquierda, CANCHA.techoPorteria, ancho, CANCHA.suelo - CANCHA.techoPorteria);
  context.clip();
  context.strokeStyle = "#f4f8f2c7";
  context.lineWidth = 1.6;
  for (let x = izquierda - 180; x <= izquierda + ancho + 180; x += 14) {
    context.beginPath(); context.moveTo(x, CANCHA.techoPorteria); context.lineTo(x + 185, CANCHA.suelo); context.stroke();
    context.beginPath(); context.moveTo(x + 185, CANCHA.techoPorteria); context.lineTo(x, CANCHA.suelo); context.stroke();
  }
  context.restore();
  context.strokeStyle = "#07110d88";
  context.lineWidth = 12;
  context.beginPath(); context.moveTo(posteX + (derecha ? 4 : -4), CANCHA.techoPorteria + 5); context.lineTo(posteX + (derecha ? 4 : -4), CANCHA.suelo + 5); context.stroke();
  context.strokeStyle = "#fff";
  context.shadowColor = "#dff6ff";
  context.shadowBlur = 5;
  context.lineWidth = 9;
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(fondoX, CANCHA.suelo);
  context.lineTo(fondoX, CANCHA.techoPorteria);
  context.lineTo(posteX, CANCHA.techoPorteria);
  context.lineTo(posteX, CANCHA.suelo);
  context.stroke();
  context.shadowBlur = 0;
  context.strokeStyle = "#ffffff9c";
  context.lineWidth = 3;
  context.beginPath(); context.moveTo(fondoX, CANCHA.suelo); context.lineTo(posteX, CANCHA.suelo); context.stroke();
}

function dibujarJugador(jugador) {
  const local = jugador.lado === "home";
  const club = local ? clubLocal : clubVisitante;
  const colorPrincipal = club.colores[0];
  const colorSecundario = club.colores[1];
  const patada = jugador.patada > 0 ? Math.sin((jugador.patada / 12) * Math.PI) : 0;
  const pieGolpeoX = jugador.direccion * (25 + patada * 42);
  const pieGolpeoY = 78 - patada * 18;

  context.save();
  context.translate(jugador.x, jugador.y);
  context.fillStyle = "#02100866";
  context.beginPath(); context.ellipse(0, 91, 34, 7, 0, 0, Math.PI * 2); context.fill();

  context.lineCap = "round";
  context.strokeStyle = local ? "#e8a372" : "#c9825e";
  context.lineWidth = 11;
  context.beginPath(); context.moveTo(-8, 57); context.lineTo(-11, 79); context.stroke();
  context.beginPath(); context.moveTo(8, 57); context.lineTo(pieGolpeoX, pieGolpeoY); context.stroke();
  context.strokeStyle = local ? "#31b4a3" : "#f4f4eb";
  context.lineWidth = 10;
  context.beginPath(); context.moveTo(-11, 77); context.lineTo(-22, 83); context.stroke();
  context.beginPath(); context.moveTo(pieGolpeoX, pieGolpeoY); context.lineTo(pieGolpeoX + jugador.direccion * 13, pieGolpeoY); context.stroke();

  const camiseta = context.createLinearGradient(-19, 28, 19, 66);
  camiseta.addColorStop(0, colorPrincipal);
  camiseta.addColorStop(1, club.colores[2]);
  context.fillStyle = camiseta;
  context.beginPath();
  context.roundRect(-19, 26, 38, 41, 9);
  context.fill();
  context.fillStyle = colorSecundario;
  context.fillRect(-4, 28, 8, 38);
  context.fillStyle = club.colores[1] === "#ffffff" || club.colores[1] === "#f8f8f8" ? club.colores[2] : "#fff";
  context.font = "900 17px Arial";
  context.textAlign = "center";
  context.fillText(local ? "9" : "10", 0, 54);

  context.strokeStyle = local ? "#e8a372" : "#c9825e";
  context.lineWidth = 10;
  context.beginPath(); context.moveTo(-16, 35); context.lineTo(-26, 57); context.stroke();
  context.beginPath(); context.moveTo(16, 35); context.lineTo(26, 57); context.stroke();

  context.save();
  context.scale(jugador.direccion, 1);
  context.fillStyle = local ? "#c27d55" : "#985b42";
  context.beginPath(); context.ellipse(-28, 2, 9, 12, -.2, 0, Math.PI * 2); context.fill();

  const piel = context.createRadialGradient(11, -12, 3, 0, 0, 42);
  piel.addColorStop(0, local ? "#ffd09b" : "#d69a73");
  piel.addColorStop(1, local ? "#b96f4b" : "#82503b");
  context.fillStyle = piel;
  context.beginPath(); context.ellipse(0, 0, 38, 35, 0, 0, Math.PI * 2); context.fill();
  context.strokeStyle = local ? "#7d4a35" : "#5f392e";
  context.lineWidth = 2;
  context.beginPath(); context.ellipse(0, 0, 38, 35, 0, 0, Math.PI * 2); context.stroke();
  context.beginPath();
  context.moveTo(28, -5);
  context.quadraticCurveTo(45, 1, 43, 8);
  context.quadraticCurveTo(38, 13, 28, 10);
  context.closePath();
  context.fill();

  context.fillStyle = local ? "#d49a30" : "#2d211d";
  context.beginPath();
  context.moveTo(-37, -4);
  context.quadraticCurveTo(-32, -35, -4, -38);
  context.quadraticCurveTo(20, -39, 34, -16);
  context.lineTo(25, -10);
  context.lineTo(17, -21);
  context.lineTo(7, -14);
  context.lineTo(-4, -25);
  context.lineTo(-15, -15);
  context.lineTo(-28, -20);
  context.closePath();
  context.fill();

  if (!local) {
    context.fillStyle = "#30231e";
    context.beginPath();
    context.moveTo(-25, 13);
    context.quadraticCurveTo(-5, 40, 24, 25);
    context.quadraticCurveTo(34, 18, 33, 8);
    context.quadraticCurveTo(12, 20, -25, 13);
    context.fill();
  } else {
    context.strokeStyle = "#75493699";
    context.lineWidth = 3;
    context.beginPath(); context.arc(5, 17, 19, .15, Math.PI - .25); context.stroke();
  }

  context.strokeStyle = local ? "#815137" : "#3b2922";
  context.lineWidth = 3;
  context.beginPath(); context.moveTo(7, -8); context.quadraticCurveTo(18, -13, 25, -7); context.stroke();
  context.fillStyle = "#f5f4eb";
  context.beginPath(); context.ellipse(18, -3, 8, 6, -.12, 0, Math.PI * 2); context.fill();
  context.fillStyle = "#17201c";
  context.beginPath(); context.arc(21, -2, 3, 0, Math.PI * 2); context.fill();
  context.strokeStyle = local ? "#713f31" : "#d79a79";
  context.lineWidth = 2;
  context.beginPath(); context.moveTo(24, 18); context.quadraticCurveTo(31, 21, 36, 17); context.stroke();
  context.fillStyle = "#ffffff42";
  context.beginPath(); context.ellipse(13, -19, 8, 4, -.35, 0, Math.PI * 2); context.fill();
  context.restore();
  context.restore();
}

function dibujarBalon() {
  const balon = partida.balon;
  const velocidad = Math.hypot(balon.vx, balon.vy);
  if (velocidad > 6) {
    context.save();
    for (let estela = 4; estela >= 1; estela -= 1) {
      context.fillStyle = `rgba(224, 247, 255, ${0.045 * (5 - estela)})`;
      context.beginPath();
      context.arc(balon.x - balon.vx * estela * 0.72, balon.y - balon.vy * estela * 0.72, 13 - estela, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }
  const altura = Math.max(0, CANCHA.suelo - RADIO_VISUAL_BALON - balon.y);
  const escalaSombra = Math.max(0.35, 1 - altura / 320);
  context.save();
  context.fillStyle = `rgba(2, 12, 7, ${0.34 * escalaSombra})`;
  context.filter = "blur(3px)";
  context.beginPath(); context.ellipse(balon.x, CANCHA.suelo + 2, 19 * escalaSombra, 5 * escalaSombra, 0, 0, Math.PI * 2); context.fill();
  context.restore();
  context.save();
  context.translate(balon.x, balon.y);
  context.rotate(balon.giro);
  context.shadowColor = "#0008";
  context.shadowBlur = 6;
  context.fillStyle = "#f8faf6";
  context.beginPath(); context.arc(0, 0, 16, 0, Math.PI * 2); context.fill();
  context.shadowBlur = 0;
  context.fillStyle = "#16241c";
  for (let i = 0; i < 6; i += 1) {
    const angulo = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const radio = i === 0 ? 0 : 11;
    context.beginPath(); context.arc(Math.cos(angulo) * radio, Math.sin(angulo) * radio, i === 0 ? 5 : 3.5, 0, Math.PI * 2); context.fill();
  }
  context.restore();
}

function renderizar() {
  context.clearRect(0, 0, CANCHA.ancho, CANCHA.alto);
  dibujarCancha();
  dibujarPorteria(false);
  dibujarPorteria(true);
  dibujarJugador(partida.jugadores.home);
  dibujarJugador(partida.jugadores.away);
  dibujarBalon();
  actualizarMarcador();
  dibujarResplandorGol();
  const vineta = context.createRadialGradient(CANCHA.ancho / 2, CANCHA.alto / 2, 220, CANCHA.ancho / 2, CANCHA.alto / 2, 610);
  vineta.addColorStop(0, "#00000000");
  vineta.addColorStop(1, "#00110b42");
  context.fillStyle = vineta;
  context.fillRect(0, 0, CANCHA.ancho, CANCHA.alto);
  dibujarConfeti();
}

function obtenerEntradaRemota() {
  if (!sala || !sincronizador) return entradaVacia();
  const rivalId = Object.keys(sala.players || {}).find((uid) => uid !== sala.hostId);
  return rivalId ? sincronizador.entradaRemota(sala, rivalId) : entradaVacia();
}

function simularPaso() {
  if (partida.estado !== "playing") return;
  if (modo === "pc") {
    avanzarPartida(partida, { home: entradaLocal, away: controladorPC.actualizar(partida) }, PASO_MS);
    return;
  }
  if (!servicio || !sala || !sincronizador) return;
  if (servicio.uid === sala.hostId) {
    avanzarPartida(partida, { home: entradaLocal, away: obtenerEntradaRemota() }, PASO_MS);
  }
}

function bucle(ahora) {
  const delta = Math.min(100, ahora - ultimoTiempo);
  ultimoTiempo = ahora;
  actualizarConfeti(delta);
  if (juegoActivo) {
    acumulador += delta;
    if (modo === "online" && servicio && sala && servicio.uid !== sala.hostId) {
      sincronizador?.enviarEntrada(entradaLocal, ahora);
      acumulador = 0;
    } else {
      let pasos = 0;
      while (acumulador >= PASO_MS && pasos < 6) {
        simularPaso();
        acumulador -= PASO_MS;
        pasos += 1;
      }
      if (modo === "online") sincronizador?.enviarEstado(partida, ahora);
    }
    if (partida.estado === "finished") {
      if (modo === "online") publicarFinalOnline();
      mostrarResultado();
    }
  }
  if (!gameScreen.hidden) renderizar();
  requestAnimationFrame(bucle);
}

function cambiarControl(control, activo) {
  entradaLocal[control] = activo;
}

function controlTeclado(evento, activo) {
  if (gameScreen.hidden || evento.target instanceof HTMLInputElement || evento.target instanceof HTMLSelectElement) return;
  const controles = {
    ArrowLeft: "izquierda",
    KeyA: "izquierda",
    ArrowRight: "derecha",
    KeyD: "derecha",
    ArrowUp: "salto",
    KeyW: "salto",
    Space: "patada",
    KeyF: "patada",
  };
  const control = controles[evento.code];
  if (!control) return;
  evento.preventDefault();
  cambiarControl(control, activo);
}

function continuarTrasResultado() {
  if (competicion === "eliminatoria") {
    if (resultadoEliminatoria === "avanza") {
      iniciarRondaEliminatoria();
      return;
    }
    eliminatoria = null;
    resultadoEliminatoria = null;
    volverInicio();
    return;
  }
  if (modo === "pc") iniciarContraPC();
  else volverInicio();
}

document.querySelectorAll("[data-competition]").forEach((boton) => boton.addEventListener("click", () => seleccionarCompeticion(boton.dataset.competition)));
document.querySelectorAll("[data-mode]").forEach((boton) => boton.addEventListener("click", () => seleccionarModo(boton.dataset.mode)));
document.querySelectorAll("[data-difficulty]").forEach((boton) => boton.addEventListener("click", () => {
  dificultadPC = boton.dataset.difficulty;
  document.querySelectorAll("[data-difficulty]").forEach((opcion) => {
    const seleccionada = opcion === boton;
    opcion.classList.toggle("selected", seleccionada);
    opcion.setAttribute("aria-checked", String(seleccionada));
  });
}));
porId("startPc").addEventListener("click", iniciarContraPC);
porId("startTournament").addEventListener("click", iniciarEliminatoria);
porId("createRoom").addEventListener("click", () => void crearSala());
porId("joinRoom").addEventListener("click", () => void unirseSala());
startOnlineButton.addEventListener("click", () => void iniciarOnline());
porId("leaveLobby").addEventListener("click", () => void salirSala());
porId("leaveGame").addEventListener("click", () => modo === "online" ? void salirSala() : volverInicio());
porId("playAgain").addEventListener("click", continuarTrasResultado);
roomCodeInput.addEventListener("input", () => {
  roomCodeInput.value = roomCodeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
});
window.addEventListener("keydown", (evento) => controlTeclado(evento, true));
window.addEventListener("keyup", (evento) => controlTeclado(evento, false));
window.addEventListener("blur", limpiarEntrada);
window.addEventListener("beforeunload", () => desuscribirSala?.());

document.querySelectorAll("[data-control]").forEach((boton) => {
  const control = boton.dataset.control;
  const activar = (evento) => { evento.preventDefault(); cambiarControl(control, true); };
  const desactivar = (evento) => { evento.preventDefault(); cambiarControl(control, false); };
  boton.addEventListener("pointerdown", activar);
  boton.addEventListener("pointerup", desactivar);
  boton.addEventListener("pointercancel", desactivar);
  boton.addEventListener("pointerleave", desactivar);
});

renderizarClubes();
actualizarCruceInicial();
seleccionarCompeticion("amistoso");
renderizar();
requestAnimationFrame(bucle);

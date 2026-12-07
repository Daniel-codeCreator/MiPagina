import { JUGADORES, SOLUCIONES, normalizarNombre } from "./players.js";

const MAX_INTENTOS = 6;
const FILAS_TECLADO = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
const PRIORIDAD = { absent: 1, present: 2, exact: 3 };
const nombresNormalizados = new Set(JUGADORES.map(normalizarNombre));
const state = {
  objetivo: "",
  objetivoVisible: "",
  entrada: "",
  fila: 0,
  terminado: false,
  animando: false,
  modo: null,
  gameId: 0,
  ultimoObjetivo: "",
  teclado: {},
};

const $ = (selector) => document.querySelector(selector);
const esperar = (ms) =>
  new Promise((resolve) => window.setTimeout(resolve, ms));

function elegirObjetivo() {
  const opciones = SOLUCIONES.filter(
    (nombre) => normalizarNombre(nombre) !== state.ultimoObjetivo,
  );
  return opciones[Math.floor(Math.random() * opciones.length)];
}

function crearTablero() {
  $("#board").style.setProperty("--word-length", state.objetivo.length);
  $("#board").innerHTML = Array.from(
    { length: MAX_INTENTOS },
    (_, fila) =>
      `<div class="guess-row" data-row="${fila}">${Array.from(
        { length: state.objetivo.length },
        (_, columna) =>
          `<span class="tile" data-tile="${fila}-${columna}"></span>`,
      ).join("")}</div>`,
  ).join("");
}

function crearTeclado() {
  const filas = FILAS_TECLADO.slice(0, 2).map(
    (letras) =>
      `<div class="keyboard-row">${[...letras]
        .map(
          (letra) =>
            `<button class="key" type="button" data-key="${letra}">${letra}</button>`,
        )
        .join("")}</div>`,
  );
  filas.push(
    `<div class="keyboard-row"><button class="key wide" type="button" data-key="ENTER">ENTER</button>${[
      ...FILAS_TECLADO[2],
    ]
      .map(
        (letra) =>
          `<button class="key" type="button" data-key="${letra}">${letra}</button>`,
      )
      .join(
        "",
      )}<button class="key wide" type="button" data-key="BACKSPACE">BORRAR</button></div>`,
  );
  $("#keyboard").innerHTML = filas.join("");
}

function actualizarFila() {
  const casillas = document.querySelectorAll(
    `[data-row="${state.fila}"] .tile`,
  );
  casillas.forEach((casilla, indice) => {
    casilla.textContent = state.entrada[indice] || "";
    casilla.classList.toggle("filled", indice < state.entrada.length);
  });
}

function mostrarMensaje(texto) {
  $("#message").textContent = texto;
}

function agitarFila(texto) {
  const fila = document.querySelector(`[data-row="${state.fila}"]`);
  fila.classList.remove("shake");
  void fila.offsetWidth;
  fila.classList.add("shake");
  mostrarMensaje(texto);
}

function evaluarIntento(intento) {
  const resultado = Array(intento.length).fill("absent");
  const restantes = {};
  [...state.objetivo].forEach((letra, indice) => {
    if (intento[indice] === letra) resultado[indice] = "exact";
    else restantes[letra] = (restantes[letra] || 0) + 1;
  });
  [...intento].forEach((letra, indice) => {
    if (resultado[indice] === "exact" || !restantes[letra]) return;
    resultado[indice] = "present";
    restantes[letra]--;
  });
  return resultado;
}

function actualizarTeclado(intento, resultado) {
  [...intento].forEach((letra, indice) => {
    const estado = resultado[indice];
    if (PRIORIDAD[estado] > (PRIORIDAD[state.teclado[letra]] || 0))
      state.teclado[letra] = estado;
    const tecla = document.querySelector(`[data-key="${letra}"]`);
    tecla?.classList.remove("absent", "present", "exact");
    tecla?.classList.add(state.teclado[letra]);
  });
}

function leerEstadisticas() {
  try {
    return (
      JSON.parse(localStorage.getItem("mundo11Stats")) || {
        wins: 0,
        streak: 0,
      }
    );
  } catch {
    return { wins: 0, streak: 0 };
  }
}

function guardarResultado(gano) {
  const stats = leerEstadisticas();
  if (gano) {
    stats.wins++;
    stats.streak++;
  } else stats.streak = 0;
  localStorage.setItem("mundo11Stats", JSON.stringify(stats));
  renderEstadisticas();
}

function renderEstadisticas() {
  const stats = leerEstadisticas();
  $("#streak").textContent = stats.streak;
  $("#wins").textContent = stats.wins;
}

function mostrarResultado(gano) {
  state.terminado = true;
  guardarResultado(gano);
  $("#resultLabel").textContent = gano ? "JUGADOR DESCUBIERTO" : "SIN INTENTOS";
  $("#resultTitle").textContent = gano ? "¡GOOOL!" : "CASI";
  $("#answerName").textContent = state.objetivoVisible;
  $("#resultModal").hidden = false;
  document.body.style.overflow = "hidden";
}

async function enviarIntento() {
  if (state.entrada.length !== state.objetivo.length)
    return agitarFila(`El apellido tiene ${state.objetivo.length} letras.`);
  if (state.modo === "dificil" && !nombresNormalizados.has(state.entrada))
    return agitarFila("Ese apellido no está en la lista de futbolistas.");
  const gameId = state.gameId;
  state.animando = true;
  mostrarMensaje("");
  const intento = state.entrada;
  const resultado = evaluarIntento(intento);
  const casillas = document.querySelectorAll(
    `[data-row="${state.fila}"] .tile`,
  );
  for (let indice = 0; indice < casillas.length; indice++) {
    casillas[indice].classList.remove("filled");
    casillas[indice].classList.add("reveal", resultado[indice]);
    await esperar(120);
    if (gameId !== state.gameId) return;
  }
  actualizarTeclado(intento, resultado);
  const gano = intento === state.objetivo;
  state.fila++;
  state.entrada = "";
  state.animando = false;
  if (gano || state.fila === MAX_INTENTOS) {
    await esperar(350);
    if (gameId !== state.gameId) return;
    mostrarResultado(gano);
  }
}

function manejarTecla(tecla) {
  if (state.terminado || state.animando) return;
  if (tecla === "ENTER") return enviarIntento();
  if (tecla === "BACKSPACE") {
    state.entrada = state.entrada.slice(0, -1);
    actualizarFila();
    return;
  }
  if (!/^[A-Z]$/.test(tecla) || state.entrada.length >= state.objetivo.length)
    return;
  state.entrada += tecla;
  actualizarFila();
}

function iniciarJuego() {
  const elegido = elegirObjetivo();
  state.objetivoVisible = elegido;
  state.objetivo = normalizarNombre(elegido);
  state.ultimoObjetivo = state.objetivo;
  state.entrada = "";
  state.fila = 0;
  state.terminado = false;
  state.animando = false;
  state.gameId++;
  state.teclado = {};
  $("#resultModal").hidden = true;
  document.body.style.overflow = "";
  $("#modeBadge").textContent =
    state.modo === "facil" ? "Modo fácil" : "Modo difícil";
  mostrarMensaje(
    state.modo === "facil"
      ? `${state.objetivo.length} letras · se acepta cualquier intento`
      : `${state.objetivo.length} letras · solo apellidos de jugadores`,
  );
  crearTablero();
  crearTeclado();
}

async function iniciarConCarga() {
  $("#resultModal").hidden = true;
  await window.mostrarPantallaCarga({
    titulo: "MUNDO11",
    mensaje: "Eligiendo futbolista...",
  });
  iniciarJuego();
}

async function seleccionarModo(modo) {
  state.modo = modo;
  $("#modeSelect").hidden = true;
  await iniciarConCarga();
  $("#gameShell").hidden = false;
}

function volverAModos() {
  state.gameId++;
  state.modo = null;
  state.terminado = true;
  $("#resultModal").hidden = true;
  $("#gameShell").hidden = true;
  $("#modeSelect").hidden = false;
  document.body.style.overflow = "";
}

$("#keyboard").addEventListener("click", (event) => {
  const tecla = event.target.closest("[data-key]");
  if (tecla) manejarTecla(tecla.dataset.key);
});
document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === "Enter") manejarTecla("ENTER");
  else if (event.key === "Backspace") manejarTecla("BACKSPACE");
  else {
    const letra = normalizarNombre(event.key);
    if (letra.length === 1) manejarTecla(letra);
  }
});
$("#newGame").addEventListener("click", iniciarConCarga);
$("#changeMode").addEventListener("click", volverAModos);
$("#playAgain").addEventListener("click", iniciarConCarga);
document
  .querySelectorAll("[data-mode]")
  .forEach((button) =>
    button.addEventListener("click", () =>
      seleccionarModo(button.dataset.mode),
    ),
  );

renderEstadisticas();

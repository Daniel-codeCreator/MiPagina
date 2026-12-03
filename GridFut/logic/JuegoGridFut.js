let tableroActual;
let jugadorPendiente = null;
let errores = 0;
// Ajustes rápidos de dificultad.
const TIEMPO_LIMITE_SEGUNDOS = 180;
const MAX_ERRORES = 5;
const TIEMPO_CARGA_TABLERO_MS = 1500;
let segundosRestantes = TIEMPO_LIMITE_SEGUNDOS;
let temporizador;
let indiceSugerencia = -1;
let tableroCargando = false;
let jugadoresUsados = new Set();

const normalizar = (texto) =>
  texto
    .toLowerCase()
    .replace(/ñ/g, "__enie__")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/__enie__/g, "ñ")
    .trim();

function jugadoresValidos(fila, columna) {
  return JUGADORES_GRIDFUT.filter(
    (jugador) =>
      jugador.clubes.includes(fila) && jugador.paises.includes(columna),
  );
}

function combinacionesDeTres(elementos) {
  const combinaciones = [];
  for (let primero = 0; primero < elementos.length - 2; primero++) {
    for (let segundo = primero + 1; segundo < elementos.length - 1; segundo++) {
      for (let tercero = segundo + 1; tercero < elementos.length; tercero++) {
        combinaciones.push([
          elementos[primero],
          elementos[segundo],
          elementos[tercero],
        ]);
      }
    }
  }
  return combinaciones;
}

function crearTablerosValidos() {
  const clubes = [
    ...new Set(JUGADORES_GRIDFUT.flatMap((jugador) => jugador.clubes)),
  ];
  const paises = [
    ...new Set(JUGADORES_GRIDFUT.flatMap((jugador) => jugador.paises)),
  ];
  const relaciones = new Set(
    JUGADORES_GRIDFUT.flatMap((jugador) =>
      jugador.clubes.flatMap((club) =>
        jugador.paises.map((pais) => `${club}|${pais}`),
      ),
    ),
  );
  const columnasPosibles = combinacionesDeTres(paises);
  return columnasPosibles.flatMap((columnas) => {
    const clubesCompatibles = clubes.filter((club) =>
      columnas.every((pais) => relaciones.has(`${club}|${pais}`)),
    );
    return combinacionesDeTres(clubesCompatibles).map((filas) => ({
      filas,
      columnas,
    }));
  });
}

const TABLEROS_VALIDOS = crearTablerosValidos();

function obtenerTableroAleatorio() {
  return TABLEROS_VALIDOS[Math.floor(Math.random() * TABLEROS_VALIDOS.length)];
}

function iniciarTablero() {
  if (tableroCargando) return;
  tableroCargando = true;
  document.getElementById("cargandoTablero").hidden = false;
  clearInterval(temporizador);
  window.setTimeout(configurarTablero, TIEMPO_CARGA_TABLERO_MS);
}

function configurarTablero() {
  tableroActual = obtenerTableroAleatorio();
  jugadorPendiente = null;
  jugadoresUsados = new Set();
  errores = 0;
  segundosRestantes = TIEMPO_LIMITE_SEGUNDOS;
  document.getElementById("jugadorInput").value = "";
  document.getElementById("jugadorInput").disabled = false;
  document.getElementById("probarJugador").disabled = false;
  document.getElementById("mensaje").textContent =
    "Escribe un jugador para ver en qué cruces puede ir.";
  renderTablero();
  actualizarTiempo();
  temporizador = window.setInterval(() => {
    segundosRestantes--;
    actualizarTiempo();
    if (segundosRestantes <= 0)
      finalizarPartida("Se acabó el tiempo. Prueba otro tablero.");
  }, 1000);
  document.getElementById("cargandoTablero").hidden = true;
  tableroCargando = false;
}

function actualizarTiempo() {
  const minutos = String(Math.floor(segundosRestantes / 60)).padStart(2, "0");
  const segundos = String(segundosRestantes % 60).padStart(2, "0");
  document.getElementById("tiempo").textContent = `${minutos}:${segundos}`;
}

function finalizarPartida(mensaje) {
  clearInterval(temporizador);
  document.getElementById("jugadorInput").disabled = true;
  document.getElementById("probarJugador").disabled = true;
  document
    .querySelectorAll(".cell")
    .forEach((celda) => (celda.disabled = true));
  document.getElementById("mensaje").textContent = mensaje;
}

function renderTablero() {
  const grid = document.getElementById("grid");
  grid.innerHTML = '<div class="corner">CLUB × PAIS</div>';
  tableroActual.columnas.forEach((columna) => {
    grid.insertAdjacentHTML(
      "beforeend",
      `<div class="axis axis-country">${columna}</div>`,
    );
  });
  tableroActual.filas.forEach((fila) => {
    grid.insertAdjacentHTML(
      "beforeend",
      `<div class="axis axis-club">${fila}</div>`,
    );
    tableroActual.columnas.forEach((columna) => {
      const id = `${fila}|${columna}`;
      grid.insertAdjacentHTML(
        "beforeend",
        `<button class="cell" data-cell="${id}" aria-label="${fila} y ${columna}"><span>+</span><small>Elegir jugador</small></button>`,
      );
    });
  });
  document.getElementById("errores").textContent =
    `${errores} / ${MAX_ERRORES}`;
}

function limpiarCasillasDisponibles() {
  document
    .querySelectorAll(".cell")
    .forEach((celda) => celda.classList.remove("selected", "available"));
}

function casillasParaJugador(jugador) {
  return [...document.querySelectorAll(".cell")].filter((celda) => {
    if (celda.classList.contains("filled")) return false;
    const [club, pais] = celda.dataset.cell.split("|");
    return jugador.clubes.includes(club) && jugador.paises.includes(pais);
  });
}

function probarJugador() {
  const input = document.getElementById("jugadorInput");
  const nombre = normalizar(input.value);
  if (!nombre) return;
  const jugador = JUGADORES_GRIDFUT.find(
    (item) => normalizar(item.nombre) === nombre,
  );
  if (jugador && jugadoresUsados.has(normalizar(jugador.nombre))) {
    document.getElementById("mensaje").textContent =
      "Ese jugador ya está usado en este tablero.";
    input.value = "";
    return;
  }
  const casillas = jugador ? casillasParaJugador(jugador) : [];
  if (!jugador || !casillas.length) {
    errores++;
    document.getElementById("errores").textContent =
      `${errores} / ${MAX_ERRORES}`;
    document.getElementById("mensaje").textContent =
      errores >= MAX_ERRORES
        ? "Sin más intentos. Prueba otro tablero."
        : "Ese jugador no encaja en una casilla libre de este tablero.";
    input.value = "";
    if (errores >= MAX_ERRORES)
      finalizarPartida("Sin más intentos. Prueba otro tablero.");
    return;
  }
  limpiarCasillasDisponibles();
  jugadorPendiente = jugador;
  if (casillas.length === 1) return colocarJugador(casillas[0]);
  casillas.forEach((celda) => celda.classList.add("available"));
  document.getElementById("objetivo").textContent =
    `${jugador.nombre}: elige una casilla resaltada`;
  document.getElementById("mensaje").textContent =
    `Este jugador encaja en ${casillas.length} cruces. Elige dónde colocarlo.`;
}

function colocarJugador(casilla) {
  const [club, pais] = casilla.dataset.cell.split("|");
  limpiarCasillasDisponibles();
  casilla.classList.add("filled");
  casilla.disabled = true;
  casilla.innerHTML = `<strong>${jugadorPendiente.nombre}</strong><small>${pais} · ${club}</small>`;
  jugadoresUsados.add(normalizar(jugadorPendiente.nombre));
  const input = document.getElementById("jugadorInput");
  input.value = "";
  jugadorPendiente = null;
  document.getElementById("objetivo").textContent = "Escribe otro jugador";
  document.getElementById("mensaje").textContent =
    "Correcto. Escribe otro jugador.";
  if (document.querySelectorAll(".cell.filled").length === 9)
    finalizarPartida("Tablero completado. ¡Excelente memoria futbolera!");
}

function mostrarSugerencias() {
  const input = document.getElementById("jugadorInput");
  const lista = document.getElementById("sugerenciasJugadores");
  const consulta = normalizar(input.value);
  if (!consulta) {
    lista.innerHTML = "";
    lista.classList.remove("open");
    return;
  }
  const jugadores = JUGADORES_GRIDFUT.filter(
    (jugador) =>
      normalizar(jugador.nombre).includes(consulta) &&
      !jugadoresUsados.has(normalizar(jugador.nombre)) &&
      casillasParaJugador(jugador).length,
  ).slice(0, 6);
  indiceSugerencia = -1;
  lista.innerHTML = jugadores
    .map(
      (jugador, indice) =>
        `<button id="sugerencia-${indice}" type="button" role="option" data-sugerencia="${jugador.nombre}"><b>${jugador.nombre}</b><small>${jugador.clubes.join(" · ")} · ${jugador.paises.join(" · ")}</small></button>`,
    )
    .join("");
  lista.classList.toggle("open", jugadores.length > 0);
}

function actualizarSugerenciaActiva(direccion) {
  const opciones = [
    ...document.querySelectorAll("#sugerenciasJugadores [data-sugerencia]"),
  ];
  if (!opciones.length) return;
  indiceSugerencia =
    (indiceSugerencia + direccion + opciones.length) % opciones.length;
  opciones.forEach((opcion, indice) =>
    opcion.classList.toggle("active", indice === indiceSugerencia),
  );
  document
    .getElementById("jugadorInput")
    .setAttribute("aria-activedescendant", `sugerencia-${indiceSugerencia}`);
  opciones[indiceSugerencia].scrollIntoView({ block: "nearest" });
}

function elegirSugerencia(boton) {
  if (!boton) return;
  document.getElementById("jugadorInput").value = boton.dataset.sugerencia;
  document.getElementById("sugerenciasJugadores").classList.remove("open");
  probarJugador();
}

document.getElementById("grid").addEventListener("click", (evento) => {
  const celda = evento.target.closest("[data-cell]");
  if (!celda || !jugadorPendiente || !celda.classList.contains("available"))
    return;
  colocarJugador(celda);
});
document
  .getElementById("probarJugador")
  .addEventListener("click", probarJugador);
document
  .getElementById("jugadorInput")
  .addEventListener("keydown", (evento) => {
    const opciones = [
      ...document.querySelectorAll("#sugerenciasJugadores [data-sugerencia]"),
    ];
    if (evento.key === "ArrowDown") {
      evento.preventDefault();
      actualizarSugerenciaActiva(1);
    } else if (evento.key === "ArrowUp") {
      evento.preventDefault();
      actualizarSugerenciaActiva(-1);
    } else if (evento.key === "Escape") {
      document.getElementById("sugerenciasJugadores").classList.remove("open");
    } else if (evento.key === "Enter") {
      evento.preventDefault();
      elegirSugerencia(opciones[indiceSugerencia] || opciones[0]);
      if (!opciones.length) probarJugador();
    }
  });
document.getElementById("jugadorInput").addEventListener("input", () => {
  if (jugadorPendiente) {
    jugadorPendiente = null;
    limpiarCasillasDisponibles();
    document.getElementById("objetivo").textContent = "Escribe un jugador";
  }
  mostrarSugerencias();
});
document
  .getElementById("sugerenciasJugadores")
  .addEventListener("click", (evento) => {
    const boton = evento.target.closest("[data-sugerencia]");
    if (!boton) return;
    elegirSugerencia(boton);
  });
document
  .getElementById("nuevoTablero")
  .addEventListener("click", iniciarTablero);
iniciarTablero();

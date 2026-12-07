let tableroActual;
let jugadorPendiente = null;
let errores = 0;
// Ajustes rápidos de dificultad.
const TIEMPO_LIMITE_SEGUNDOS = 180;
const MAX_ERRORES = 5;
let segundosRestantes = TIEMPO_LIMITE_SEGUNDOS;
let temporizador;
let indiceSugerencia = -1;
let tableroCargando = false;
let jugadoresUsados = new Set();

const CODIGOS_PAIS = {
  Alemania: "de",
  Argentina: "ar",
  Bélgica: "be",
  Brasil: "br",
  "Costa de Marfil": "ci",
  Ecuador: "ec",
  Escocia: "gb-sct",
  España: "es",
  "Estados Unidos": "us",
  Francia: "fr",
  Guinea: "gn",
  Inglaterra: "gb-eng",
  Italia: "it",
  Noruega: "no",
  "Países Bajos": "nl",
  Portugal: "pt",
  Serbia: "rs",
  Turquía: "tr",
  Uruguay: "uy",
};

const ESCUDOS_UEFA = {
  Arsenal: "52280",
  "Atlético de Madrid": "50124",
  Barcelona: "50080",
  "Bayern München": "50037",
  Chelsea: "52914",
  Inter: "50138",
  Juventus: "50139",
  Liverpool: "7889",
  Milan: "50058",
  "Manchester City": "52919",
  "Manchester United": "52682",
  PSG: "52747",
  "Real Madrid": "50051",
};

const ESCUDOS_FOTMOB = {
  "Aston Villa": "10252",
  "Borussia Dortmund": "9789",
  Milan: "8564",
  Napoli: "9875",
  Roma: "8686",
  Tottenham: "8586",
};

function inicialesClub(club) {
  return club
    .split(" ")
    .filter((parte) => !["de", "do", "da"].includes(parte.toLowerCase()))
    .slice(0, 3)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();
}

function banderaPais(pais) {
  const codigo = CODIGOS_PAIS[pais];
  if (!codigo) return '<span class="flag-fallback" aria-hidden="true">◎</span>';
  return `<span class="flag-mark has-image"><img src="https://flagcdn.com/w40/${codigo}.png" alt="" width="32" height="22" loading="lazy" decoding="async"><span class="flag-fallback" aria-hidden="true">${codigo.toUpperCase()}</span></span>`;
}

function escudoClub(club) {
  const idUefa = ESCUDOS_UEFA[club];
  const idFotmob = ESCUDOS_FOTMOB[club];
  const fallback = `<span class="crest-fallback" aria-hidden="true">${inicialesClub(club)}</span>`;
  const url = idUefa
    ? `https://img.uefa.com/imgml/TP/teams/logos/70x70/${idUefa}.png`
    : idFotmob
      ? `https://images.fotmob.com/image_resources/logo/teamlogo/${idFotmob}.png`
      : "";
  if (!url) return `<span class="club-crest">${fallback}</span>`;
  return `<span class="club-crest has-image"><img src="${url}" alt="" width="42" height="42" loading="lazy" decoding="async">${fallback}</span>`;
}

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
  window.requestAnimationFrame(configurarTablero);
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
      `<div class="axis axis-country">${banderaPais(columna)}<span class="axis-name">${columna}</span></div>`,
    );
  });
  tableroActual.filas.forEach((fila) => {
    grid.insertAdjacentHTML(
      "beforeend",
      `<div class="axis axis-club">${escudoClub(fila)}<span class="axis-name">${fila}</span></div>`,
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
document.getElementById("grid").addEventListener(
  "error",
  (evento) => {
    if (!(evento.target instanceof HTMLImageElement)) return;
    const marca = evento.target.closest(".has-image");
    marca?.classList.remove("has-image");
    evento.target.remove();
  },
  true,
);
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

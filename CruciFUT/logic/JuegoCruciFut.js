const mezclar = (lista) => [...lista].sort(() => Math.random() - 0.5);
const TIEMPO_CARGA_CRUCIGRAMA_MS = 3000;
let palabras = [];
let palabraActiva = null;
let modo = "facil";
let crucigramaCargando = false;
let modoSeleccionado = null;
let tiempoSeleccionado = null;
let duracionPartida = 0;
let segundosRestantes = 0;
let temporizador = null;
let pistasDisponibles = 1;
let aciertosParaPista = 0;
const banderas = {
  Argentina: "🇦🇷",
  Brasil: "🇧🇷",
  Francia: "🇫🇷",
  Inglaterra: "🇬🇧",
  Espana: "🇪🇸",
  Alemania: "🇩🇪",
  Noruega: "🇳🇴",
  Egipto: "🇪🇬",
  Italia: "🇮🇹",
  Uruguay: "🇺🇾",
  Suecia: "🇸🇪",
  Eslovenia: "🇸🇮",
  Canada: "🇨🇦",
  Ecuador: "🇪🇨",
  Portugal: "🇵🇹",
  Turquia: "🇹🇷",
  Croacia: "🇭🇷",
  Belgica: "🇧🇪",
  Marruecos: "🇲🇦",
};

function crearMapaCeldas(colocadas) {
  const mapa = new Map();
  colocadas.forEach((palabra) => {
    celdasPalabra(palabra).forEach((celda) => {
      const clave = `${celda.x}|${celda.y}`;
      const existente = mapa.get(clave) || {
        letra: celda.letra,
        direcciones: new Set(),
      };
      existente.direcciones.add(palabra.direccion);
      mapa.set(clave, existente);
    });
  });
  return mapa;
}

function posicionValida(candidata, colocadas) {
  const mapa = crearMapaCeldas(colocadas);
  const celdas = celdasPalabra(candidata);
  let cruces = 0;
  const antes =
    candidata.direccion === "horizontal"
      ? `${candidata.x - 1}|${candidata.y}`
      : `${candidata.x}|${candidata.y - 1}`;
  const despues =
    candidata.direccion === "horizontal"
      ? `${candidata.x + candidata.respuesta.length}|${candidata.y}`
      : `${candidata.x}|${candidata.y + candidata.respuesta.length}`;
  if (mapa.has(antes) || mapa.has(despues)) return false;

  for (const celda of celdas) {
    const clave = `${celda.x}|${celda.y}`;
    const existente = mapa.get(clave);
    if (existente) {
      if (
        existente.letra !== celda.letra ||
        existente.direcciones.has(candidata.direccion)
      )
        return false;
      cruces++;
      continue;
    }
    const vecinos =
      candidata.direccion === "horizontal"
        ? [`${celda.x}|${celda.y - 1}`, `${celda.x}|${celda.y + 1}`]
        : [`${celda.x - 1}|${celda.y}`, `${celda.x + 1}|${celda.y}`];
    if (vecinos.some((vecino) => mapa.has(vecino))) return false;
  }
  return cruces === 1;
}

function posicionesPosibles(pista, colocadas) {
  const posiciones = [];
  colocadas.forEach((base) => {
    const direccion =
      base.direccion === "horizontal" ? "vertical" : "horizontal";
    [...base.respuesta].forEach((letra, indiceBase) => {
      [...pista.respuesta].forEach((letraCandidata, indiceCandidata) => {
        if (letra !== letraCandidata) return;
        const cruceX =
          base.x + (base.direccion === "horizontal" ? indiceBase : 0);
        const cruceY =
          base.y + (base.direccion === "vertical" ? indiceBase : 0);
        const candidata = {
          ...pista,
          direccion,
          x: cruceX - (direccion === "horizontal" ? indiceCandidata : 0),
          y: cruceY - (direccion === "vertical" ? indiceCandidata : 0),
          resuelta: false,
        };
        if (posicionValida(candidata, colocadas)) posiciones.push(candidata);
      });
    });
  });
  return mezclar(posiciones).sort((primera, segunda) => {
    const calcularArea = (candidata) => {
      const celdas = [...colocadas, candidata].flatMap(celdasPalabra);
      const ancho =
        Math.max(...celdas.map((celda) => celda.x)) -
        Math.min(...celdas.map((celda) => celda.x)) +
        1;
      const alto =
        Math.max(...celdas.map((celda) => celda.y)) -
        Math.min(...celdas.map((celda) => celda.y)) +
        1;
      return ancho * alto;
    };
    return calcularArea(primera) - calcularArea(segunda);
  });
}

function completarCrucigrama(colocadas, disponibles, intentos) {
  if (colocadas.length === 7) return colocadas;
  if (intentos.pasos++ > 6000) return null;
  for (const pista of mezclar(disponibles)) {
    const restantes = disponibles.filter(
      (opcion) => opcion.respuesta !== pista.respuesta,
    );
    for (const posicion of posicionesPosibles(pista, colocadas).slice(0, 12)) {
      const resultado = completarCrucigrama(
        [...colocadas, posicion],
        restantes,
        intentos,
      );
      if (resultado) return resultado;
    }
  }
  return null;
}

function generarCrucigrama() {
  let crucigrama = null;
  for (const centro of mezclar(
    PISTAS_CRUCIFUT.filter((pista) => pista.respuesta.length >= 7),
  )) {
    const inicial = {
      ...centro,
      direccion: "vertical",
      x: 0,
      y: 0,
      resuelta: false,
    };
    crucigrama = completarCrucigrama(
      [inicial],
      PISTAS_CRUCIFUT.filter((pista) => pista.respuesta !== centro.respuesta),
      { pasos: 0 },
    );
    if (crucigrama) break;
  }

  if (!crucigrama) {
    document.getElementById("status").textContent =
      "No se pudo crear un crucigrama completo. Inténtalo de nuevo.";
    return false;
  }

  const todas = crucigrama.flatMap(celdasPalabra);
  const ajusteX = 1 - Math.min(...todas.map((celda) => celda.x));
  const ajusteY = 1 - Math.min(...todas.map((celda) => celda.y));
  palabras = crucigrama.map((palabra, indice) => ({
    ...palabra,
    x: palabra.x + ajusteX,
    y: palabra.y + ajusteY,
    numero: indice + 1,
    clubRevelado: false,
    posicionRevelada: false,
    revelada: false,
  }));
  if (modo === "dificil") {
    const cantidadRevelada = Math.random() < 0.5 ? 1 : 2;
    mezclar(palabras)
      .slice(0, cantidadRevelada)
      .forEach((palabra) => {
        palabra.clubRevelado = true;
        palabra.posicionRevelada = true;
      });
  }
  pistasDisponibles = 1;
  aciertosParaPista = 0;
  palabraActiva = palabras[0];
  document.getElementById("answer").disabled = false;
  document.getElementById("check").disabled = false;
  document.getElementById("giveUp").disabled = false;
  render();
  return true;
}

function actualizarTemporizador() {
  const minutos = String(Math.floor(segundosRestantes / 60)).padStart(2, "0");
  const segundos = String(segundosRestantes % 60).padStart(2, "0");
  document.getElementById("timerValue").textContent = `${minutos}:${segundos}`;
}

function finalizarPorTiempo() {
  mostrarDerrota("Se acabó el tiempo.");
}

function mostrarDerrota(motivo) {
  window.clearInterval(temporizador);
  temporizador = null;
  const pendientes = palabras.filter((palabra) => !palabra.resuelta);
  document.getElementById("missingPlayers").innerHTML = pendientes
    .map(
      (palabra) =>
        `<li><b>${palabra.respuesta}</b><span>${banderas[palabra.pais] || "⚽"} ${palabra.pais} · ${palabra.club} · ${palabra.posicion}</span></li>`,
    )
    .join("");
  pendientes.forEach((palabra) => (palabra.revelada = true));
  render();
  document.getElementById("answer").disabled = true;
  document.getElementById("check").disabled = true;
  document.getElementById("showHint").disabled = true;
  document.getElementById("giveUp").disabled = true;
  document
    .querySelectorAll("[data-word]")
    .forEach((boton) => (boton.disabled = true));
  document.getElementById("status").textContent =
    "PERDISTE. Revisa los jugadores que quedaron pendientes.";
  document.getElementById("defeatReason").textContent = motivo;
  document.getElementById("defeatModal").hidden = false;
  document.body.style.overflow = "hidden";
  document.getElementById("viewAnswers").focus();
}

function iniciarTemporizador() {
  window.clearInterval(temporizador);
  const reloj = document.getElementById("timer");
  segundosRestantes = duracionPartida;
  reloj.hidden = duracionPartida === 0;
  if (!duracionPartida) return;
  actualizarTemporizador();
  temporizador = window.setInterval(() => {
    segundosRestantes--;
    actualizarTemporizador();
    if (segundosRestantes <= 0) finalizarPorTiempo();
  }, 1000);
}

function cargarCrucigrama() {
  if (crucigramaCargando) return;
  crucigramaCargando = true;
  window.clearInterval(temporizador);
  temporizador = null;
  document.getElementById("defeatModal").hidden = true;
  document.body.style.overflow = "";
  const pantalla = document.getElementById("loading");
  const botonNuevo = document.getElementById("newCrossword");
  pantalla.hidden = false;
  botonNuevo.disabled = true;
  window.setTimeout(() => {
    const generado = generarCrucigrama();
    pantalla.hidden = true;
    botonNuevo.disabled = false;
    crucigramaCargando = false;
    if (generado) iniciarTemporizador();
  }, TIEMPO_CARGA_CRUCIGRAMA_MS);
}

function celdasPalabra(palabra) {
  return palabra.respuesta.split("").map((letra, indice) => ({
    letra,
    x: palabra.x + (palabra.direccion === "horizontal" ? indice : 0),
    y: palabra.y + (palabra.direccion === "vertical" ? indice : 0),
    inicio: indice === 0,
  }));
}

function render() {
  const todas = palabras.flatMap(celdasPalabra);
  const maxX = Math.max(...todas.map((celda) => celda.x)) + 1;
  const maxY = Math.max(...todas.map((celda) => celda.y)) + 1;
  const letras = new Map();
  const celdasResueltas = new Set();
  const celdasReveladas = new Set();
  palabras
    .filter((palabra) => palabra.resuelta || palabra.revelada)
    .forEach((palabra) =>
      celdasPalabra(palabra).forEach((celda) => {
        const clave = `${celda.x}|${celda.y}`;
        letras.set(clave, celda.letra);
        if (palabra.resuelta) celdasResueltas.add(clave);
        else celdasReveladas.add(clave);
      }),
    );
  celdasResueltas.forEach((clave) => celdasReveladas.delete(clave));
  const inicios = new Map();
  palabras.forEach((palabra) =>
    inicios.set(`${palabra.x}|${palabra.y}`, palabra.numero),
  );
  const ocupadas = new Set(todas.map((celda) => `${celda.x}|${celda.y}`));
  const celdasActivas = new Set(
    celdasPalabra(palabraActiva).map((celda) => `${celda.x}|${celda.y}`),
  );
  const board = document.getElementById("crossword");
  board.style.gridTemplateColumns = `repeat(${maxX}, var(--cell-size))`;
  board.innerHTML = Array.from({ length: maxY }, (_, y) =>
    Array.from({ length: maxX }, (_, x) => {
      const clave = `${x}|${y}`;
      return ocupadas.has(clave)
        ? `<span class="square ${celdasResueltas.has(clave) ? "solved" : ""} ${celdasReveladas.has(clave) ? "revealed" : ""} ${celdasActivas.has(clave) ? "active-cell" : ""}">${inicios.has(clave) ? `<i>${inicios.get(clave)}</i>` : ""}${letras.get(clave) || ""}</span>`
        : "<span></span>";
    }).join(""),
  ).join("");
  const detallePista = (palabra, completa) => {
    const club = completa || palabra.clubRevelado ? palabra.club : "🔒 Club";
    const posicion =
      completa || palabra.posicionRevelada ? palabra.posicion : "🔒 Posición";
    return `${banderas[palabra.pais] || "⚽"} ${palabra.pais} · ${club} · ${posicion} (${palabra.respuesta.length})`;
  };
  document.getElementById("activeClue").innerHTML =
    `<b>${palabraActiva.numero}${palabraActiva.direccion === "horizontal" ? "H" : "V"}</b><span>${detallePista(palabraActiva, modo === "facil")}</span>`;
  document.getElementById("difficulty").textContent =
    modo === "facil"
      ? "Modo Fácil: todas las pistas"
      : "Modo Difícil: 1 o 2 datos completos; el resto bloqueado";
  document.getElementById("clues").innerHTML = palabras
    .map(
      (palabra) =>
        `<button class="clue ${palabra === palabraActiva ? "active" : ""} ${palabra.resuelta ? "done" : ""} ${palabra.revelada ? "revealed-clue" : ""}" data-word="${palabra.numero}"><b>${palabra.numero}${palabra.direccion === "horizontal" ? "H" : "V"}</b><span>${detallePista(palabra, modo === "facil")}</span></button>`,
    )
    .join("");
  const controlesPista = document.getElementById("hintControls");
  const botonPista = document.getElementById("showHint");
  controlesPista.hidden = modo !== "dificil";
  document.getElementById("hintCount").textContent = pistasDisponibles;
  document.getElementById("hintProgress").textContent =
    `${aciertosParaPista}/2 aciertos para la próxima pista.`;
  document.getElementById("hintChoices").hidden = true;
  botonPista.disabled =
    pistasDisponibles === 0 ||
    palabraActiva.resuelta ||
    (palabraActiva.clubRevelado && palabraActiva.posicionRevelada);
  document.getElementById("answer").value = "";
  document.getElementById("answer").focus();
  document.getElementById("status").textContent = palabras.every(
    (palabra) => palabra.resuelta,
  )
    ? "¡CruciFUT completado! Genera otro tablero cuando quieras."
    : `Pista ${palabraActiva.numero}${palabraActiva.direccion === "horizontal" ? " horizontal" : " vertical"} seleccionada.`;
}

function comprobar() {
  if (palabraActiva.resuelta) {
    document.getElementById("status").textContent =
      "Ese jugador ya está resuelto. Selecciona otra palabra.";
    return;
  }
  const respuesta = document
    .getElementById("answer")
    .value.toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  if (!respuesta) return;
  if (respuesta === palabraActiva.respuesta) {
    palabraActiva.resuelta = true;
    let pistaGanada = false;
    if (modo === "dificil") {
      aciertosParaPista++;
      if (aciertosParaPista === 2) {
        pistasDisponibles++;
        aciertosParaPista = 0;
        pistaGanada = true;
      }
    }
    if (palabras.every((palabra) => palabra.resuelta)) {
      window.clearInterval(temporizador);
      temporizador = null;
      document.getElementById("giveUp").disabled = true;
    }
    palabraActiva =
      palabras.find((palabra) => !palabra.resuelta) || palabraActiva;
    render();
    if (pistaGanada)
      document.getElementById("status").textContent =
        "¡Ganaste una pista nueva por acertar 2 jugadores!";
  } else
    document.getElementById("status").textContent =
      "No coincide. Revisa el país, la cantidad de letras y los cruces resueltos.";
}

document.getElementById("clues").addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-word]");
  if (!boton) return;
  palabraActiva = palabras.find(
    (palabra) => palabra.numero === Number(boton.dataset.word),
  );
  render();
});
document.getElementById("check").addEventListener("click", comprobar);
document.getElementById("answer").addEventListener("keydown", (evento) => {
  if (evento.key === "Enter") comprobar();
});
document
  .getElementById("newCrossword")
  .addEventListener("click", cargarCrucigrama);
function actualizarBotonInicio() {
  document.getElementById("startGame").disabled =
    modoSeleccionado === null || tiempoSeleccionado === null;
}

document.querySelectorAll("[data-mode-choice]").forEach((boton) =>
  boton.addEventListener("click", () => {
    modoSeleccionado = boton.dataset.modeChoice;
    document
      .querySelectorAll("[data-mode-choice]")
      .forEach((opcion) =>
        opcion.classList.toggle("selected", opcion === boton),
      );
    actualizarBotonInicio();
  }),
);
document.querySelectorAll("[data-time-choice]").forEach((boton) =>
  boton.addEventListener("click", () => {
    tiempoSeleccionado = Number(boton.dataset.timeChoice);
    document
      .querySelectorAll("[data-time-choice]")
      .forEach((opcion) =>
        opcion.classList.toggle("selected", opcion === boton),
      );
    actualizarBotonInicio();
  }),
);
document.getElementById("startGame").addEventListener("click", () => {
  if (modoSeleccionado === null || tiempoSeleccionado === null) return;
  modo = modoSeleccionado;
  duracionPartida = tiempoSeleccionado;
  document.getElementById("modeSelect").hidden = true;
  cargarCrucigrama();
});
document.getElementById("showHint").addEventListener("click", () => {
  if (!pistasDisponibles || palabraActiva.resuelta) return;
  const opciones = document.getElementById("hintChoices");
  opciones.hidden = false;
  opciones.querySelector('[data-hint="club"]').disabled =
    palabraActiva.clubRevelado;
  opciones.querySelector('[data-hint="posicion"]').disabled =
    palabraActiva.posicionRevelada;
});
document.getElementById("hintChoices").addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-hint]");
  if (!boton || !pistasDisponibles) return;
  const propiedad =
    boton.dataset.hint === "club" ? "clubRevelado" : "posicionRevelada";
  if (palabraActiva[propiedad]) return;
  palabraActiva[propiedad] = true;
  pistasDisponibles--;
  render();
});
document.getElementById("giveUp").addEventListener("click", () => {
  mostrarDerrota("Te rendiste antes de completar el crucigrama.");
});
document.getElementById("retryGame").addEventListener("click", () => {
  cargarCrucigrama();
});
document.getElementById("viewAnswers").addEventListener("click", () => {
  document.getElementById("defeatModal").hidden = true;
  document.body.style.overflow = "";
});

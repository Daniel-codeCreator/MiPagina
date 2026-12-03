  const mezclar = (lista) => [...lista].sort(() => Math.random() - 0.5);
const TIEMPO_CARGA_CRUCIGRAMA_MS = 3000;
const TOTAL_PALABRAS = 10;
const MINIMO_TRIVIA = 3;
let palabras = [];
let palabraActiva = null;
let letrasUsuario = new Map();
let partidaTerminada = false;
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

// Las trivias no tienen pista secundaria ni terciaria (solo temporada/año).
const tieneExtras = (palabra) =>
  Boolean(palabra.etiquetaSecundaria || palabra.etiquetaTerciaria);

const extrasPendientes = (palabra) =>
  Boolean(
    (palabra.etiquetaSecundaria && !palabra.secundariaRevelada) ||
    (palabra.etiquetaTerciaria && !palabra.terciariaRevelada),
  );

function detallePista(palabra, completa) {
  const icono = palabra.icono || banderas[palabra.pistaPrincipal] || "⚽";
  const partes = [`${icono} ${palabra.pistaPrincipal}`];
  if (palabra.etiquetaSecundaria) {
    partes.push(
      completa || palabra.secundariaRevelada
        ? `${palabra.etiquetaSecundaria}: ${palabra.pistaSecundaria}`
        : `🔒 ${palabra.etiquetaSecundaria}`,
    );
  }
  if (palabra.etiquetaTerciaria) {
    partes.push(
      completa || palabra.terciariaRevelada
        ? `${palabra.etiquetaTerciaria}: ${palabra.pistaTerciaria}`
        : `🔒 ${palabra.etiquetaTerciaria}`,
    );
  }
  return `${partes.join(" · ")} (${palabra.respuesta.length})`;
}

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
  if (colocadas.length === TOTAL_PALABRAS) {
    const cantidadTrivia = colocadas.filter(
      (palabra) => palabra.tipo === "Trivia",
    ).length;
    return cantidadTrivia >= MINIMO_TRIVIA ? colocadas : null;
  }
  if (intentos.pasos++ > 30000) return null;
  for (const pista of mezclar(disponibles)) {
    const restantes = disponibles.filter(
      (opcion) => opcion.respuesta !== pista.respuesta,
    );
    for (const posicion of posicionesPosibles(pista, colocadas).slice(0, 16)) {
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
    secundariaRevelada: false,
    terciariaRevelada: false,
    revelada: false,
  }));
  if (modo === "dificil") {
    const cantidadRevelada = Math.random() < 0.5 ? 1 : 2;
    // Solo tiene sentido revelar datos en palabras que los tienen (jugadores).
    mezclar(palabras.filter(tieneExtras))
      .slice(0, cantidadRevelada)
      .forEach((palabra) => {
        palabra.secundariaRevelada = true;
        palabra.terciariaRevelada = true;
      });
  }
  pistasDisponibles = 1;
  aciertosParaPista = 0;
  letrasUsuario = new Map();
  partidaTerminada = false;
  palabraActiva = palabras[0];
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
  partidaTerminada = true;
  const pendientes = palabras.filter((palabra) => !palabra.resuelta);
  document.getElementById("missingPlayers").innerHTML = pendientes
    .map(
      (palabra) =>
        `<li><b>${palabra.respuesta}</b><span>${detallePista(palabra, true)}</span></li>`,
    )
    .join("");
  pendientes.forEach((palabra) => (palabra.revelada = true));
  render();
  document.getElementById("check").disabled = true;
  document.getElementById("showHint").disabled = true;
  document.getElementById("giveUp").disabled = true;
  document
    .querySelectorAll("[data-word]")
    .forEach((boton) => (boton.disabled = true));
  document
    .querySelectorAll(".square-input")
    .forEach((entrada) => (entrada.disabled = true));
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
  document.getElementById("winModal").hidden = true;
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

function crearMapaLetrasFijas() {
  const letras = new Map();
  palabras
    .filter((palabra) => palabra.resuelta || palabra.revelada)
    .forEach((palabra) =>
      celdasPalabra(palabra).forEach((celda) =>
        letras.set(`${celda.x}|${celda.y}`, celda.letra),
      ),
    );
  return letras;
}

function render() {
  const todas = palabras.flatMap(celdasPalabra);
  const maxX = Math.max(...todas.map((celda) => celda.x)) + 1;
  const maxY = Math.max(...todas.map((celda) => celda.y)) + 1;
  const letrasFijas = crearMapaLetrasFijas();
  const celdasResueltas = new Set();
  const celdasReveladas = new Set();
  palabras
    .filter((palabra) => palabra.resuelta || palabra.revelada)
    .forEach((palabra) =>
      celdasPalabra(palabra).forEach((celda) => {
        const clave = `${celda.x}|${celda.y}`;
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
      if (!ocupadas.has(clave)) return "<span></span>";
      const clases = `square ${celdasResueltas.has(clave) ? "solved" : ""} ${celdasReveladas.has(clave) ? "revealed" : ""} ${celdasActivas.has(clave) ? "active-cell" : ""}`;
      const numero = inicios.has(clave) ? `<i>${inicios.get(clave)}</i>` : "";
      if (letrasFijas.has(clave))
        return `<span class="${clases}" data-cell="${clave}">${numero}${letrasFijas.get(clave)}</span>`;
      const valor = letrasUsuario.get(clave) || "";
      return `<span class="${clases}" data-cell="${clave}">${numero}<input class="square-input" data-cell-input="${clave}" maxlength="1" value="${valor}" aria-label="Casilla del crucigrama" ${partidaTerminada ? "disabled" : ""}></span>`;
    }).join(""),
  ).join("");
  document.getElementById("activeClue").innerHTML =
    `<b>${palabraActiva.numero}${palabraActiva.direccion === "horizontal" ? "H" : "V"}</b><span>${detallePista(palabraActiva, modo === "facil")}</span>`;
  document.getElementById("difficulty").textContent =
    modo === "facil"
      ? "Modo Fácil: todas las pistas"
      : "Modo Difícil: 1 o 2 datos completos; el resto bloqueado";
  const renderGrupoPistas = (direccion, titulo) => {
    const botones = palabras
      .filter((palabra) => palabra.direccion === direccion)
      .map(
        (palabra) =>
          `<button class="clue ${palabra === palabraActiva ? "active" : ""} ${palabra.resuelta ? "done" : ""} ${palabra.revelada ? "revealed-clue" : ""}" data-word="${palabra.numero}"><b>${palabra.numero}${direccion === "horizontal" ? "H" : "V"}</b><span>${detallePista(palabra, modo === "facil")}</span></button>`,
      )
      .join("");
    return `<section class="clue-group"><h3>${titulo}</h3>${botones}</section>`;
  };
  document.getElementById("clues").innerHTML =
    renderGrupoPistas("horizontal", "Horizontales") +
    renderGrupoPistas("vertical", "Verticales");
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
    !extrasPendientes(palabraActiva);
  document.getElementById("status").textContent = palabras.every(
    (palabra) => palabra.resuelta,
  )
    ? "¡CruciFUT completado!"
    : `Pista ${palabraActiva.numero}${palabraActiva.direccion === "horizontal" ? " horizontal" : " vertical"} seleccionada.`;
  if (!partidaTerminada) {
    const primeraVacia = celdasPalabra(palabraActiva)
      .map((celda) => `${celda.x}|${celda.y}`)
      .find((clave) => !letrasFijas.has(clave) && !letrasUsuario.get(clave));
    if (primeraVacia)
      document.querySelector(`[data-cell-input="${primeraVacia}"]`)?.focus();
  }
}

function mostrarVictoria() {
  window.clearInterval(temporizador);
  temporizador = null;
  partidaTerminada = true;
  document.getElementById("check").disabled = true;
  document.getElementById("showHint").disabled = true;
  document.getElementById("giveUp").disabled = true;
  document.getElementById("winModal").hidden = false;
  document.body.style.overflow = "hidden";
  document.getElementById("replayGame").focus();
}

function comprobar() {
  if (partidaTerminada || palabraActiva.resuelta) {
    document.getElementById("status").textContent =
      "Esa respuesta ya está resuelta. Selecciona otra palabra.";
    return;
  }
  const letrasFijas = crearMapaLetrasFijas();
  const respuesta = celdasPalabra(palabraActiva)
    .map((celda) => {
      const clave = `${celda.x}|${celda.y}`;
      return letrasFijas.get(clave) || letrasUsuario.get(clave) || "";
    })
    .join("");
  if (respuesta.length !== palabraActiva.respuesta.length) {
    document.getElementById("status").textContent =
      "Completa todas las casillas de la palabra antes de comprobar.";
    return;
  }
  if (respuesta === palabraActiva.respuesta) {
    palabraActiva.resuelta = true;
    celdasPalabra(palabraActiva).forEach((celda) =>
      letrasUsuario.set(`${celda.x}|${celda.y}`, celda.letra),
    );
    let pistaGanada = false;
    if (modo === "dificil") {
      aciertosParaPista++;
      if (aciertosParaPista === 2) {
        pistasDisponibles++;
        aciertosParaPista = 0;
        pistaGanada = true;
      }
    }
    const completo = palabras.every((palabra) => palabra.resuelta);
    if (completo) {
      window.clearInterval(temporizador);
      temporizador = null;
      document.getElementById("giveUp").disabled = true;
      partidaTerminada = true;
    }
    palabraActiva =
      palabras.find((palabra) => !palabra.resuelta) || palabraActiva;
    render();
    if (completo) mostrarVictoria();
    else if (pistaGanada)
      document.getElementById("status").textContent =
        "¡Ganaste una pista nueva por acertar 2 respuestas!";
  } else
    document.getElementById("status").textContent =
      "No coincide. Revisa la pista principal, la cantidad de letras y los cruces resueltos.";
}

function clavesPalabraActiva() {
  return celdasPalabra(palabraActiva).map((celda) => `${celda.x}|${celda.y}`);
}

function moverFoco(claveActual, direccion) {
  const claves = clavesPalabraActiva();
  let indice = claves.indexOf(claveActual) + direccion;
  while (indice >= 0 && indice < claves.length) {
    const entrada = document.querySelector(
      `[data-cell-input="${claves[indice]}"]`,
    );
    if (entrada) {
      entrada.focus();
      entrada.select();
      return entrada;
    }
    indice += direccion;
  }
  return null;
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
document.getElementById("crossword").addEventListener("click", (evento) => {
  const casilla = evento.target.closest("[data-cell]");
  if (!casilla || partidaTerminada) return;
  const clave = casilla.dataset.cell;
  if (clavesPalabraActiva().includes(clave)) return;
  const candidatas = palabras.filter(
    (palabra) =>
      !palabra.resuelta &&
      !palabra.revelada &&
      celdasPalabra(palabra).some((celda) => `${celda.x}|${celda.y}` === clave),
  );
  if (!candidatas.length) return;
  palabraActiva = candidatas[0];
  render();
  document.querySelector(`[data-cell-input="${clave}"]`)?.focus();
});
document.getElementById("crossword").addEventListener("input", (evento) => {
  const entrada = evento.target.closest("[data-cell-input]");
  if (!entrada) return;
  const letra = entrada.value
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z]/g, "")
    .slice(-1);
  entrada.value = letra;
  if (letra) {
    letrasUsuario.set(entrada.dataset.cellInput, letra);
    moverFoco(entrada.dataset.cellInput, 1);
  } else letrasUsuario.delete(entrada.dataset.cellInput);
});
document.getElementById("crossword").addEventListener("keydown", (evento) => {
  const entrada = evento.target.closest("[data-cell-input]");
  if (!entrada) return;
  if (evento.key === "Enter") {
    evento.preventDefault();
    comprobar();
  } else if (evento.key === "Backspace" && !entrada.value) {
    evento.preventDefault();
    const anterior = moverFoco(entrada.dataset.cellInput, -1);
    if (anterior) {
      anterior.value = "";
      letrasUsuario.delete(anterior.dataset.cellInput);
    }
  } else if (evento.key === "ArrowRight" || evento.key === "ArrowDown") {
    evento.preventDefault();
    moverFoco(entrada.dataset.cellInput, 1);
  } else if (evento.key === "ArrowLeft" || evento.key === "ArrowUp") {
    evento.preventDefault();
    moverFoco(entrada.dataset.cellInput, -1);
  }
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
  const secundaria = opciones.querySelector('[data-hint="secundaria"]');
  const terciaria = opciones.querySelector('[data-hint="terciaria"]');
  secundaria.textContent = palabraActiva.etiquetaSecundaria || "";
  terciaria.textContent = palabraActiva.etiquetaTerciaria || "";
  secundaria.hidden = !palabraActiva.etiquetaSecundaria;
  terciaria.hidden = !palabraActiva.etiquetaTerciaria;
  secundaria.disabled = palabraActiva.secundariaRevelada;
  terciaria.disabled = palabraActiva.terciariaRevelada;
});
document.getElementById("hintChoices").addEventListener("click", (evento) => {
  const boton = evento.target.closest("[data-hint]");
  if (!boton || !pistasDisponibles) return;
  const propiedad =
    boton.dataset.hint === "secundaria"
      ? "secundariaRevelada"
      : "terciariaRevelada";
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
document.getElementById("replayGame").addEventListener("click", () => {
  window.clearInterval(temporizador);
  temporizador = null;
  palabras = [];
  palabraActiva = null;
  letrasUsuario = new Map();
  partidaTerminada = false;
  modoSeleccionado = null;
  tiempoSeleccionado = null;
  document.getElementById("winModal").hidden = true;
  document.getElementById("timer").hidden = true;
  document.getElementById("crossword").innerHTML = "";
  document.getElementById("clues").innerHTML = "";
  document.getElementById("activeClue").innerHTML = "";
  document.getElementById("status").textContent = "";
  document.getElementById("startGame").disabled = true;
  document
    .querySelectorAll("[data-mode-choice], [data-time-choice]")
    .forEach((boton) => boton.classList.remove("selected"));
  document.getElementById("modeSelect").hidden = false;
  document.body.style.overflow = "hidden";
});
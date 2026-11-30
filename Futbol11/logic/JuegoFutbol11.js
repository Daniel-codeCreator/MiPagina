const FORMACIONES = {
  "4-3-3": [
    ["POR", "p-por"],
    ["DFC", "p-dfc-izq"],
    ["DFC", "p-dfc-der"],
    ["LI", "p-li"],
    ["LD", "p-ld"],
    ["MCD", "p-mcd"],
    ["MC", "p-mc-izq"],
    ["MC", "p-mc-der"],
    ["EI", "p-ei"],
    ["ED", "p-ed"],
    ["DC", "p-dc"],
  ],
  "4-2-3-1": [
    ["POR", "p-por"],
    ["DFC", "p-dfc-izq"],
    ["DFC", "p-dfc-der"],
    ["LI", "p-li"],
    ["LD", "p-ld"],
    ["MCD", "p-mcd-izq"],
    ["MCD", "p-mcd-der"],
    ["MCO", "p-mco"],
    ["EI", "p-ei"],
    ["ED", "p-ed"],
    ["DC", "p-dc"],
  ],
  "4-4-2": [
    ["POR", "p-por"],
    ["DFC", "p-dfc-izq"],
    ["DFC", "p-dfc-der"],
    ["LI", "p-li"],
    ["LD", "p-ld"],
    ["MC", "p-mc-izq"],
    ["MC", "p-mc-der"],
    ["MI", "p-mi"],
    ["MD", "p-md"],
    ["DC", "p-dc-izq"],
    ["DC", "p-dc-der"],
  ],
  "4-1-2-1-2": [
    ["POR", "p-por"],
    ["DFC", "p-dfc-izq"],
    ["DFC", "p-dfc-der"],
    ["LI", "p-li"],
    ["LD", "p-ld"],
    ["MCD", "p-mcd"],
    ["MC", "p-mc-izq"],
    ["MC", "p-mc-der"],
    ["MCO", "p-mco"],
    ["EI", "p-ei"],
    ["DC", "p-dc"],
  ],
};
const POSICIONES_COMPATIBLES = {
  MI: ["MI", "EI", "LI"],
  MD: ["MD", "ED", "LD"],
  MCD: ["MCD", "MC"],
  MCO: ["MCO", "MC"],
};
const MAXIMO_FALLOS = 5;
let modoSeleccionado = "actual";
let equipoActual = null;
let fallos = 0;
let terminado = false;
let indiceSugerencia = -1;
let onceActual = [];
let cambioEnCurso = false;

const buscador = document.getElementById("buscarJugador");
const sugerencias = document.getElementById("suggestions");
const selectorFormacion = document.getElementById("selectorFormacion");

function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}
function equiposDelModo() {
  return modoSeleccionado === "actual" ? equiposActuales : equiposHistoricos;
}
function puedeOcupar(jugador, posicion) {
  return (POSICIONES_COMPATIBLES[posicion] || [posicion]).some((compatible) =>
    jugador.posiciones.includes(compatible),
  );
}
function casillasLibres(posicion) {
  return [
    ...document.querySelectorAll(`.slot[data-posicion="${posicion}"]`),
  ].filter((casilla) => !casilla.classList.contains("ocupada"));
}
function posicionesDisponibles(jugador) {
  return [
    ...new Set(
      [...document.querySelectorAll(".slot")]
        .filter(
          (casilla) =>
            !casilla.classList.contains("ocupada") &&
            puedeOcupar(jugador, casilla.dataset.posicion),
        )
        .map((casilla) => casilla.dataset.posicion),
    ),
  ];
}

function cambiarEquipoAleatorio() {
  const opciones = equiposDelModo().filter((equipo) => equipo !== equipoActual);
  equipoActual = opciones[Math.floor(Math.random() * opciones.length)];
  seleccionarOnceInicial();
  document.getElementById("equipoInfo").textContent =
    equipoActual.nombre.toUpperCase();
  document.getElementById("modoEquipo").textContent =
    modoSeleccionado === "actual"
      ? "PLANTILLA ACTUAL · 2026/27"
      : "ONCE HISTÓRICO";
  const imagen = document.getElementById("escudoEquipo");
  imagen.src = equipoActual.escudo;
  imagen.alt = `Escudo de ${equipoActual.nombre}`;
  const suplentes = equipoActual.jugadores.filter(
    (jugador) => !onceActual.includes(jugador),
  );
  document.getElementById("tituloBanco").textContent =
    modoSeleccionado === "actual"
      ? "Banco de suplentes"
      : "Leyendas disponibles";
  document.getElementById("listaBanco").innerHTML = suplentes.length
    ? suplentes.map((jugador) => `<span>${jugador.nombre}</span>`).join("")
    : "<span>No hay más jugadores disponibles.</span>";
}

function seleccionarOnceInicial() {
  const formacion =
    modoSeleccionado === "historico" ? "4-3-3" : selectorFormacion.value;
  const disponibles = [...equipoActual.jugadores];
  onceActual = FORMACIONES[formacion]
    .map(([posicion]) => {
      const indice = disponibles.findIndex((jugador) =>
        puedeOcupar(jugador, posicion),
      );
      return indice >= 0 ? disponibles.splice(indice, 1)[0] : null;
    })
    .filter(Boolean);
}

function configurarCancha() {
  const formacion =
    modoSeleccionado === "historico" ? "4-3-3" : selectorFormacion.value;
  selectorFormacion.value = formacion;
  selectorFormacion.disabled = modoSeleccionado === "historico";
  document.querySelectorAll(".slot").forEach((casilla, indice) => {
    const [posicion, clase] = FORMACIONES[formacion][indice];
    casilla.className = `slot ${clase}`;
    casilla.dataset.posicion = posicion;
    delete casilla.dataset.jugador;
    casilla.textContent = posicion;
  });
}

function iniciarPartida() {
  document.querySelectorAll(".banner-fin").forEach((banner) => banner.remove());
  document.getElementById("selectorInicial").hidden = true;
  fallos = 0;
  terminado = false;
  equipoActual = null;
  onceActual = [];
  configurarCancha();
  actualizarInterfaz();
  mensaje("", "");
  buscador.disabled = false;
  document.getElementById("btnIntentar").disabled = false;
  cambiarEquipoAleatorio();
  cerrarSugerencias();
  buscador.focus();
}

function actualizarInterfaz() {
  document.getElementById("progreso").textContent =
    `${document.querySelectorAll(".slot.ocupada").length} / 11 jugadores colocados`;
  document.getElementById("fallosDisplay").innerHTML = Array.from(
    { length: MAXIMO_FALLOS },
    (_, indice) =>
      `<span class="fallo-dot ${indice < fallos ? "usado" : ""}">${indice < fallos ? "✕" : "●"}</span>`,
  ).join("");
}

function mostrarSugerencias() {
  const consulta = normalizar(buscador.value);
  if (!consulta) return cerrarSugerencias();
  const candidatos = onceActual.filter((jugador) =>
    normalizar(jugador.nombre).includes(consulta),
  );
  sugerencias.innerHTML = candidatos
    .slice(0, 7)
    .map(
      (jugador) =>
        `<button class="sug-item" data-jugador="${jugador.nombre}"><span>${jugador.nombre}</span><span class="sug-pos">${jugador.posiciones.join(" · ")}</span></button>`,
    )
    .join("");
  sugerencias.querySelectorAll("[data-jugador]").forEach((boton) =>
    boton.addEventListener("mousedown", (evento) => {
      evento.preventDefault();
      intentarJugador(boton.dataset.jugador);
    }),
  );
  sugerencias.classList.toggle("open", candidatos.length > 0);
  indiceSugerencia = -1;
}

function cerrarSugerencias() {
  sugerencias.innerHTML = "";
  sugerencias.classList.remove("open");
  indiceSugerencia = -1;
}
function mensaje(texto, tipo) {
  const elemento = document.getElementById("mensaje");
  elemento.textContent = texto;
  elemento.className = `mensaje ${tipo}`;
}

function intentarJugador(nombreForzado = buscador.value) {
  if (terminado || cambioEnCurso) return;
  const jugador = onceActual.find(
    (candidato) => normalizar(candidato.nombre) === normalizar(nombreForzado),
  );
  if (!jugador) {
    fallos++;
    mensaje("Ese jugador no pertenece al club actual.", "error");
    actualizarInterfaz();
    return comprobarDerrota();
  }
  if (
    [...document.querySelectorAll(".slot")].some(
      (casilla) =>
        normalizar(casilla.dataset.jugador || "") ===
        normalizar(jugador.nombre),
    )
  )
    return mensaje("Ese jugador ya está colocado.", "error");
  const posiciones = posicionesDisponibles(jugador);
  if (!posiciones.length)
    return mensaje(
      `${jugador.nombre} no encaja en las posiciones libres.`,
      "error",
    );
  if (posiciones.length === 1) return colocarJugador(jugador, posiciones[0]);
  const botones = document.getElementById("modal-botones");
  botones.innerHTML = posiciones
    .map(
      (posicion) =>
        `<button class="modal-pos-btn" data-posicion="${posicion}">${posicion}</button>`,
    )
    .join("");
  botones
    .querySelectorAll("[data-posicion]")
    .forEach((boton) =>
      boton.addEventListener("click", () =>
        colocarJugador(jugador, boton.dataset.posicion),
      ),
    );
  document.getElementById("modal-titulo").textContent =
    `¿Dónde colocas a ${jugador.nombre}?`;
  document.getElementById("modal-overlay").classList.remove("hidden");
}

function colocarJugador(jugador, posicion) {
  const casilla = casillasLibres(posicion)[0];
  document.getElementById("modal-overlay").classList.add("hidden");
  if (!casilla) return;
  casilla.dataset.jugador = jugador.nombre;
  casilla.classList.add("ocupada");
  casilla.innerHTML = `<span class="nombre-slot">${jugador.nombre}</span><span class="pos-slot">${posicion}</span>`;
  buscador.value = "";
  cerrarSugerencias();
  mensaje(`Correcto: ${jugador.nombre}`, "ok");
  actualizarInterfaz();
  if (document.querySelectorAll(".slot.ocupada").length === 11)
    return finalizar(true);
  cambioEnCurso = true;
  buscador.disabled = true;
  document.getElementById("btnIntentar").disabled = true;
  window.setTimeout(() => {
    cambiarEquipoAleatorio();
    cambioEnCurso = false;
    buscador.disabled = false;
    document.getElementById("btnIntentar").disabled = false;
    buscador.focus();
  }, 500);
}

function comprobarDerrota() {
  if (fallos >= MAXIMO_FALLOS) finalizar(false);
}
function finalizar(gano) {
  terminado = true;
  buscador.disabled = true;
  document.getElementById("btnIntentar").disabled = true;
  mensaje(
    gano ? "Once completado. ¡Gran partido!" : "Se terminaron los intentos.",
    gano ? "ok" : "error",
  );
  mostrarPanelFinal(gano);
}

function mostrarPanelFinal(gano) {
  const modoAlternativo =
    modoSeleccionado === "actual" ? "historico" : "actual";
  const etiquetaAlternativa =
    modoAlternativo === "historico"
      ? "Jugar once histórico"
      : "Jugar plantillas actuales";
  const panel = document.createElement("section");
  panel.className = `banner-fin ${gano ? "win" : "lose"}`;
  panel.innerHTML = `
    <h2>${gano ? "¡Once completado!" : "Fin del partido"}</h2>
    <p>${gano ? `Armaste el equipo con ${fallos} fallo${fallos === 1 ? "" : "s"}.` : `Llegaste a ${document.querySelectorAll(".slot.ocupada").length}/11 jugadores.`}</p>
    <div class="acciones-finales">
      <button data-accion-final="repetir">Jugar de nuevo</button>
      <button data-accion-final="${modoAlternativo}">${etiquetaAlternativa}</button>
    </div>`;
  panel.querySelectorAll("[data-accion-final]").forEach((boton) => {
    boton.addEventListener("click", () => {
      const accion = boton.dataset.accionFinal;
      if (accion !== "repetir") cambiarModo(accion);
      iniciarPartida();
    });
  });
  document.body.appendChild(panel);
}

function cambiarModo(modo) {
  modoSeleccionado = modo;
  document.querySelectorAll(".boton-modo").forEach((boton) => {
    boton.classList.toggle("activo", boton.dataset.modo === modo);
  });
}

document.querySelectorAll(".boton-modo").forEach((boton) =>
  boton.addEventListener("click", () => {
    cambiarModo(boton.dataset.modo);
  }),
);
document
  .getElementById("comenzarPartida")
  .addEventListener("click", iniciarPartida);
document.getElementById("cambiarEquipo").addEventListener("click", () => {
  document.getElementById("selectorInicial").hidden = false;
});
selectorFormacion.addEventListener("change", iniciarPartida);
document
  .getElementById("modal-cancelar")
  .addEventListener("click", () =>
    document.getElementById("modal-overlay").classList.add("hidden"),
  );
buscador.addEventListener("input", mostrarSugerencias);
buscador.addEventListener("keydown", (evento) => {
  const opciones = [...sugerencias.querySelectorAll("[data-jugador]")];
  if (evento.key === "ArrowDown" || evento.key === "ArrowUp") {
    evento.preventDefault();
    if (!opciones.length) return;
    indiceSugerencia =
      (indiceSugerencia +
        (evento.key === "ArrowDown" ? 1 : -1) +
        opciones.length) %
      opciones.length;
    opciones.forEach((opcion, indice) =>
      opcion.classList.toggle("active", indice === indiceSugerencia),
    );
    buscador.value = opciones[indiceSugerencia].dataset.jugador;
    return;
  }
  if (evento.key === "Enter") {
    evento.preventDefault();
    intentarJugador(
      opciones[indiceSugerencia]?.dataset.jugador ||
        opciones[0]?.dataset.jugador ||
        buscador.value,
    );
  }
  if (evento.key === "Escape") cerrarSugerencias();
});
document
  .getElementById("btnIntentar")
  .addEventListener("click", () => intentarJugador());

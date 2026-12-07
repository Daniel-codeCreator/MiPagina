window.TIEMPO_CARGA_PAGINA_MS ??= 3000;

function crearCargador(titulo, mensaje) {
  const cargador = document.createElement("section");
  cargador.className = "site-loading";
  cargador.setAttribute("role", "status");
  cargador.setAttribute("aria-live", "polite");
  cargador.innerHTML = `<div class="site-loading-card"><i></i><p>${titulo}</p><b>${mensaje}</b></div>`;
  document.body.prepend(cargador);
  document.body.setAttribute("aria-busy", "true");
  document.body.style.overflow = "hidden";
  return cargador;
}

function ocultarCargador(cargador, completar) {
  cargador.classList.add("is-hidden");
  document.body.removeAttribute("aria-busy");
  document.body.style.overflow = "";
  window.setTimeout(() => {
    cargador.remove();
    completar?.();
  }, 250);
}

window.mostrarPantallaCarga = ({
  titulo = "JUEGOS Y MAS FUTBOL",
  mensaje = "Preparando la experiencia...",
  duracion = window.TIEMPO_CARGA_PAGINA_MS,
} = {}) =>
  new Promise((resolve) => {
    const cargador = crearCargador(titulo, mensaje);
    window.setTimeout(() => ocultarCargador(cargador, resolve), duracion);
  });

const cargador = crearCargador(
  "JUEGOS Y MAS FUTBOL",
  "Preparando la experiencia...",
);

window.setTimeout(() => {
  ocultarCargador(cargador);
}, window.TIEMPO_CARGA_PAGINA_MS);

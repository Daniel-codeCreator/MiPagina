window.TIEMPO_CARGA_PAGINA_MS ??= 3000;

const cargador = document.createElement("section");
cargador.className = "site-loading";
cargador.setAttribute("role", "status");
cargador.setAttribute("aria-live", "polite");
cargador.innerHTML = `<div class="site-loading-card"><i></i><p>JUEGOS Y MAS FUTBOL</p><b>Preparando la experiencia...</b></div>`;
document.body.prepend(cargador);
document.body.setAttribute("aria-busy", "true");
document.body.style.overflow = "hidden";

window.setTimeout(() => {
  cargador.classList.add("is-hidden");
  document.body.removeAttribute("aria-busy");
  document.body.style.overflow = "";
  window.setTimeout(() => cargador.remove(), 250);
}, window.TIEMPO_CARGA_PAGINA_MS);

const cargador = document.createElement("section");
cargador.className = "site-loading";
cargador.setAttribute("role", "status");
cargador.setAttribute("aria-live", "polite");
cargador.innerHTML = `<div class="site-loading-card"><i></i><p>JUEGOS Y MAS FUTBOL</p><b>Preparando la experiencia...</b></div>`;
document.body.prepend(cargador);
document.body.setAttribute("aria-busy", "true");
document.body.style.overflow = "hidden";

let cargaFinalizada = false;

function ocultarCargador() {
  if (cargaFinalizada) return;
  cargaFinalizada = true;
  cargador.classList.add("is-hidden");
  document.body.removeAttribute("aria-busy");
  document.body.style.overflow = "";
  window.setTimeout(() => cargador.remove(), 250);
}

if (document.readyState === "complete") ocultarCargador();
else window.addEventListener("load", ocultarCargador, { once: true });

// Evita que un recurso externo bloqueado deje la interfaz cubierta para siempre.
window.setTimeout(ocultarCargador, 10000);

(() => {
  const root = document.documentElement;
  const games = [
    "AdivinaJugador",
    "BastaFutbolero",
    "ChampionsLeague",
    "CruciFUT",
    "Futbol11",
    "GridFut",
    "MundialPredict",
    "Mundo11",
    "Quiniela",
    "TatQuiz",
  ];
  const pathParts = decodeURIComponent(window.location.pathname).split("/");
  root.dataset.game = games.find((game) => pathParts.includes(game)) || "portal";

  try {
    root.dataset.portalTheme = localStorage.getItem("portalTheme") || "dark";
  } catch {
    root.dataset.portalTheme = "dark";
  }

  function applyTheme(theme, toggle, label) {
    const light = theme === "light";
    root.dataset.portalTheme = light ? "light" : "dark";
    label.textContent = light ? "Modo oscuro" : "Modo claro";
    toggle.setAttribute(
      "aria-label",
      light ? "Activar modo oscuro" : "Activar modo claro",
    );
    toggle.setAttribute("aria-pressed", String(light));
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", light ? "#edf4f2" : "#05080d");
  }

  function initializeToggle() {
    let toggle = document.getElementById("themeToggle");
    let label = document.getElementById("themeLabel");

    if (!toggle) {
      toggle = document.createElement("button");
      toggle.id = "themeToggle";
      toggle.className = "game-theme-toggle";
      toggle.type = "button";
      toggle.innerHTML =
        '<i aria-hidden="true"></i><span id="themeLabel"></span>';
      document.body.append(toggle);
      label = toggle.querySelector("span");
    }

    applyTheme(root.dataset.portalTheme, toggle, label);
    toggle.addEventListener("click", () => {
      const theme = root.dataset.portalTheme === "light" ? "dark" : "light";
      applyTheme(theme, toggle, label);
      try {
        localStorage.setItem("portalTheme", theme);
      } catch {
        // El selector sigue funcionando si el almacenamiento está bloqueado.
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeToggle, { once: true });
  } else {
    initializeToggle();
  }
})();

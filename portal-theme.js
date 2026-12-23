"use strict";
(() => {
    const root = document.documentElement;
    const games = [
        "AdivinaJugador",
        "AtacaFutbolero",
        "BastaFutbolero",
        "CabezonesFUT",
        "ChampionsLeague",
        "CruciFUT",
        "Futbol11",
        "GridFut",
        "MundialPredict",
        "Mundo11",
        "PenalFUT",
        "ParchisFUT",
        "Quiniela",
        "QuienSoyFutbolero",
        "RachaGol3D",
        "TatQuiz",
    ];
    const pathParts = decodeURIComponent(window.location.pathname).split("/");
    root.dataset.game = games.find((game) => pathParts.includes(game)) ?? "portal";
    const readTheme = () => {
        try {
            return localStorage.getItem("portalTheme") === "light" ? "light" : "dark";
        }
        catch {
            return "dark";
        }
    };
    const applyTheme = (theme, toggle, label) => {
        const light = theme === "light";
        root.dataset.portalTheme = theme;
        label.textContent = light ? "Modo claro" : "Modo oscuro";
        toggle.setAttribute("aria-label", light ? "Activar modo oscuro" : "Activar modo claro");
        toggle.setAttribute("aria-pressed", String(light));
        document
            .querySelector('meta[name="theme-color"]')
            ?.setAttribute("content", light ? "#f2f7ee" : "#050b08");
    };
    const initializeToggle = () => {
        let toggle = document.querySelector("#themeToggle");
        let label = document.querySelector("#themeLabel");
        if (!toggle) {
            toggle = document.createElement("button");
            toggle.id = "themeToggle";
            toggle.className = "game-theme-toggle";
            toggle.type = "button";
            toggle.innerHTML = '<i aria-hidden="true"></i><span id="themeLabel"></span>';
            document.body.append(toggle);
            label = toggle.querySelector("#themeLabel");
        }
        if (!label) {
            label = document.createElement("span");
            label.id = "themeLabel";
            toggle.append(label);
        }
        applyTheme(readTheme(), toggle, label);
        toggle.addEventListener("click", () => {
            const theme = root.dataset.portalTheme === "light" ? "dark" : "light";
            applyTheme(theme, toggle, label);
            try {
                localStorage.setItem("portalTheme", theme);
            }
            catch {
                // El selector sigue funcionando si el almacenamiento esta bloqueado.
            }
        });
    };
    root.dataset.portalTheme = readTheme();
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializeToggle, { once: true });
    }
    else {
        initializeToggle();
    }
})();

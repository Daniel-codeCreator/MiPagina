// Datos contrastados con plantillas y perfiles de clubes al 30 de noviembre de 2026.
const players = [
  {
    name: "Joan García",
    nat: "España",
    club: "Barcelona",
    pos: "Portero",
    age: 25,
    height: 185,
  },
  {
    name: "Pau Cubarsí",
    nat: "España",
    club: "Barcelona",
    pos: "Defensa",
    age: 19,
    height: 184,
  },
  {
    name: "Pedri",
    nat: "España",
    club: "Barcelona",
    pos: "Mediocampista",
    age: 24,
    height: 174,
  },
  {
    name: "Lamine Yamal",
    nat: "España",
    club: "Barcelona",
    pos: "Extremo",
    age: 19,
    height: 180,
  },
  {
    name: "Raphinha",
    nat: "Brasil",
    club: "Barcelona",
    pos: "Extremo",
    age: 29,
    height: 176,
  },
  {
    name: "Thibaut Courtois",
    nat: "Bélgica",
    club: "Real Madrid",
    pos: "Portero",
    age: 34,
    height: 200,
  },
  {
    name: "Dean Huijsen",
    nat: "España",
    club: "Real Madrid",
    pos: "Defensa",
    age: 21,
    height: 197,
  },
  {
    name: "Jude Bellingham",
    nat: "Inglaterra",
    club: "Real Madrid",
    pos: "Mediocampista",
    age: 23,
    height: 186,
  },
  {
    name: "Kylian Mbappé",
    nat: "Francia",
    club: "Real Madrid",
    pos: "Delantero",
    age: 27,
    height: 178,
  },
  {
    name: "Vinícius Júnior",
    nat: "Brasil",
    club: "Real Madrid",
    pos: "Extremo",
    age: 26,
    height: 176,
  },
  {
    name: "Achraf Hakimi",
    nat: "Marruecos",
    club: "PSG",
    pos: "Defensa",
    age: 28,
    height: 181,
  },
  {
    name: "Marquinhos",
    nat: "Brasil",
    club: "PSG",
    pos: "Defensa",
    age: 32,
    height: 183,
  },
  {
    name: "Vitinha",
    nat: "Portugal",
    club: "PSG",
    pos: "Mediocampista",
    age: 26,
    height: 172,
  },
  {
    name: "João Neves",
    nat: "Portugal",
    club: "PSG",
    pos: "Mediocampista",
    age: 22,
    height: 174,
  },
  {
    name: "Ousmane Dembélé",
    nat: "Francia",
    club: "PSG",
    pos: "Extremo",
    age: 29,
    height: 178,
  },
  {
    name: "Gianluigi Donnarumma",
    nat: "Italia",
    club: "Man City",
    pos: "Portero",
    age: 27,
    height: 196,
  },
  {
    name: "Marc Guéhi",
    nat: "Inglaterra",
    club: "Man City",
    pos: "Defensa",
    age: 26,
    height: 182,
  },
  {
    name: "Phil Foden",
    nat: "Inglaterra",
    club: "Man City",
    pos: "Mediocampista",
    age: 26,
    height: 171,
  },
  {
    name: "Jérémy Doku",
    nat: "Bélgica",
    club: "Man City",
    pos: "Extremo",
    age: 24,
    height: 173,
  },
  {
    name: "Erling Haaland",
    nat: "Noruega",
    club: "Man City",
    pos: "Delantero",
    age: 26,
    height: 195,
  },
  {
    name: "Manuel Neuer",
    nat: "Alemania",
    club: "Bayern Munich",
    pos: "Portero",
    age: 40,
    height: 193,
  },
  {
    name: "Dayot Upamecano",
    nat: "Francia",
    club: "Bayern Munich",
    pos: "Defensa",
    age: 28,
    height: 186,
  },
  {
    name: "Joshua Kimmich",
    nat: "Alemania",
    club: "Bayern Munich",
    pos: "Mediocampista",
    age: 31,
    height: 177,
  },
  {
    name: "Jamal Musiala",
    nat: "Alemania",
    club: "Bayern Munich",
    pos: "Mediocampista",
    age: 23,
    height: 184,
  },
  {
    name: "Harry Kane",
    nat: "Inglaterra",
    club: "Bayern Munich",
    pos: "Delantero",
    age: 33,
    height: 188,
  },
  {
    name: "David Raya",
    nat: "España",
    club: "Arsenal",
    pos: "Portero",
    age: 31,
    height: 183,
  },
  {
    name: "William Saliba",
    nat: "Francia",
    club: "Arsenal",
    pos: "Defensa",
    age: 25,
    height: 192,
  },
  {
    name: "Declan Rice",
    nat: "Inglaterra",
    club: "Arsenal",
    pos: "Mediocampista",
    age: 27,
    height: 185,
  },
  {
    name: "Martin Ødegaard",
    nat: "Noruega",
    club: "Arsenal",
    pos: "Mediocampista",
    age: 27,
    height: 178,
  },
  {
    name: "Bukayo Saka",
    nat: "Inglaterra",
    club: "Arsenal",
    pos: "Extremo",
    age: 25,
    height: 178,
  },
  {
    name: "Alisson",
    nat: "Brasil",
    club: "Liverpool",
    pos: "Portero",
    age: 34,
    height: 193,
  },
  {
    name: "Virgil van Dijk",
    nat: "Países Bajos",
    club: "Liverpool",
    pos: "Defensa",
    age: 35,
    height: 195,
  },
  {
    name: "Florian Wirtz",
    nat: "Alemania",
    club: "Liverpool",
    pos: "Mediocampista",
    age: 23,
    height: 177,
  },
  {
    name: "Alexander Isak",
    nat: "Suecia",
    club: "Liverpool",
    pos: "Delantero",
    age: 27,
    height: 192,
  },
  {
    name: "Bruno Fernandes",
    nat: "Portugal",
    club: "Manchester United",
    pos: "Mediocampista",
    age: 32,
    height: 179,
  },
  {
    name: "Bryan Mbeumo",
    nat: "Camerún",
    club: "Manchester United",
    pos: "Extremo",
    age: 27,
    height: 171,
  },
  {
    name: "Matheus Cunha",
    nat: "Brasil",
    club: "Manchester United",
    pos: "Delantero",
    age: 27,
    height: 183,
  },
  {
    name: "Matthijs de Ligt",
    nat: "Países Bajos",
    club: "Manchester United",
    pos: "Defensa",
    age: 27,
    height: 189,
  },
  {
    name: "Cole Palmer",
    nat: "Inglaterra",
    club: "Chelsea",
    pos: "Mediocampista",
    age: 24,
    height: 189,
  },
  {
    name: "Moisés Caicedo",
    nat: "Ecuador",
    club: "Chelsea",
    pos: "Mediocampista",
    age: 25,
    height: 178,
  },
  {
    name: "João Pedro",
    nat: "Brasil",
    club: "Chelsea",
    pos: "Delantero",
    age: 25,
    height: 182,
  },
  {
    name: "Reece James",
    nat: "Inglaterra",
    club: "Chelsea",
    pos: "Defensa",
    age: 26,
    height: 182,
  },
  {
    name: "Bremer",
    nat: "Brasil",
    club: "Juventus",
    pos: "Defensa",
    age: 29,
    height: 188,
  },
  {
    name: "Manuel Locatelli",
    nat: "Italia",
    club: "Juventus",
    pos: "Mediocampista",
    age: 28,
    height: 185,
  },
  {
    name: "Khéphren Thuram",
    nat: "Francia",
    club: "Juventus",
    pos: "Mediocampista",
    age: 25,
    height: 192,
  },
  {
    name: "Kenan Yıldız",
    nat: "Turquía",
    club: "Juventus",
    pos: "Extremo",
    age: 21,
    height: 185,
  },
  {
    name: "Randal Kolo Muani",
    nat: "Francia",
    club: "Juventus",
    pos: "Delantero",
    age: 27,
    height: 187,
  },
  {
    name: "Alessandro Bastoni",
    nat: "Italia",
    club: "Inter",
    pos: "Defensa",
    age: 27,
    height: 190,
  },
  {
    name: "Nicolò Barella",
    nat: "Italia",
    club: "Inter",
    pos: "Mediocampista",
    age: 29,
    height: 172,
  },
  {
    name: "Lautaro Martínez",
    nat: "Argentina",
    club: "Inter",
    pos: "Delantero",
    age: 29,
    height: 174,
  },
  {
    name: "Marcus Thuram",
    nat: "Francia",
    club: "Inter",
    pos: "Delantero",
    age: 29,
    height: 192,
  },
  {
    name: "Mike Maignan",
    nat: "Francia",
    club: "AC Milan",
    pos: "Portero",
    age: 31,
    height: 191,
  },
  {
    name: "Adrien Rabiot",
    nat: "Francia",
    club: "AC Milan",
    pos: "Mediocampista",
    age: 31,
    height: 188,
  },
  {
    name: "Christian Pulisic",
    nat: "Estados Unidos",
    club: "AC Milan",
    pos: "Extremo",
    age: 28,
    height: 178,
  },
  {
    name: "Gonçalo Ramos",
    nat: "Portugal",
    club: "AC Milan",
    pos: "Delantero",
    age: 25,
    height: 185,
  },
  {
    name: "Kevin De Bruyne",
    nat: "Bélgica",
    club: "Napoli",
    pos: "Mediocampista",
    age: 35,
    height: 181,
  },
  {
    name: "Scott McTominay",
    nat: "Escocia",
    club: "Napoli",
    pos: "Mediocampista",
    age: 29,
    height: 193,
  },
  {
    name: "Rasmus Højlund",
    nat: "Dinamarca",
    club: "Napoli",
    pos: "Delantero",
    age: 23,
    height: 191,
  },
  {
    name: "Stanislav Lobotka",
    nat: "Eslovaquia",
    club: "Napoli",
    pos: "Mediocampista",
    age: 32,
    height: 170,
  },
  {
    name: "Giovanni Di Lorenzo",
    nat: "Italia",
    club: "Napoli",
    pos: "Defensa",
    age: 33,
    height: 183,
  },
  {
    name: "Lionel Messi",
    nat: "Argentina",
    club: "Inter Miami",
    pos: "Extremo",
    age: 39,
    height: 170,
  },
  {
    name: "Rodrigo De Paul",
    nat: "Argentina",
    club: "Inter Miami",
    pos: "Mediocampista",
    age: 32,
    height: 180,
  },
  {
    name: "Cristiano Ronaldo",
    nat: "Portugal",
    club: "Al Nassr",
    pos: "Delantero",
    age: 41,
    height: 187,
  },
  {
    name: "Sadio Mané",
    nat: "Senegal",
    club: "Al Nassr",
    pos: "Extremo",
    age: 34,
    height: 175,
  },
  {
    name: "Jan Oblak",
    nat: "Eslovenia",
    club: "Atlético de Madrid",
    pos: "Portero",
    age: 33,
    height: 188,
  },
  {
    name: "Julián Álvarez",
    nat: "Argentina",
    club: "Atlético de Madrid",
    pos: "Delantero",
    age: 26,
    height: 170,
  },
  {
    name: "Álex Baena",
    nat: "España",
    club: "Atlético de Madrid",
    pos: "Extremo",
    age: 25,
    height: 174,
  },
  {
    name: "Nico Williams",
    nat: "España",
    club: "Athletic Club",
    pos: "Extremo",
    age: 24,
    height: 181,
  },
  {
    name: "Iñaki Williams",
    nat: "Ghana",
    club: "Athletic Club",
    pos: "Delantero",
    age: 32,
    height: 186,
  },
  {
    name: "Oihan Sancet",
    nat: "España",
    club: "Athletic Club",
    pos: "Mediocampista",
    age: 26,
    height: 187,
  },
  {
    name: "Gregor Kobel",
    nat: "Suiza",
    club: "Dortmund",
    pos: "Portero",
    age: 28,
    height: 195,
  },
  {
    name: "Nico Schlotterbeck",
    nat: "Alemania",
    club: "Dortmund",
    pos: "Defensa",
    age: 26,
    height: 191,
  },
  {
    name: "Serhou Guirassy",
    nat: "Guinea",
    club: "Dortmund",
    pos: "Delantero",
    age: 30,
    height: 187,
  },
  {
    name: "Moussa Diaby",
    nat: "Francia",
    club: "Leverkusen",
    pos: "Extremo",
    age: 27,
    height: 170,
  },
  {
    name: "Patrik Schick",
    nat: "Chequia",
    club: "Leverkusen",
    pos: "Delantero",
    age: 30,
    height: 191,
  },
  {
    name: "Gonçalo Inácio",
    nat: "Portugal",
    club: "Sporting CP",
    pos: "Defensa",
    age: 25,
    height: 186,
  },
  {
    name: "Luis Suárez",
    nat: "Colombia",
    club: "Sporting CP",
    pos: "Delantero",
    age: 28,
    height: 185,
  },
  {
    name: "Fotis Ioannidis",
    nat: "Grecia",
    club: "Sporting CP",
    pos: "Delantero",
    age: 26,
    height: 187,
  },
  {
    name: "Anatoliy Trubin",
    nat: "Ucrania",
    club: "Benfica",
    pos: "Portero",
    age: 25,
    height: 199,
  },
  {
    name: "Vangelis Pavlidis",
    nat: "Grecia",
    club: "Benfica",
    pos: "Delantero",
    age: 28,
    height: 186,
  },
  {
    name: "Georgiy Sudakov",
    nat: "Ucrania",
    club: "Benfica",
    pos: "Mediocampista",
    age: 24,
    height: 177,
  },
  {
    name: "Harvey Barnes",
    nat: "Inglaterra",
    club: "Newcastle",
    pos: "Extremo",
    age: 28,
    height: 174,
  },
  {
    name: "Anthony Elanga",
    nat: "Suecia",
    club: "Newcastle",
    pos: "Extremo",
    age: 24,
    height: 178,
  },
  {
    name: "Joelinton",
    nat: "Brasil",
    club: "Newcastle",
    pos: "Mediocampista",
    age: 30,
    height: 186,
  },
  {
    name: "Sandro Tonali",
    nat: "Italia",
    club: "Tottenham",
    pos: "Mediocampista",
    age: 26,
    height: 181,
  },
  {
    name: "Micky van de Ven",
    nat: "Países Bajos",
    club: "Tottenham",
    pos: "Defensa",
    age: 25,
    height: 193,
  },
  {
    name: "Mohammed Kudus",
    nat: "Ghana",
    club: "Tottenham",
    pos: "Extremo",
    age: 26,
    height: 177,
  },
  {
    name: "Boubacar Kamara",
    nat: "Francia",
    club: "Aston Villa",
    pos: "Mediocampista",
    age: 27,
    height: 178,
  },
  {
    name: "Amadou Onana",
    nat: "Bélgica",
    club: "Aston Villa",
    pos: "Mediocampista",
    age: 25,
    height: 195,
  },
  {
    name: "Nicolas Jackson",
    nat: "Senegal",
    club: "Aston Villa",
    pos: "Delantero",
    age: 25,
    height: 186,
  },
];

const MAX_TRIES = 8;
let target, guesses, gameOver, selectedIdx;

function norm(s) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

// function highlightMatch(name, query) {
//   const nName = norm(name);
//   const nQuery = norm(query);
//   const idx = nName.indexOf(nQuery);
//   if (idx === -1) return name;
//   const before = name.slice(0, idx);
//   const match  = name.slice(idx, idx + query.length);
//   const after  = name.slice(idx + query.length);
//   return `${before}<span class="suggestion-match">${match}</span>${after}`;
// }

function highlightMatch(name, query) {
  return name;
}

function initGame() {
  target = players[Math.floor(Math.random() * players.length)];
  guesses = [];
  gameOver = false;
  selectedIdx = -1;
  document.getElementById("guesses").innerHTML = "";
  document.getElementById("result-banner").innerHTML = "";
  document.getElementById("error-msg").textContent = "";
  document.getElementById("guess-input").value = "";
  document.getElementById("guess-input").disabled = false;
  document.getElementById("guess-btn").disabled = false;
  closeSuggestions();
  updateTries();
}

function updateTries() {
  const el = document.getElementById("tries-left");
  if (gameOver) {
    el.textContent = "";
    return;
  }
  const left = MAX_TRIES - guesses.length;
  el.textContent = `Intentos restantes: ${left}`;
}

function closeSuggestions() {
  const box = document.getElementById("suggestions");
  box.innerHTML = "";
  box.classList.remove("open");
  selectedIdx = -1;
}

function showSuggestions(query) {
  const box = document.getElementById("suggestions");
  if (!query || query.length < 1) {
    closeSuggestions();
    return;
  }
  const nq = norm(query);
  const used = new Set(guesses.map((g) => norm(g.name)));
  const matches = players.filter(
    (p) => norm(p.name).includes(nq) && !used.has(norm(p.name)),
  );
  if (!matches.length) {
    closeSuggestions();
    return;
  }

  box.innerHTML = matches
    .slice(0, 6)
    .map(
      (p, i) =>
        `<div class="suggestion-item" data-idx="${i}" data-name="${p.name}">
        ${p.name}
    </div>`,
    )
    .join("");

  box.querySelectorAll(".suggestion-item").forEach((item) => {
    item.addEventListener("mousedown", (e) => {
      e.preventDefault();
      document.getElementById("guess-input").value = item.dataset.name;
      closeSuggestions();
      submitGuess();
    });
  });

  box.classList.add("open");
  selectedIdx = -1;
}

function navigateSuggestions(dir) {
  const items = document.querySelectorAll(".suggestion-item");
  if (!items.length) return;
  items.forEach((i) => i.classList.remove("active"));
  selectedIdx += dir;
  if (selectedIdx < 0) selectedIdx = items.length - 1;
  if (selectedIdx >= items.length) selectedIdx = 0;
  items[selectedIdx].classList.add("active");
  document.getElementById("guess-input").value =
    items[selectedIdx].dataset.name;
}

function submitGuess() {
  if (gameOver) return;
  const val = document.getElementById("guess-input").value;
  const nv = norm(val);
  const err = document.getElementById("error-msg");

  if (!nv) {
    err.textContent = "Escribe un nombre.";
    return;
  }
  const match = players.find((p) => norm(p.name) === nv);
  if (!match) {
    err.textContent =
      "Jugador no encontrado. Selecciona una sugerencia o escribe el nombre exacto.";
    return;
  }
  if (guesses.find((g) => norm(g.name) === nv)) {
    err.textContent = "Ya intentaste con ese jugador.";
    return;
  }

  err.textContent = "";
  guesses.push(match);
  renderGuess(match);
  document.getElementById("guess-input").value = "";
  closeSuggestions();

  if (match.name === target.name) {
    gameOver = true;
    document.getElementById("guess-input").disabled = true;
    document.getElementById("guess-btn").disabled = true;
    updateTries();
    showResult(true);
    return;
  }
  if (guesses.length >= MAX_TRIES) {
    gameOver = true;
    document.getElementById("guess-input").disabled = true;
    document.getElementById("guess-btn").disabled = true;
    updateTries();
    showResult(false);
    return;
  }
  updateTries();
}

function renderGuess(p) {
  const t = target;
  const ageDiff = p.age - t.age;
  const hDiff = p.height - t.height;

  const ageHint =
    ageDiff === 0 ? "correct" : Math.abs(ageDiff) <= 3 ? "close" : "wrong";
  const hHint =
    hDiff === 0 ? "correct" : Math.abs(hDiff) <= 4 ? "close" : "wrong";
  const ageArrow = ageDiff === 0 ? "" : ageDiff > 0 ? "↓" : "↑";
  const hArrow = hDiff === 0 ? "" : hDiff > 0 ? "↓" : "↑";

  function cell(val, hint, arrow = "") {
    return `<div class="cell ${hint}">${val}${arrow ? `<span class="arrow">${arrow}</span>` : ""}</div>`;
  }

  const row = `<div class="guess-row">
    ${cell(p.name, p.name === t.name ? "correct" : "wrong")}
    ${cell(p.nat, p.nat === t.nat ? "correct" : "wrong")}
    ${cell(p.club, p.club === t.club ? "correct" : "wrong")}
    ${cell(p.pos, p.pos === t.pos ? "correct" : "wrong")}
    ${cell(p.age, ageHint, ageArrow)}
    ${cell(p.height + " cm", hHint, hArrow)}
  </div>`;

  document.getElementById("guesses").innerHTML += row;
}

function showResult(won) {
  const banner = document.getElementById("result-banner");
  if (won) {
    banner.innerHTML = `
      <div class="banner win">
        <p>¡Lo adivinaste! Era ${target.name}</p>
        <span>En ${guesses.length} intento${guesses.length > 1 ? "s" : ""}</span>
        <br><button class="new-btn" onclick="initGame()">Nuevo juego</button>
      </div>`;
  } else {
    banner.innerHTML = `
      <div class="banner lose">
        <p>Era: ${target.name}</p>
        <span>${target.club} · ${target.nat} · ${target.pos} · ${target.age} años · ${target.height} cm</span>
        <br><button class="new-btn" onclick="initGame()">Intentar de nuevo</button>
      </div>`;
  }
}

/* Events */
const input = document.getElementById("guess-input");
const btn = document.getElementById("guess-btn");

input.addEventListener("input", () => showSuggestions(input.value));

input.addEventListener("keydown", (e) => {
  const box = document.getElementById("suggestions");
  if (box.classList.contains("open")) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      navigateSuggestions(1);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      navigateSuggestions(-1);
      return;
    }
    if (e.key === "Escape") {
      closeSuggestions();
      return;
    }

    if (e.key == "Enter") {
      e.preventDefault();

      const items = document.querySelectorAll(".suggestion-item");

      //si hay una sugerencia seleccionada con las flechas en las etiquetas
      if (selectedIdx >= 0 && items[selectedIdx]) {
        input.value = items[selectedIdx].dataset.name;
      }
      //si no hay seleccionada pero si existen sugerencias, tomar autamticamente la primera
      else if (items.length > 0) {
        input.value = items[0].dataset.name;
      }

      submitGuess();
      return;
    }

    submitGuess();
    return;
  } else {
    if (e.key === "Enter") submitGuess();
  }
});

input.addEventListener("blur", () => setTimeout(closeSuggestions, 150));

btn.addEventListener("click", submitGuess);

initGame();

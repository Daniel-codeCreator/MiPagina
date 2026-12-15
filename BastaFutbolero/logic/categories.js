import { obtenerClub } from "./clubs.js?v=1";

export const TEMATICAS = {
  futbol: {
    nombre: "Fútbol",
    icono: "⚽",
    categorias: ["Jugador", "País", "Club", "Estadio", "Entrenador"],
  },
  clasico: {
    nombre: "Clásico",
    icono: "✏️",
    categorias: [
      "Nombre",
      "Fruta",
      "País",
      "Color",
      "Animal",
      "Cosa",
      "Comida",
    ],
  },
};

export const CATEGORIAS_CLUBES = [
  "Máxima leyenda",
  "Mejor jugador actual",
  "Máximo goleador histórico",
  "Jugador con más títulos",
  "Fichaje más caro",
  "DT más exitoso",
];

export const LETRAS = "ABCDEFGHILMNOPRSTUV".split("");

export function elegirLetra(anterior = "") {
  const disponibles = LETRAS.filter((letra) => letra !== anterior);
  return disponibles[Math.floor(Math.random() * disponibles.length)];
}

export function normalizarRespuesta(valor = "") {
  return valor
    .trim()
    .toLocaleUpperCase("es")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function modoDeSala(room) {
  return room?.mode === "clubs" ? "clubs" : "letters";
}

export function categoriasDeSala(room) {
  if (modoDeSala(room) === "clubs") return CATEGORIAS_CLUBES;
  return (TEMATICAS[room?.theme] || TEMATICAS.futbol).categorias;
}

export function contextoDeRonda(room) {
  if (modoDeSala(room) === "clubs") {
    const club = obtenerClub(room?.clubId);
    return {
      label: "CLUB",
      value: club?.nombre || "Club por definir",
      marker: club?.codigo || "FC",
      placeholder: "Escribe un nombre",
    };
  }
  const letter = room?.letter || "—";
  return {
    label: "LETRA",
    value: letter,
    marker: letter,
    placeholder: `Empieza con ${letter}`,
  };
}

export function respuestaElegible(room, valor = "") {
  const normalized = normalizarRespuesta(valor);
  if (!normalized) return false;
  return modoDeSala(room) === "clubs"
    ? true
    : normalized.startsWith(room?.letter || "");
}

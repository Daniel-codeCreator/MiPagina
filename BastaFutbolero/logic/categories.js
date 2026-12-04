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

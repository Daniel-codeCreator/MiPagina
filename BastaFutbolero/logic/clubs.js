export const CLUBES = [
  { id: "real-madrid", nombre: "Real Madrid", codigo: "RMA" },
  { id: "barcelona", nombre: "Barcelona", codigo: "FCB" },
  { id: "atletico-madrid", nombre: "Atlético de Madrid", codigo: "ATM" },
  { id: "manchester-united", nombre: "Manchester United", codigo: "MUN" },
  { id: "liverpool", nombre: "Liverpool", codigo: "LFC" },
  { id: "arsenal", nombre: "Arsenal", codigo: "ARS" },
  { id: "manchester-city", nombre: "Manchester City", codigo: "MCI" },
  { id: "chelsea", nombre: "Chelsea", codigo: "CHE" },
  { id: "bayern-munich", nombre: "Bayern Múnich", codigo: "FCB" },
  { id: "borussia-dortmund", nombre: "Borussia Dortmund", codigo: "BVB" },
  { id: "juventus", nombre: "Juventus", codigo: "JUV" },
  { id: "ac-milan", nombre: "AC Milan", codigo: "MIL" },
  { id: "inter-milan", nombre: "Inter de Milán", codigo: "INT" },
  { id: "psg", nombre: "Paris Saint-Germain", codigo: "PSG" },
  { id: "ajax", nombre: "Ajax", codigo: "AJA" },
  { id: "boca-juniors", nombre: "Boca Juniors", codigo: "BOC" },
  { id: "river-plate", nombre: "River Plate", codigo: "RIV" },
  { id: "municipal", nombre: "Municipal", codigo: "MUN" },
  { id: "comunicaciones", nombre: "Comunicaciones", codigo: "COM" },
  { id: "xelaju", nombre: "Xelajú MC", codigo: "XEL" },
];

export function obtenerClub(id = "") {
  return CLUBES.find((club) => club.id === id) || null;
}

export function elegirClub(anterior = "") {
  const disponibles = CLUBES.filter((club) => club.id !== anterior);
  return disponibles[Math.floor(Math.random() * disponibles.length)];
}

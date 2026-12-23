export type ClubId =
  | "barcelona"
  | "bayern"
  | "psg"
  | "man-city"
  | "madrid"
  | "liverpool"
  | "arsenal"
  | "atletico";

export interface ClubEliminatoria {
  id: ClubId;
  nombre: string;
  corto: string;
  colores: [string, string, string];
  fuerza: number;
}

export type RondaEliminatoria = "Cuartos de final" | "Semifinal" | "Final";
export type ResultadoEliminatoria = "avanza" | "eliminado" | "campeon";

export const CLUBES_ELIMINATORIA: readonly ClubEliminatoria[] = [
  { id: "barcelona", nombre: "Barcelona", corto: "BAR", colores: ["#a50044", "#004d98", "#f8d447"], fuerza: 91 },
  { id: "bayern", nombre: "Bayern", corto: "BAY", colores: ["#dc052d", "#ffffff", "#171f4b"], fuerza: 90 },
  { id: "psg", nombre: "PSG", corto: "PSG", colores: ["#071c4c", "#da291c", "#ffffff"], fuerza: 89 },
  { id: "man-city", nombre: "Manchester City", corto: "MCI", colores: ["#6cabdd", "#ffffff", "#1c2c5b"], fuerza: 90 },
  { id: "madrid", nombre: "Real Madrid", corto: "RMA", colores: ["#f8f8f8", "#d9b45d", "#182b59"], fuerza: 93 },
  { id: "liverpool", nombre: "Liverpool", corto: "LIV", colores: ["#c8102e", "#ffffff", "#00b2a9"], fuerza: 89 },
  { id: "arsenal", nombre: "Arsenal", corto: "ARS", colores: ["#ef0107", "#ffffff", "#063672"], fuerza: 88 },
  { id: "atletico", nombre: "Atlético", corto: "ATM", colores: ["#cb3524", "#ffffff", "#272e61"], fuerza: 87 },
] as const;

const ORDEN = CLUBES_ELIMINATORIA.map((club) => club.id);
const RONDAS: readonly RondaEliminatoria[] = ["Cuartos de final", "Semifinal", "Final"];

export function obtenerClub(id: ClubId): ClubEliminatoria {
  const club = CLUBES_ELIMINATORIA.find((opcion) => opcion.id === id);
  if (!club) throw new Error(`Club desconocido: ${id}`);
  return club;
}

function semillaClub(id: ClubId, ronda: number): number {
  return Array.from(id).reduce((total, letra) => total + letra.charCodeAt(0), ronda * 37);
}

function simularGanador(a: ClubId, b: ClubId, ronda: number): ClubId {
  const clubA = obtenerClub(a);
  const clubB = obtenerClub(b);
  const variacionA = semillaClub(a, ronda) % 13;
  const variacionB = semillaClub(b, ronda + 1) % 13;
  return clubA.fuerza + variacionA >= clubB.fuerza + variacionB ? a : b;
}

export class LogicEliminatoria {
  readonly clubJugador: ClubEliminatoria;
  private indiceRonda = 0;
  private finalizada = false;

  constructor(clubJugadorId: ClubId) {
    this.clubJugador = obtenerClub(clubJugadorId);
  }

  get ronda(): RondaEliminatoria {
    return RONDAS[this.indiceRonda];
  }

  get rival(): ClubEliminatoria {
    return obtenerClub(this.rivalId());
  }

  registrarResultado(golesJugador: number, golesRival: number): ResultadoEliminatoria {
    if (this.finalizada) throw new Error("La eliminatoria ya terminó.");
    if (golesJugador === golesRival) throw new Error("Una eliminatoria no puede terminar empatada.");
    if (golesJugador < golesRival) {
      this.finalizada = true;
      return "eliminado";
    }
    if (this.indiceRonda === 2) {
      this.finalizada = true;
      return "campeon";
    }
    this.indiceRonda += 1;
    return "avanza";
  }

  private ganadorPareja(indicePareja: number): ClubId {
    const a = ORDEN[indicePareja * 2];
    const b = ORDEN[indicePareja * 2 + 1];
    if (a === this.clubJugador.id || b === this.clubJugador.id) return this.clubJugador.id;
    return simularGanador(a, b, 0);
  }

  private rivalId(): ClubId {
    const indiceClub = ORDEN.indexOf(this.clubJugador.id);
    const parejaJugador = Math.floor(indiceClub / 2);
    if (this.indiceRonda === 0) return ORDEN[indiceClub % 2 === 0 ? indiceClub + 1 : indiceClub - 1];
    if (this.indiceRonda === 1) {
      const parejaRival = parejaJugador % 2 === 0 ? parejaJugador + 1 : parejaJugador - 1;
      return this.ganadorPareja(parejaRival);
    }
    const parejasOpuestas = parejaJugador < 2 ? [2, 3] : [0, 1];
    const semifinalistaA = this.ganadorPareja(parejasOpuestas[0]);
    const semifinalistaB = this.ganadorPareja(parejasOpuestas[1]);
    return simularGanador(semifinalistaA, semifinalistaB, 1);
  }
}

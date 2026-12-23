export const CLUBES_ELIMINATORIA = [
    { id: "barcelona", nombre: "Barcelona", corto: "BAR", colores: ["#a50044", "#004d98", "#f8d447"], fuerza: 91 },
    { id: "bayern", nombre: "Bayern", corto: "BAY", colores: ["#dc052d", "#ffffff", "#171f4b"], fuerza: 90 },
    { id: "psg", nombre: "PSG", corto: "PSG", colores: ["#071c4c", "#da291c", "#ffffff"], fuerza: 89 },
    { id: "man-city", nombre: "Manchester City", corto: "MCI", colores: ["#6cabdd", "#ffffff", "#1c2c5b"], fuerza: 90 },
    { id: "madrid", nombre: "Real Madrid", corto: "RMA", colores: ["#f8f8f8", "#d9b45d", "#182b59"], fuerza: 93 },
    { id: "liverpool", nombre: "Liverpool", corto: "LIV", colores: ["#c8102e", "#ffffff", "#00b2a9"], fuerza: 89 },
    { id: "arsenal", nombre: "Arsenal", corto: "ARS", colores: ["#ef0107", "#ffffff", "#063672"], fuerza: 88 },
    { id: "atletico", nombre: "Atlético", corto: "ATM", colores: ["#cb3524", "#ffffff", "#272e61"], fuerza: 87 },
];
const ORDEN = CLUBES_ELIMINATORIA.map((club) => club.id);
const RONDAS = ["Cuartos de final", "Semifinal", "Final"];
export function obtenerClub(id) {
    const club = CLUBES_ELIMINATORIA.find((opcion) => opcion.id === id);
    if (!club)
        throw new Error(`Club desconocido: ${id}`);
    return club;
}
function semillaClub(id, ronda) {
    return Array.from(id).reduce((total, letra) => total + letra.charCodeAt(0), ronda * 37);
}
function simularGanador(a, b, ronda) {
    const clubA = obtenerClub(a);
    const clubB = obtenerClub(b);
    const variacionA = semillaClub(a, ronda) % 13;
    const variacionB = semillaClub(b, ronda + 1) % 13;
    return clubA.fuerza + variacionA >= clubB.fuerza + variacionB ? a : b;
}
export class LogicEliminatoria {
    constructor(clubJugadorId) {
        this.indiceRonda = 0;
        this.finalizada = false;
        this.clubJugador = obtenerClub(clubJugadorId);
    }
    get ronda() {
        return RONDAS[this.indiceRonda];
    }
    get rival() {
        return obtenerClub(this.rivalId());
    }
    registrarResultado(golesJugador, golesRival) {
        if (this.finalizada)
            throw new Error("La eliminatoria ya terminó.");
        if (golesJugador === golesRival)
            throw new Error("Una eliminatoria no puede terminar empatada.");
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
    ganadorPareja(indicePareja) {
        const a = ORDEN[indicePareja * 2];
        const b = ORDEN[indicePareja * 2 + 1];
        if (a === this.clubJugador.id || b === this.clubJugador.id)
            return this.clubJugador.id;
        return simularGanador(a, b, 0);
    }
    rivalId() {
        const indiceClub = ORDEN.indexOf(this.clubJugador.id);
        const parejaJugador = Math.floor(indiceClub / 2);
        if (this.indiceRonda === 0)
            return ORDEN[indiceClub % 2 === 0 ? indiceClub + 1 : indiceClub - 1];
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

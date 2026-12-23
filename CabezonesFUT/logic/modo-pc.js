import { entradaVacia, CANCHA } from "./motor.js?v=12";

export function crearControladorPC(dificultad = "pro") {
  let esperaSalto = 0;
  let esperaPatada = 0;
  let esperaDecision = 0;
  let ultimaEntrada = entradaVacia();
  const reaccion = dificultad === "facil" ? 72 : dificultad === "elite" ? 36 : 54;
  const anticipacion = dificultad === "elite" ? 1.5 : 0;
  const intervaloDecision = dificultad === "facil" ? 22 : dificultad === "elite" ? 10 : 15;
  const factorVelocidad = dificultad === "facil" ? 0.22 : dificultad === "elite" ? 0.45 : 0.32;
  const factorSalto = dificultad === "facil" ? 0.68 : dificultad === "elite" ? 0.9 : 0.78;
  const probabilidadDuda = dificultad === "facil" ? 0.28 : dificultad === "elite" ? 0.08 : 0.16;

  return {
    actualizar(partida) {
      esperaSalto -= 1;
      esperaPatada -= 1;
      if (esperaDecision > 0) {
        esperaDecision -= 1;
        return { ...ultimaEntrada };
      }
      esperaDecision = intervaloDecision;
      const entrada = entradaVacia();
      entrada.factorVelocidad = factorVelocidad;
      entrada.factorSalto = factorSalto;
      if (Math.random() < probabilidadDuda) {
        ultimaEntrada = entrada;
        return { ...ultimaEntrada };
      }
      const jugador = partida.jugadores.away;
      const balon = partida.balon;
      const balonPrevisto = balon.x + balon.vx * anticipacion;
      const objetivoX = Math.max(105, Math.min(CANCHA.ancho - 58, balonPrevisto + 58));
      const error = objetivoX - jugador.x;

      if (Math.abs(error) > reaccion) {
        entrada.izquierda = error < 0;
        entrada.derecha = error > 0;
      }

      const distanciaFrontal = jugador.x - balon.x;
      const distanciaX = Math.abs(distanciaFrontal);
      const balonAlto = balon.y < jugador.y + 14;
      if (esperaSalto <= 0 && distanciaX < 135 && balonAlto) {
        entrada.salto = true;
        esperaSalto = dificultad === "elite" ? 48 : dificultad === "facil" ? 92 : 68;
      }
      const balonEnfrente = distanciaFrontal > 4 && distanciaFrontal < 112;
      if (esperaPatada <= 0 && balonEnfrente && balon.y > jugador.y - 42) {
        entrada.patada = true;
        esperaPatada = dificultad === "facil" ? 78 : dificultad === "elite" ? 42 : 58;
      }
      ultimaEntrada = entrada;
      return { ...ultimaEntrada };
    },
  };
}

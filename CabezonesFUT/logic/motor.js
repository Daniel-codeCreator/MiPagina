export const CANCHA = {
  ancho: 960,
  alto: 540,
  suelo: 468,
  techoPorteria: 286,
  fondoPorteria: 72,
};

const RADIO_BALON = 16;
const RADIO_CABEZA = 38;
const PASO_MS = 1000 / 60;
const TIEMPO_BALON_ATASCADO_PREDETERMINADO_MS = 3000;

function crearBalonCentral() {
  return {
    x: CANCHA.ancho / 2,
    y: 205,
    vx: 0,
    vy: 0,
    giro: 0,
    tiempoAtascadoMs: 0,
    tiempoSobrePorteriaMs: 0,
  };
}

function tiempoMaximoAtascoMs() {
  const configurado = Number(globalThis.CABEZONESFUT_TIEMPO_BALON_ATASCADO_MS);
  return Number.isFinite(configurado) && configurado >= 500
    ? configurado
    : TIEMPO_BALON_ATASCADO_PREDETERMINADO_MS;
}

export function entradaVacia() {
  return { izquierda: false, derecha: false, salto: false, patada: false };
}

function crearJugador(lado) {
  return {
    lado,
    x: lado === "home" ? 260 : 700,
    y: CANCHA.suelo - 91,
    vx: 0,
    vy: 0,
    direccion: lado === "home" ? 1 : -1,
    enSuelo: true,
    patada: 0,
    bloqueoPatada: 0,
    golpeoAplicado: false,
  };
}

export function crearPartida(duracionSegundos, opciones = {}) {
  return {
    estado: "playing",
    tiempoMs: Math.max(10, duracionSegundos) * 1000,
    marcador: { home: 0, away: 0 },
    jugadores: { home: crearJugador("home"), away: crearJugador("away") },
    balon: crearBalonCentral(),
    pausaGolMs: 0,
    ultimoGol: null,
    fotograma: 0,
    muerteSubita: Boolean(opciones.eliminatoria),
    finalizarTrasGol: false,
  };
}

function reiniciarSaque(partida) {
  partida.jugadores.home = crearJugador("home");
  partida.jugadores.away = crearJugador("away");
  partida.balon = crearBalonCentral();
  partida.ultimoGol = null;
  partida.finalizarTrasGol = false;
}

function limitar(valor, minimo, maximo) {
  return Math.max(minimo, Math.min(maximo, valor));
}

function actualizarJugador(jugador, entrada) {
  const factorVelocidad = limitar(Number(entrada.factorVelocidad) || 1, 0.15, 1);
  const aceleracion = (jugador.enSuelo ? 0.82 : 0.42) * factorVelocidad;
  if (entrada.izquierda !== entrada.derecha) {
    jugador.vx += entrada.izquierda ? -aceleracion : aceleracion;
    jugador.direccion = entrada.izquierda ? -1 : 1;
  } else {
    jugador.vx *= jugador.enSuelo ? 0.78 : 0.96;
  }
  const velocidadMaxima = 6.8 * factorVelocidad;
  jugador.vx = limitar(jugador.vx, -velocidadMaxima, velocidadMaxima);

  if (entrada.salto && jugador.enSuelo) {
    const factorSalto = limitar(Number(entrada.factorSalto) || 1, 0.55, 1);
    jugador.vy = -11.8 * factorSalto;
    jugador.enSuelo = false;
  }
  jugador.vy += 0.58;
  jugador.x += jugador.vx;
  jugador.y += jugador.vy;
  const limiteLateral = CANCHA.fondoPorteria + RADIO_CABEZA;
  jugador.x = limitar(jugador.x, limiteLateral, CANCHA.ancho - limiteLateral);

  const ySuelo = CANCHA.suelo - 91;
  if (jugador.y >= ySuelo) {
    jugador.y = ySuelo;
    jugador.vy = 0;
    jugador.enSuelo = true;
  }

  if (jugador.bloqueoPatada > 0) jugador.bloqueoPatada -= 1;
  if (entrada.patada && jugador.bloqueoPatada <= 0) {
    jugador.patada = 12;
    jugador.bloqueoPatada = 24;
    jugador.golpeoAplicado = false;
  } else if (jugador.patada > 0) {
    jugador.patada -= 1;
  }
}

function separarCirculos(balon, centroX, centroY, radio, impulsoX, impulsoY) {
  const dx = balon.x - centroX;
  const dy = balon.y - centroY;
  const distancia = Math.hypot(dx, dy) || 0.001;
  const penetracion = RADIO_BALON + radio - distancia;
  if (penetracion <= 0) return false;
  const nx = dx / distancia;
  const ny = dy / distancia;
  balon.x += nx * penetracion;
  balon.y += ny * penetracion;
  const velocidadNormal = balon.vx * nx + balon.vy * ny;
  if (velocidadNormal < 1.5) {
    balon.vx += nx * (2.4 - velocidadNormal) + impulsoX;
    balon.vy += ny * (2.4 - velocidadNormal) + impulsoY;
  }
  return true;
}

function colisionarJugadorBalon(jugador, balon) {
  separarCirculos(balon, jugador.x, jugador.y, RADIO_CABEZA, jugador.vx * 0.34, jugador.vy * 0.3);

  const progresoPatada = jugador.patada > 0 ? Math.sin((jugador.patada / 12) * Math.PI) : 0;
  const pieX = jugador.x + jugador.direccion * (25 + progresoPatada * 42);
  const pieY = jugador.y + 76 - progresoPatada * 18;
  separarCirculos(balon, pieX, pieY, 18, 0, 0);

  const distanciaFrontal = (balon.x - jugador.x) * jugador.direccion;
  const distanciaVertical = Math.abs(balon.y - (jugador.y + 63));
  const dentroDelGolpe = distanciaFrontal > 5 && distanciaFrontal < 108 && distanciaVertical < 72;
  if (!jugador.golpeoAplicado && progresoPatada > 0.2 && dentroDelGolpe) {
    jugador.golpeoAplicado = true;
    balon.vx = jugador.direccion * (10.8 + progresoPatada * 4.5) + jugador.vx * 0.35;
    balon.vy = Math.min(balon.vy, -4.8 - progresoPatada * 3.8);
    balon.x += jugador.direccion * 8;
  }
}

function colisionarPoste(balon, x, y) {
  separarCirculos(balon, x, y, 8, 0, 0);
}

function colisionarLarguero(balon, xMinimo, xMaximo, yAnterior) {
  if (balon.x + RADIO_BALON < xMinimo || balon.x - RADIO_BALON > xMaximo) return;
  const distancia = balon.y - CANCHA.techoPorteria;
  if (Math.abs(distancia) >= RADIO_BALON + 4) return;
  if (yAnterior <= CANCHA.techoPorteria) {
    balon.y = CANCHA.techoPorteria - RADIO_BALON - 4;
    balon.vy = -Math.abs(balon.vy) * 0.78;
  } else {
    balon.y = CANCHA.techoPorteria + RADIO_BALON + 4;
    balon.vy = Math.abs(balon.vy) * 0.78;
  }
}

function actualizarBalon(partida, deltaMs) {
  const balon = partida.balon;
  const xInicial = balon.x;
  const yInicial = balon.y;
  const subpasos = 4;
  for (let subpaso = 0; subpaso < subpasos && partida.pausaGolMs === 0; subpaso += 1) {
    const xAnterior = balon.x;
    const yAnterior = balon.y;
    balon.vy += 0.43 / subpasos;
    balon.vx *= Math.pow(0.995, 1 / subpasos);
    balon.vy *= Math.pow(0.997, 1 / subpasos);
    balon.x += balon.vx / subpasos;
    balon.y += balon.vy / subpasos;
    balon.giro += balon.vx * 0.025 / subpasos;

    if (balon.y < RADIO_BALON) {
      balon.y = RADIO_BALON;
      balon.vy = Math.abs(balon.vy) * 0.82;
    }
    if (balon.y > CANCHA.suelo - RADIO_BALON) {
      balon.y = CANCHA.suelo - RADIO_BALON;
      balon.vy = -Math.abs(balon.vy) * 0.72;
      balon.vx *= Math.pow(0.92, 1 / subpasos);
      if (Math.abs(balon.vy) < 1.2) balon.vy = 0;
    }

    colisionarLarguero(balon, 0, CANCHA.fondoPorteria, yAnterior);
    colisionarLarguero(balon, CANCHA.ancho - CANCHA.fondoPorteria, CANCHA.ancho, yAnterior);
    colisionarPoste(balon, CANCHA.fondoPorteria, CANCHA.techoPorteria);
    colisionarPoste(balon, CANCHA.ancho - CANCHA.fondoPorteria, CANCHA.techoPorteria);

    if (balon.x < RADIO_BALON && balon.y < CANCHA.techoPorteria) {
      balon.x = RADIO_BALON;
      balon.vx = Math.abs(balon.vx) * 0.82;
    }
    if (balon.x > CANCHA.ancho - RADIO_BALON && balon.y < CANCHA.techoPorteria) {
      balon.x = CANCHA.ancho - RADIO_BALON;
      balon.vx = -Math.abs(balon.vx) * 0.82;
    }

    colisionarJugadorBalon(partida.jugadores.home, balon);
    colisionarJugadorBalon(partida.jugadores.away, balon);

    const balonCompletoBajoElLarguero = balon.y - RADIO_BALON > CANCHA.techoPorteria;
    const cruzoIzquierdaDesdeCancha = xAnterior + RADIO_BALON >= CANCHA.fondoPorteria
      && balon.x + RADIO_BALON < CANCHA.fondoPorteria;
    const cruzoDerechaDesdeCancha = xAnterior - RADIO_BALON <= CANCHA.ancho - CANCHA.fondoPorteria
      && balon.x - RADIO_BALON > CANCHA.ancho - CANCHA.fondoPorteria;
    if (cruzoIzquierdaDesdeCancha && balonCompletoBajoElLarguero) marcarGol(partida, "away");
    if (cruzoDerechaDesdeCancha && balonCompletoBajoElLarguero) marcarGol(partida, "home");
  }

  if (partida.pausaGolMs > 0) return;
  const desplazamiento = Math.hypot(balon.x - xInicial, balon.y - yInicial);
  const sobrePorteria = (balon.x < CANCHA.fondoPorteria + RADIO_BALON * 2
    || balon.x > CANCHA.ancho - CANCHA.fondoPorteria - RADIO_BALON * 2)
    && balon.y < CANCHA.techoPorteria + RADIO_BALON;
  const toleranciaMovimiento = sobrePorteria ? 1.15 : 0.18;
  if (desplazamiento < toleranciaMovimiento) {
    balon.tiempoAtascadoMs = (balon.tiempoAtascadoMs || 0) + deltaMs;
  } else {
    balon.tiempoAtascadoMs = 0;
  }
  if (sobrePorteria) {
    balon.tiempoSobrePorteriaMs = (balon.tiempoSobrePorteriaMs || 0) + deltaMs;
  } else {
    balon.tiempoSobrePorteriaMs = 0;
  }
  const tiempoLimite = tiempoMaximoAtascoMs();
  if (balon.tiempoAtascadoMs >= tiempoLimite || balon.tiempoSobrePorteriaMs >= tiempoLimite) {
    partida.balon = crearBalonCentral();
  }
}

function marcarGol(partida, lado) {
  partida.marcador[lado] += 1;
  partida.ultimoGol = lado;
  partida.pausaGolMs = 1500;
  partida.finalizarTrasGol = Boolean(partida.muerteSubita && partida.tiempoMs === 0);
  partida.balon.vx = 0;
  partida.balon.vy = 0;
}

function separarJugadores(a, b) {
  const dx = b.x - a.x;
  const minimo = 80;
  if (Math.abs(dx) >= minimo) return;
  const direccion = Math.sign(dx) || 1;
  const ajuste = (minimo - Math.abs(dx)) / 2;
  a.x -= direccion * ajuste;
  b.x += direccion * ajuste;
  const limiteLateral = CANCHA.fondoPorteria + RADIO_CABEZA;
  a.x = limitar(a.x, limiteLateral, CANCHA.ancho - limiteLateral);
  b.x = limitar(b.x, limiteLateral, CANCHA.ancho - limiteLateral);
}

export function avanzarPartida(partida, entradas, deltaMs = PASO_MS) {
  if (partida.estado !== "playing") return partida;
  if (partida.pausaGolMs > 0) {
    partida.pausaGolMs = Math.max(0, partida.pausaGolMs - deltaMs);
    if (partida.pausaGolMs === 0) {
      if (partida.finalizarTrasGol) partida.estado = "finished";
      else reiniciarSaque(partida);
    }
    return partida;
  }

  partida.tiempoMs = Math.max(0, partida.tiempoMs - deltaMs);
  if (partida.tiempoMs === 0) {
    const empateEliminatorio = partida.muerteSubita && partida.marcador.home === partida.marcador.away;
    if (!empateEliminatorio) {
      partida.estado = "finished";
      return partida;
    }
  }

  const entradaHome = entradas.home || entradaVacia();
  const entradaAway = entradas.away || entradaVacia();
  if (entradaHome.patada && partida.jugadores.home.bloqueoPatada <= 0 && Math.abs(partida.balon.x - partida.jugadores.home.x) < 125) {
    partida.jugadores.home.direccion = Math.sign(partida.balon.x - partida.jugadores.home.x) || partida.jugadores.home.direccion;
  }
  if (entradaAway.patada && partida.jugadores.away.bloqueoPatada <= 0 && Math.abs(partida.balon.x - partida.jugadores.away.x) < 125) {
    partida.jugadores.away.direccion = Math.sign(partida.balon.x - partida.jugadores.away.x) || partida.jugadores.away.direccion;
  }
  actualizarJugador(partida.jugadores.home, entradaHome);
  actualizarJugador(partida.jugadores.away, entradaAway);
  separarJugadores(partida.jugadores.home, partida.jugadores.away);
  actualizarBalon(partida, deltaMs);
  partida.fotograma += 1;
  return partida;
}

export function copiarPartida(partida) {
  return JSON.parse(JSON.stringify(partida));
}

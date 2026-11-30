const LogicaPredictIA = (() => {
  const clave = "champions_prediccion_ia_v1";
  let estado = {
    resultados: {},
    ganadores: {},
    marcadoresLlaves: {},
    bloqueadasLlaves: {},
  };
  function leerEstado() {
    try {
      return JSON.parse(localStorage.getItem(clave) || "null") || {};
    } catch {
      localStorage.removeItem(clave);
      return {};
    }
  }
  const aleatorio = (media) => {
    let goles = 0,
      probabilidad = Math.exp(-media),
      acumulado = probabilidad,
      numero = Math.random();
    while (numero > acumulado && goles < 6) {
      goles++;
      probabilidad *= media / goles;
      acumulado += probabilidad;
    }
    return goles;
  };
  function cargar() {
    estado = {
      ...estado,
      ...leerEstado(),
    };
    return estado;
  }
  function guardar() {
    localStorage.setItem(clave, JSON.stringify(estado));
  }
  function limpiar() {
    estado = {
      resultados: {},
      ganadores: {},
      marcadoresLlaves: {},
      bloqueadasLlaves: {},
    };
  }
  function reemplazar(nuevoEstado) {
    estado = {
      resultados: {},
      ganadores: {},
      marcadoresLlaves: {},
      bloqueadasLlaves: {},
      ...nuevoEstado,
    };
    guardar();
  }
  function partido(id, fuerzaLocal, fuerzaVisita) {
    estado.resultados[id] = {
      local: aleatorio(Math.max(0.4, 1.35 + (fuerzaVisita - fuerzaLocal) / 28)),
      visita: aleatorio(
        Math.max(0.3, 0.95 + (fuerzaLocal - fuerzaVisita) / 34),
      ),
    };
  }
  function definirLlave(id, local, visita, posiciones) {
    const ganaLocal =
      Math.random() <
      Math.max(
        0.35,
        Math.min(
          0.75,
          0.55 +
            ((posiciones.get(visita) || 36) - (posiciones.get(local) || 36)) /
              90,
        ),
      );
    const ganador = ganaLocal ? local : visita;
    estado.ganadores[id] = ganador;
    estado.marcadoresLlaves[id] = ganaLocal
      ? { h1: 2, a1: 0, h2: 1, a2: 1 }
      : { h1: 0, a1: 2, h2: 1, a2: 1 };
    return ganador;
  }
  function finalizar() {
    guardar();
  }
  function reiniciar() {
    limpiar();
    localStorage.removeItem(clave);
  }
  return {
    cargar,
    limpiar,
    reemplazar,
    partido,
    definirLlave,
    finalizar,
    reiniciar,
  };
})();

const LogicaPredictPropia = (() => {
  const clave = "champions_prediccion_propia_v1";
  let estado = {
    resultados: {},
    ganadores: {},
    marcadoresLlaves: {},
    bloqueadasLlaves: {},
  };
  function cargar() {
    estado = {
      ...estado,
      ...(JSON.parse(localStorage.getItem(clave) || "null") || {}),
    };
    return estado;
  }
  function guardar() {
    localStorage.setItem(clave, JSON.stringify(estado));
  }
  function resultado(id, marcador) {
    estado.resultados[id] = marcador;
    guardar();
  }
  function llave(id, marcador) {
    estado.marcadoresLlaves[id] = marcador;
    guardar();
  }
  function ganador(id, equipo) {
    estado.ganadores[id] = equipo;
    guardar();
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
  function reiniciar() {
    estado = {
      resultados: {},
      ganadores: {},
      marcadoresLlaves: {},
      bloqueadasLlaves: {},
    };
    localStorage.removeItem(clave);
  }
  return { cargar, resultado, llave, ganador, reemplazar, reiniciar };
})();

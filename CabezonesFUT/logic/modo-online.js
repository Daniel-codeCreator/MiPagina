import { entradaVacia } from "./motor.js?v=12";

export function codigoSalaAleatorio() {
  const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => alfabeto[Math.floor(Math.random() * alfabeto.length)]).join("");
}

export function limpiarNombre(valor) {
  return valor.trim().replace(/\s+/g, " ").slice(0, 18) || "Jugador";
}

export async function obtenerServicioOnline() {
  if (!window.CABEZONESFUT_SERVICIO_PROMESA) throw new Error("El servicio online no está disponible.");
  return window.CABEZONESFUT_SERVICIO_PROMESA;
}

export function crearSincronizadorOnline(servicio, codigo, uid) {
  let secuencia = 0;
  let ultimoEnvioEntrada = 0;
  let ultimoEnvioEstado = 0;

  return {
    enviarEntrada(entrada, ahora = performance.now()) {
      if (ahora - ultimoEnvioEntrada < 45) return;
      ultimoEnvioEntrada = ahora;
      secuencia += 1;
      void servicio.publicarEntrada(codigo, uid, {
        ...entrada,
        secuencia,
        enviadoEn: servicio.ahora(),
      }).catch(() => {});
    },
    enviarEstado(partida, ahora = performance.now()) {
      if (ahora - ultimoEnvioEstado < 65) return;
      ultimoEnvioEstado = ahora;
      void servicio.publicarEstado(codigo, {
        partida,
        secuencia: partida.fotograma,
        enviadoEn: servicio.ahora(),
      }).catch(() => {});
    },
    entradaRemota(sala, rivalId) {
      const valor = sala?.inputs?.[rivalId];
      if (!valor) return entradaVacia();
      return {
        izquierda: Boolean(valor.izquierda),
        derecha: Boolean(valor.derecha),
        salto: Boolean(valor.salto),
        patada: Boolean(valor.patada),
      };
    },
  };
}

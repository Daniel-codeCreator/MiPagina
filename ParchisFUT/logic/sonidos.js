const CLAVE_SONIDO = "parchis_fut_sonido";

export function crearSonidos() {
  let activo = true;
  let contexto = null;

  try {
    activo = localStorage.getItem(CLAVE_SONIDO) !== "off";
  } catch {
    // El sonido sigue disponible si el navegador bloquea el almacenamiento.
  }

  function obtenerContexto() {
    if (contexto) return contexto;
    const ConstructorAudio = window.AudioContext || window.webkitAudioContext;
    if (!ConstructorAudio) return null;
    contexto = new ConstructorAudio();
    return contexto;
  }

  function desbloquear() {
    if (!activo) return;
    const audio = obtenerContexto();
    if (audio?.state === "suspended") audio.resume().catch(() => {});
  }

  function tono({ frecuencia, inicio = 0, duracion = 0.08, volumen = 0.05, tipo = "sine" }) {
    if (!activo) return;
    const audio = obtenerContexto();
    if (!audio) return;
    if (audio.state === "suspended") audio.resume().catch(() => {});

    const oscilador = audio.createOscillator();
    const ganancia = audio.createGain();
    const ahora = audio.currentTime + inicio;

    oscilador.type = tipo;
    oscilador.frequency.setValueAtTime(frecuencia, ahora);
    ganancia.gain.setValueAtTime(0.0001, ahora);
    ganancia.gain.exponentialRampToValueAtTime(volumen, ahora + 0.01);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, ahora + duracion);

    oscilador.connect(ganancia);
    ganancia.connect(audio.destination);
    oscilador.start(ahora);
    oscilador.stop(ahora + duracion + 0.02);
  }

  function dado() {
    desbloquear();
    tono({ frecuencia: 135, duracion: 0.05, volumen: 0.045, tipo: "square" });
    tono({ frecuencia: 165, inicio: 0.13, duracion: 0.05, volumen: 0.04, tipo: "square" });
    tono({ frecuencia: 205, inicio: 0.26, duracion: 0.06, volumen: 0.035, tipo: "square" });
  }

  function ficha({ saleDeCasa = false } = {}) {
    tono({
      frecuencia: saleDeCasa ? 520 : 350,
      duracion: saleDeCasa ? 0.11 : 0.065,
      volumen: saleDeCasa ? 0.055 : 0.035,
      tipo: saleDeCasa ? "triangle" : "sine",
    });
  }

  function cambiarActivo() {
    activo = !activo;
    try {
      localStorage.setItem(CLAVE_SONIDO, activo ? "on" : "off");
    } catch {
      // El control funciona durante la partida aunque no se pueda persistir.
    }
    if (activo) desbloquear();
    return activo;
  }

  return {
    dado,
    ficha,
    desbloquear,
    cambiarActivo,
    estaActivo: () => activo,
  };
}

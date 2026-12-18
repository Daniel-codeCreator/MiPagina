const elementos = Object.fromEntries(
  [
    "loading", "startScreen", "gameScreen", "finishScreen", "startGame", "restartGame",
    "roundNumber", "totalRounds", "score", "availablePoints", "attempts", "category",
    "badge", "clueNumber", "clue", "answerForm", "answer", "answerButton", "nextClue",
    "feedback", "nextQuestion", "finalScore", "finalMessage", "mysteryCard", "revealImage",
    "revealFallback", "revealAnswer",
  ].map((id) => [id, document.getElementById(id)]),
);

let wasm;
let memoria;
const decodificador = new TextDecoder("utf-8");
const codificador = new TextEncoder();
const cacheImagenes = new Map();
let tokenRevelacion = 0;
let articuloRevelado = "";

function texto(tipo) {
  const puntero = wasm.texto_puntero(tipo);
  const longitud = wasm.texto_longitud(tipo);
  return decodificador.decode(new Uint8Array(memoria.buffer, puntero, longitud));
}

function mostrar(elemento, visible) {
  elemento.hidden = !visible;
}

function limpiarRevelacion() {
  tokenRevelacion += 1;
  articuloRevelado = "";
  elementos.revealImage.hidden = true;
  elementos.revealImage.removeAttribute("src");
  elementos.revealImage.alt = "";
  elementos.revealFallback.hidden = true;
  elementos.revealAnswer.textContent = "";
  elementos.mysteryCard.classList.remove(
    "revealed", "revealed-fallback", "is-crest", "reveal-unavailable",
  );
}

function obtenerImagen(articulo) {
  if (!cacheImagenes.has(articulo)) {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(articulo)}`;
    cacheImagenes.set(articulo, fetch(url)
      .then((respuesta) => {
        if (!respuesta.ok) throw new Error(`Wikipedia HTTP ${respuesta.status}`);
        return respuesta.json();
      })
      .then((resumen) => resumen.thumbnail?.source || resumen.originalimage?.source || null)
      .catch(() => null));
  }
  return cacheImagenes.get(articulo);
}

async function revelarIdentidad() {
  const articulo = texto(4);
  const respuesta = texto(2);
  const categoria = texto(0);
  const token = ++tokenRevelacion;
  articuloRevelado = articulo;
  elementos.revealAnswer.textContent = respuesta;
  elementos.revealFallback.hidden = false;
  elementos.mysteryCard.classList.add("revealed-fallback");
  const fuente = await obtenerImagen(articulo);

  if (token !== tokenRevelacion || articuloRevelado !== articulo) return;
  if (wasm.estado_ronda() !== 1 && wasm.estado_ronda() !== 2) return;
  if (!fuente) {
    elementos.mysteryCard.classList.add("reveal-unavailable");
    return;
  }

  const precarga = new Image();
  precarga.src = fuente;
  try {
    await precarga.decode();
  } catch {
    if (token === tokenRevelacion) {
      elementos.mysteryCard.classList.add("reveal-unavailable");
    }
    return;
  }

  if (token !== tokenRevelacion || articuloRevelado !== articulo) return;
  if (wasm.estado_ronda() !== 1 && wasm.estado_ronda() !== 2) return;
  const esEscudo = categoria === "CLUB" || categoria === "SELECCION";
  elementos.mysteryCard.classList.toggle("is-crest", esEscudo);
  elementos.revealFallback.hidden = true;
  elementos.mysteryCard.classList.remove("revealed-fallback", "reveal-unavailable");
  elementos.revealImage.src = fuente;
  elementos.revealImage.alt = `${esEscudo ? "Escudo" : "Imagen"} de ${respuesta}`;
  elementos.revealImage.hidden = false;
  requestAnimationFrame(() => {
    if (token === tokenRevelacion) elementos.mysteryCard.classList.add("revealed");
  });
}

function renderizar() {
  const estado = wasm.estado_ronda();
  if (estado === 3) {
    mostrar(elementos.gameScreen, false);
    mostrar(elementos.finishScreen, true);
    const puntos = wasm.puntos_totales();
    elementos.finalScore.textContent = puntos.toLocaleString("es");
    elementos.finalMessage.textContent = puntos >= 8000
      ? "Nivel leyenda: reconoces el fútbol con muy pocas pistas."
      : puntos >= 5000
        ? "Gran partido. Con una pista menos alcanzarás la categoría de leyenda."
        : "Buen inicio. Vuelve a jugar para descubrir las respuestas con menos pistas.";
    return;
  }

  elementos.roundNumber.textContent = wasm.numero_pregunta();
  elementos.totalRounds.textContent = wasm.total_preguntas();
  elementos.score.textContent = wasm.puntos_totales().toLocaleString("es");
  elementos.availablePoints.textContent = wasm.puntos_disponibles().toLocaleString("es");
  elementos.attempts.textContent = wasm.intentos_restantes();
  elementos.category.textContent = texto(0);
  elementos.badge.textContent = texto(3);
  elementos.clueNumber.textContent = wasm.numero_pista();
  elementos.clue.textContent = texto(1);
  const terminada = estado === 1 || estado === 2;
  elementos.answer.disabled = terminada;
  elementos.answerButton.disabled = terminada;
  elementos.nextClue.disabled = terminada || wasm.numero_pista() >= 4;
  mostrar(elementos.nextQuestion, terminada);
  if (terminada) {
    elementos.feedback.className = `feedback ${estado === 1 ? "correct" : "wrong"}`;
    elementos.feedback.textContent = estado === 1
      ? `¡Correcto! Era ${texto(2)}.`
      : `Se acabaron los intentos. Era ${texto(2)}.`;
    if (articuloRevelado !== texto(4)) revelarIdentidad();
  }
}

function iniciar() {
  limpiarRevelacion();
  wasm.reiniciar_juego(Date.now() >>> 0);
  elementos.answer.value = "";
  elementos.feedback.textContent = "";
  elementos.feedback.className = "feedback";
  mostrar(elementos.startScreen, false);
  mostrar(elementos.finishScreen, false);
  mostrar(elementos.gameScreen, true);
  renderizar();
  elementos.answer.focus();
}

elementos.startGame.addEventListener("click", iniciar);
elementos.restartGame.addEventListener("click", iniciar);
elementos.nextClue.addEventListener("click", () => {
  wasm.solicitar_pista();
  elementos.feedback.textContent = "Nueva pista desbloqueada. Ahora vale menos puntos.";
  elementos.feedback.className = "feedback hint";
  renderizar();
});
elementos.answerForm.addEventListener("submit", (evento) => {
  evento.preventDefault();
  const respuesta = elementos.answer.value.trim();
  if (!respuesta) {
    elementos.feedback.textContent = "Escribe una respuesta antes de comprobar.";
    elementos.feedback.className = "feedback wrong";
    return;
  }
  const bytes = codificador.encode(respuesta).slice(0, 128);
  new Uint8Array(memoria.buffer, wasm.respuesta_buffer(), bytes.length).set(bytes);
  const pistaAnterior = wasm.numero_pista();
  const estado = wasm.comprobar_respuesta(bytes.length);
  if (estado === 0) {
    const nuevaPista = wasm.numero_pista() > pistaAnterior
      ? " Se desbloqueó la siguiente pista."
      : "";
    elementos.feedback.textContent = `No es correcto.${nuevaPista} Te quedan ${wasm.intentos_restantes()} intentos.`;
    elementos.feedback.className = "feedback wrong";
    elementos.answer.select();
  }
  renderizar();
});
elementos.nextQuestion.addEventListener("click", () => {
  limpiarRevelacion();
  wasm.siguiente_pregunta();
  elementos.answer.value = "";
  elementos.feedback.textContent = "";
  elementos.feedback.className = "feedback";
  renderizar();
  if (wasm.estado_ronda() !== 3) elementos.answer.focus();
});

try {
  const respuesta = await fetch("pkg/quien_soy_futbolero.wasm?v=5");
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  const resultado = await WebAssembly.instantiate(await respuesta.arrayBuffer());
  wasm = resultado.instance.exports;
  memoria = wasm.memory;
  elementos.loading.hidden = true;
  elementos.startScreen.hidden = false;
} catch (error) {
  elementos.loading.textContent = "No se pudo cargar el motor WebAssembly. Recarga la página.";
  console.error(error);
}

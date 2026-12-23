"use strict";
(() => {
    const TOTAL_DISPAROS = 5;
    const TIEMPO_PORTERO_PREDETERMINADO_MS = 3000;
    if (!Number.isFinite(window.PENALFUT_TIEMPO_PORTERO_MS)) {
        window.PENALFUT_TIEMPO_PORTERO_MS = TIEMPO_PORTERO_PREDETERMINADO_MS;
    }
    const etiquetasDireccion = {
        left: "Izquierda",
        center: "Centro",
        right: "Derecha",
    };
    const etiquetasAltura = {
        low: "Raso",
        middle: "Media",
        high: "Alta",
    };
    const configuracionDificultad = {
        rookie: { anticipacion: 0.2, alcanceX: 0.31, alcanceY: 0.28 },
        pro: { anticipacion: 0.5, alcanceX: 0.4, alcanceY: 0.36 },
        elite: { anticipacion: 0.72, alcanceX: 0.47, alcanceY: 0.42 },
    };
    const PORTERIA = { x: 126, y: 36, ancho: 468, alto: 174 };
    function elemento(identificador) {
        const encontrado = document.getElementById(identificador);
        if (!encontrado)
            throw new Error(`No se encontró #${identificador}`);
        return encontrado;
    }
    const pantallaInicio = elemento("startScreen");
    const pantallaJuego = elemento("gameScreen");
    const lienzo = elemento("penaltyCanvas");
    const contexto = (() => {
        const valor = lienzo.getContext("2d");
        if (!valor)
            throw new Error("Canvas 2D no está disponible");
        return valor;
    })();
    const pasos = {
        direction: elemento("directionStep"),
        height: elemento("heightStep"),
        power: elemento("powerStep"),
        defend: elemento("defendStep"),
        result: elemento("resultStep"),
        waiting: elemento("waitingStep"),
        summary: elemento("summaryStep"),
    };
    const marcadorRonda = elemento("roundDisplay");
    const golesJugador = elemento("playerGoals");
    const golesRival = elemento("rivalGoals");
    const etiquetaTurno = elemento("turnLabel");
    const tarjetaControl = elemento("controlCard");
    const tituloDireccion = elemento("directionTitle");
    const ayudaDireccion = elemento("directionHelp");
    const tituloAltura = elemento("heightTitle");
    const ayudaAltura = elemento("heightHelp");
    const estadoLienzo = elemento("canvasStatus");
    const direccionPlan = elemento("planDirection");
    const alturaPlan = elemento("planHeight");
    const potenciaPlan = elemento("planPower");
    const rangoPotencia = elemento("powerRange");
    const valorPotencia = elemento("powerValue");
    const etiquetaPotencia = elemento("powerLabel");
    const botonDisparo = elemento("shootButton");
    const tituloResultado = elemento("resultTitle");
    const detalleResultado = elemento("resultDetail");
    const pasoResultado = elemento("resultStep");
    const marcasPenaltisJugador = elemento("playerPenaltyMarks");
    const marcasPenaltisRival = elemento("rivalPenaltyMarks");
    const tableroJugador = elemento("playerBoard");
    const tableroRival = elemento("rivalBoard");
    const resultadoEnVivo = elemento("liveResult");
    const marcadorPunteria = elemento("aimMarker");
    const marcadorAltura = elemento("heightMarker");
    const rellenoPotencia = elemento("powerFill");
    const guantesPortero = elemento("keeperGloves");
    const cuentaRegresivaPortero = elemento("keeperCountdown");
    const valorCuentaRegresivaPortero = elemento("keeperCountdownValue");
    const opcionesDificultad = elemento("difficultyOptions");
    const configuracionOnline = elemento("onlineSetup");
    const lobbyOnline = elemento("onlineLobby");
    const mensajeOnline = elemento("onlineMessage");
    const entradaNombreOnline = elemento("onlineName");
    const entradaCodigoOnline = elemento("onlineCode");
    const botonIniciarCPU = elemento("startGame");
    const botonIniciarOnline = elemento("startOnlineGame");
    const botonSalirPartidaOnline = elemento("leaveOnlineGame");
    const nombreJugadorMarcador = elemento("playerNameLabel");
    const nombreRivalMarcador = elemento("rivalNameLabel");
    const asientoJugadorMarcador = elemento("playerSeatLabel");
    const asientoRivalMarcador = elemento("rivalSeatLabel");
    let dificultad = "pro";
    let pasoActual = "direction";
    let direccionSeleccionada = null;
    let alturaSeleccionada = null;
    let puntoPorteroSeleccionado = { x: 0, y: 0.5 };
    let registros = [];
    let registrosRival = [];
    let ladoActivo = "player";
    let accionSiguiente = "shoot";
    let rondaTanda = 1;
    let posicionBalon = null;
    let radioBalon = 13;
    let posicionPortero = { x: 0, y: 0.53 };
    let estiradaPortero = 0;
    let progresoDisparo = 0;
    let medidorDireccion = 0.5;
    let medidorAltura = 0.5;
    let animando = false;
    let moviendoGuantes = false;
    let fotogramaCuentaRegresivaPortero = 0;
    let modoJuego = "cpu";
    let servicioSalas = null;
    let salaOnline = null;
    let codigoSalaOnline = "";
    let desuscribirSala = null;
    let indiceOnlineAnimado = -1;
    let enviandoEleccionOnline = false;
    let procesandoSalaOnline = false;
    let indiceOnlinePreparado = -1;
    function elementoAleatorio(elementos) {
        return elementos[Math.floor(Math.random() * elementos.length)];
    }
    function masFrecuente(valores, alternativas) {
        if (!valores.length)
            return elementoAleatorio(alternativas);
        const conteos = new Map();
        valores.forEach((valor) => conteos.set(valor, (conteos.get(valor) ?? 0) + 1));
        const maximo = Math.max(...conteos.values());
        return elementoAleatorio([...conteos].filter(([, conteo]) => conteo === maximo).map(([valor]) => valor));
    }
    function limpiarNombre(valor) {
        return valor.trim().replace(/\s+/g, " ").slice(0, 18);
    }
    function codigoAleatorio() {
        const caracteres = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        return Array.from({ length: 6 }, () => caracteres[Math.floor(Math.random() * caracteres.length)]).join("");
    }
    async function obtenerServicioSalas() {
        if (servicioSalas)
            return servicioSalas;
        if (!window.PENALFUT_SERVICIO_PROMESA)
            throw new Error("El servicio en línea todavía no está disponible.");
        servicioSalas = await window.PENALFUT_SERVICIO_PROMESA;
        return servicioSalas;
    }
    function mostrarMensajeOnline(mensaje, esError = false) {
        mensajeOnline.textContent = mensaje;
        mensajeOnline.classList.toggle("error", esError);
    }
    function asientoDe(uid, sala = salaOnline) {
        return sala?.players?.[uid]?.asiento ?? null;
    }
    function jugadorPorAsiento(asiento, sala = salaOnline) {
        const entrada = Object.entries(sala?.players ?? {}).find(([, jugador]) => jugador.asiento === asiento);
        return entrada ?? null;
    }
    function configurarMarcadorOnline(sala) {
        if (!servicioSalas)
            return;
        const asientoLocal = asientoDe(servicioSalas.uid, sala);
        const asientoContrario = asientoLocal === "home" ? "away" : "home";
        const rival = jugadorPorAsiento(asientoContrario, sala);
        nombreJugadorMarcador.textContent = "TÚ";
        nombreRivalMarcador.textContent = rival?.[1].nombre ?? "RIVAL";
        asientoJugadorMarcador.textContent = asientoLocal === "home" ? "LOCAL" : "VISITANTE";
        asientoRivalMarcador.textContent = asientoContrario === "home" ? "LOCAL" : "VISITANTE";
    }
    function conectarSala(codigo) {
        if (!servicioSalas)
            return;
        desuscribirSala?.();
        codigoSalaOnline = codigo;
        desuscribirSala = servicioSalas.escuchar(codigo, sincronizarSalaOnline, () => {
            mostrarMensajeOnline("Se perdió la conexión con la sala. Inténtalo de nuevo.", true);
        });
    }
    async function crearSalaOnline() {
        const nombre = limpiarNombre(entradaNombreOnline.value);
        if (!nombre)
            return mostrarMensajeOnline("Escribe tu nombre para crear la sala.", true);
        mostrarMensajeOnline("Conectando con Firebase...");
        try {
            const servicio = await obtenerServicioSalas();
            for (let intento = 0; intento < 8; intento += 1) {
                const codigo = codigoAleatorio();
                const sala = {
                    game: "penalfut",
                    code: codigo,
                    hostId: servicio.uid,
                    status: "lobby",
                    players: {
                        [servicio.uid]: { nombre, asiento: "home", unidoEn: servicio.ahora() },
                    },
                    creadaEn: servicio.ahora(),
                };
                if (await servicio.crear(codigo, sala)) {
                    conectarSala(codigo);
                    return;
                }
            }
            throw new Error("No se pudo generar un código libre. Inténtalo otra vez.");
        }
        catch (error) {
            mostrarMensajeOnline(error instanceof Error ? error.message : "No se pudo crear la sala.", true);
        }
    }
    async function unirseSalaOnline() {
        const nombre = limpiarNombre(entradaNombreOnline.value);
        const codigo = entradaCodigoOnline.value.trim().toUpperCase();
        if (!nombre)
            return mostrarMensajeOnline("Escribe tu nombre para unirte.", true);
        if (!/^[A-HJ-NP-Z2-9]{6}$/.test(codigo))
            return mostrarMensajeOnline("Introduce un código válido de 6 caracteres.", true);
        mostrarMensajeOnline("Buscando sala...");
        try {
            const servicio = await obtenerServicioSalas();
            const existente = await servicio.obtener(codigo);
            if (!existente || existente.game !== "penalfut")
                throw new Error("La sala no existe.");
            if (existente.status !== "lobby")
                throw new Error("La partida ya comenzó.");
            if (!existente.players?.[servicio.uid] && Object.keys(existente.players ?? {}).length >= 2)
                throw new Error("La sala ya está llena.");
            const sala = await servicio.mutar(codigo, (actual) => {
                if (!actual || actual.game !== "penalfut" || actual.status !== "lobby")
                    return actual;
                actual.players || (actual.players = {});
                if (!actual.players[servicio.uid] && Object.keys(actual.players).length < 2) {
                    actual.players[servicio.uid] = { nombre, asiento: "away", unidoEn: servicio.ahora() };
                }
                return actual;
            });
            if (!sala?.players?.[servicio.uid])
                throw new Error("No fue posible entrar: la sala se llenó o comenzó.");
            conectarSala(codigo);
        }
        catch (error) {
            mostrarMensajeOnline(error instanceof Error ? error.message : "No se pudo entrar en la sala.", true);
        }
    }
    function renderizarLobbyOnline(sala) {
        configuracionOnline.hidden = true;
        opcionesDificultad.hidden = true;
        botonIniciarCPU.hidden = true;
        lobbyOnline.hidden = false;
        elemento("onlineRoomCode").textContent = sala.code;
        const jugadores = Object.entries(sala.players ?? {}).sort(([, a], [, b]) => a.unidoEn - b.unidoEn);
        elemento("onlineLobbyStatus").textContent = jugadores.length === 2 ? "Dos jugadores conectados. Listos para empezar." : "Esperando al segundo jugador...";
        const lista = elemento("onlinePlayers");
        lista.replaceChildren(...jugadores.map(([uid, jugador]) => {
            const fila = document.createElement("div");
            fila.className = "online-player";
            const nombre = document.createElement("strong");
            nombre.textContent = jugador.nombre;
            const estado = document.createElement("small");
            estado.textContent = uid === sala.hostId ? "ANFITRIÓN · LOCAL" : "LISTO · VISITANTE";
            fila.append(nombre, estado);
            return fila;
        }));
        const anfitrion = servicioSalas?.uid === sala.hostId;
        botonIniciarOnline.hidden = !anfitrion;
        botonIniciarOnline.disabled = jugadores.length !== 2;
    }
    async function iniciarPartidaOnline() {
        if (!servicioSalas || !codigoSalaOnline)
            return;
        botonIniciarOnline.disabled = true;
        try {
            await servicioSalas.mutar(codigoSalaOnline, (sala) => {
                if (!sala || sala.status !== "lobby" || sala.hostId !== servicioSalas?.uid)
                    return sala;
                const local = jugadorPorAsiento("home", sala);
                const visitante = jugadorPorAsiento("away", sala);
                if (!local || !visitante || Object.keys(sala.players).length !== 2)
                    return sala;
                sala.status = "playing";
                sala.match = { indiceDisparo: 0, fase: "choosing", tiradorId: local[0], porteroId: visitante[0] };
                sala.shots = { "0": { tiradorId: local[0], porteroId: visitante[0] } };
                return sala;
            });
        }
        catch {
            botonIniciarOnline.disabled = false;
            elemento("onlineLobbyStatus").textContent = "No se pudo iniciar. Revisa la conexión.";
        }
    }
    function cargarRegistrosOnline(sala) {
        if (!servicioSalas)
            return;
        registros = [];
        registrosRival = [];
        Object.entries(sala.shots ?? {})
            .sort(([a], [b]) => Number(a) - Number(b))
            .forEach(([, disparo]) => {
            if (!disparo.eleccionDisparo || !disparo.resultado)
                return;
            const registro = { ...disparo.eleccionDisparo, resultado: disparo.resultado.resultado };
            (disparo.tiradorId === servicioSalas?.uid ? registros : registrosRival).push(registro);
        });
    }
    function prepararDisparoOnline(sala) {
        if (!servicioSalas || !sala.match)
            return;
        const indice = sala.match.indiceDisparo;
        const disparo = sala.shots?.[String(indice)];
        if (!disparo)
            return;
        ladoActivo = disparo.tiradorId === servicioSalas.uid ? "player" : "rival";
        rondaTanda = Math.floor(indice / 2) + 1;
        cargarRegistrosOnline(sala);
        renderizarHistorial();
        actualizarMarcador();
        if (indiceOnlinePreparado !== indice) {
            indiceOnlinePreparado = indice;
            enviandoEleccionOnline = false;
            reiniciarEleccion();
        }
        const eleccionPropiaExiste = ladoActivo === "player" ? Boolean(disparo.eleccionDisparo) : Boolean(disparo.eleccionPortero);
        if (eleccionPropiaExiste && !disparo.resultado) {
            detenerCuentaRegresivaPortero();
            mostrarPaso("waiting");
            elemento("waitingText").textContent = "Tu elección está guardada. El penalti se resolverá cuando el rival termine.";
        }
        if (disparo.eleccionDisparo && disparo.eleccionPortero && !disparo.resultado)
            void resolverDisparoOnline(indice);
    }
    function sincronizarSalaOnline(sala) {
        if (!sala) {
            if (codigoSalaOnline)
                mostrarMensajeOnline("La sala fue cerrada por el anfitrión.", true);
            volverInicioOnline();
            return;
        }
        if (sala.game !== "penalfut")
            return;
        salaOnline = sala;
        if (sala.status === "lobby") {
            pantallaInicio.hidden = false;
            pantallaJuego.hidden = true;
            renderizarLobbyOnline(sala);
            return;
        }
        if (!sala.players?.[servicioSalas?.uid ?? ""] && !sala.abandonoId) {
            mostrarMensajeOnline("Ya no perteneces a esta sala.", true);
            volverInicioOnline();
            return;
        }
        configurarMarcadorOnline(sala);
        pantallaInicio.hidden = true;
        pantallaJuego.hidden = false;
        botonSalirPartidaOnline.hidden = false;
        if (sala.status === "finished") {
            cargarRegistrosOnline(sala);
            renderizarHistorial();
            actualizarMarcador();
            mostrarResumen();
            return;
        }
        if (!sala.match)
            return;
        const disparo = sala.shots?.[String(sala.match.indiceDisparo)];
        if (disparo?.resultado)
            reproducirResultadoOnline(sala.match.indiceDisparo, disparo);
        else
            prepararDisparoOnline(sala);
    }
    function semillaDeterminista(texto) {
        let valor = 2166136261;
        for (let indice = 0; indice < texto.length; indice += 1) {
            valor ^= texto.charCodeAt(indice);
            valor = Math.imul(valor, 16777619);
        }
        return valor >>> 0;
    }
    function aleatorioDeterminista(semillaInicial) {
        let semilla = semillaInicial || 1;
        return () => {
            semilla ^= semilla << 13;
            semilla ^= semilla >>> 17;
            semilla ^= semilla << 5;
            return (semilla >>> 0) / 4294967296;
        };
    }
    function calcularDisparoOnline(codigo, indice, disparo) {
        const eleccion = disparo.eleccionDisparo;
        const portero = disparo.eleccionPortero;
        const textoSemilla = `${codigo}|${indice}|${eleccion.direccion}|${eleccion.altura}|${eleccion.potencia}|${portero.x.toFixed(4)}|${portero.y.toFixed(4)}`;
        const azar = aleatorioDeterminista(semillaDeterminista(textoSemilla));
        const xBase = eleccion.direccion === "left" ? -0.72 : eleccion.direccion === "right" ? 0.72 : 0;
        const yBase = eleccion.altura === "high" ? 0.2 : eleccion.altura === "middle" ? 0.5 : 0.78;
        const imprecision = 0.07 + Math.max(0, eleccion.potencia - 82) * 0.008;
        const balon = {
            x: xBase + (azar() - 0.5) * imprecision * 2,
            y: yBase + (azar() - 0.5) * imprecision * 1.3,
        };
        const probabilidadFallo = Math.max(0, eleccion.potencia - 90) * 0.012 + (eleccion.altura === "high" ? 0.025 : 0);
        const fallado = azar() < probabilidadFallo || Math.abs(balon.x) > 0.95 || balon.y < 0.045;
        if (fallado) {
            if (eleccion.altura === "high" && azar() < 0.5)
                balon.y = -0.08;
            else
                balon.x = Math.sign(xBase || (azar() - 0.5)) * 1.08;
        }
        const bonificacionLentitud = Math.max(0, 50 - eleccion.potencia) / 180;
        const parado = !fallado
            && Math.abs(balon.x - portero.x) < 0.43 + bonificacionLentitud
            && Math.abs(balon.y - portero.y) < 0.38 + bonificacionLentitud;
        return {
            resultado: fallado ? "miss" : parado ? "saved" : "goal",
            balon: { x: Number(balon.x.toFixed(4)), y: Number(balon.y.toFixed(4)) },
            portero: { x: Number(portero.x.toFixed(4)), y: Number(portero.y.toFixed(4)) },
            potencia: eleccion.potencia,
        };
    }
    async function resolverDisparoOnline(indice) {
        if (!servicioSalas || !codigoSalaOnline || procesandoSalaOnline)
            return;
        procesandoSalaOnline = true;
        try {
            await servicioSalas.mutar(codigoSalaOnline, (sala) => {
                if (!sala || sala.status !== "playing" || sala.match?.indiceDisparo !== indice || sala.match.fase !== "choosing")
                    return sala;
                const disparo = sala.shots?.[String(indice)];
                if (!disparo?.eleccionDisparo || !disparo.eleccionPortero || disparo.resultado)
                    return sala;
                disparo.resultado = { ...calcularDisparoOnline(sala.code, indice, disparo), resueltoEn: servicioSalas?.ahora() ?? Date.now() };
                sala.match.fase = "result";
                return sala;
            });
        }
        catch {
            elemento("waitingText").textContent = "No se pudo resolver el penalti. Esperando reconexión...";
        }
        finally {
            procesandoSalaOnline = false;
        }
    }
    function actualizarPotencia() {
        const potencia = Number(rangoPotencia.value);
        valorPotencia.textContent = String(potencia);
        etiquetaPotencia.textContent = potencia < 55 ? "Colocada" : potencia < 86 ? "Firme" : "Arriesgada";
        potenciaPlan.textContent = `Potencia: ${potencia}%`;
        rellenoPotencia.style.height = `${potencia}%`;
    }
    function actualizarPunteriaArcade() {
        const izquierda = direccionSeleccionada === "left" ? 18 : direccionSeleccionada === "right" ? 82 : 50;
        const arriba = alturaSeleccionada === "high" ? 18 : alturaSeleccionada === "low" ? 82 : 50;
        const baseAltura = alturaSeleccionada === "high" ? 78 : alturaSeleccionada === "low" ? 12 : 45;
        marcadorPunteria.style.left = `${izquierda}%`;
        marcadorPunteria.style.top = `${arriba}%`;
        marcadorAltura.style.bottom = `${baseAltura}%`;
    }
    function posicionarGuantes(punto) {
        const xLienzo = PORTERIA.x + ((punto.x + 1) / 2) * PORTERIA.ancho;
        const yLienzo = PORTERIA.y + punto.y * PORTERIA.alto;
        guantesPortero.style.left = `${(xLienzo / lienzo.width) * 100}%`;
        guantesPortero.style.top = `${(yLienzo / lienzo.height) * 100}%`;
    }
    function aplicarObjetivoPortero(punto) {
        puntoPorteroSeleccionado = {
            x: Math.max(-1, Math.min(1, punto.x)),
            y: Math.max(0, Math.min(1, punto.y)),
        };
        direccionSeleccionada = puntoPorteroSeleccionado.x < -0.33 ? "left" : puntoPorteroSeleccionado.x > 0.33 ? "right" : "center";
        alturaSeleccionada = puntoPorteroSeleccionado.y < 0.34 ? "high" : puntoPorteroSeleccionado.y > 0.66 ? "low" : "middle";
        direccionPlan.textContent = `Estirada: ${etiquetasDireccion[direccionSeleccionada]}`;
        alturaPlan.textContent = `Altura: ${etiquetasAltura[alturaSeleccionada]}`;
        posicionarGuantes(puntoPorteroSeleccionado);
    }
    function actualizarObjetivoPortero(xCliente, yCliente) {
        const limites = lienzo.getBoundingClientRect();
        const xLienzo = ((xCliente - limites.left) / limites.width) * lienzo.width;
        const yLienzo = ((yCliente - limites.top) / limites.height) * lienzo.height;
        const xLimitada = Math.max(PORTERIA.x, Math.min(PORTERIA.x + PORTERIA.ancho, xLienzo));
        const yLimitada = Math.max(PORTERIA.y, Math.min(PORTERIA.y + PORTERIA.alto, yLienzo));
        aplicarObjetivoPortero({
            x: ((xLimitada - PORTERIA.x) / PORTERIA.ancho) * 2 - 1,
            y: (yLimitada - PORTERIA.y) / PORTERIA.alto,
        });
    }
    function detenerCuentaRegresivaPortero() {
        if (fotogramaCuentaRegresivaPortero)
            cancelAnimationFrame(fotogramaCuentaRegresivaPortero);
        fotogramaCuentaRegresivaPortero = 0;
        cuentaRegresivaPortero.hidden = true;
    }
    function iniciarCuentaRegresivaPortero() {
        detenerCuentaRegresivaPortero();
        const tiempoConfigurado = Number(window.PENALFUT_TIEMPO_PORTERO_MS);
        const duracion = Number.isFinite(tiempoConfigurado) && tiempoConfigurado > 0 ? tiempoConfigurado : TIEMPO_PORTERO_PREDETERMINADO_MS;
        const limiteTiempo = performance.now() + duracion;
        cuentaRegresivaPortero.hidden = false;
        function actualizarCuenta(ahora) {
            if (pasoActual !== "defend" || animando) {
                detenerCuentaRegresivaPortero();
                return;
            }
            const restante = Math.max(0, limiteTiempo - ahora);
            const segundos = Math.max(1, Math.ceil(restante / 1000));
            valorCuentaRegresivaPortero.textContent = String(segundos);
            estadoLienzo.textContent = `ELIGE LA ESTIRADA · ${segundos}`;
            if (restante <= 0) {
                fotogramaCuentaRegresivaPortero = 0;
                cuentaRegresivaPortero.hidden = true;
                if (modoJuego === "online")
                    void enviarEleccionPorteroOnline();
                else
                    realizarDisparoRival();
                return;
            }
            fotogramaCuentaRegresivaPortero = requestAnimationFrame(actualizarCuenta);
        }
        valorCuentaRegresivaPortero.textContent = String(Math.max(1, Math.ceil(duracion / 1000)));
        fotogramaCuentaRegresivaPortero = requestAnimationFrame(actualizarCuenta);
    }
    function mostrarPaso(paso) {
        pasoActual = paso;
        tarjetaControl.dataset.step = paso;
        Object.entries(pasos).forEach(([nombre, panel]) => {
            panel.hidden = nombre !== paso;
        });
        const orden = ["direction", "height", "power"];
        document.querySelectorAll("[data-step-indicator]").forEach((indicador) => {
            const pasoIndicador = indicador.dataset.stepIndicator;
            const indiceActual = orden.indexOf(paso);
            const indiceIndicador = orden.indexOf(pasoIndicador);
            indicador.classList.toggle("active", pasoIndicador === paso);
            indicador.classList.toggle("done", indiceActual > indiceIndicador || ["result", "summary"].includes(paso));
        });
        botonDisparo.hidden = true;
        guantesPortero.hidden = paso !== "defend";
        if (paso === "direction") {
            const defendiendo = ladoActivo === "rival";
            botonDisparo.textContent = defendiendo ? "Fijar lado del portero" : "Fijar dirección";
            estadoLienzo.textContent = defendiendo ? "CLIC: ELEGIR LADO" : "CLIC: FIJAR DIRECCIÓN";
            lienzo.setAttribute("aria-label", defendiendo ? "Pulsa para elegir el lado de la estirada" : "Pulsa para fijar la dirección del disparo");
        }
        else if (paso === "height") {
            const defendiendo = ladoActivo === "rival";
            botonDisparo.textContent = defendiendo ? "Estirarse y defender" : "Fijar altura";
            estadoLienzo.textContent = defendiendo ? "CLIC: LANZAR AL PORTERO" : "CLIC: FIJAR ALTURA";
            lienzo.setAttribute("aria-label", defendiendo ? "Pulsa para fijar la altura del portero y defender" : "Pulsa para fijar la altura del disparo");
        }
        else if (paso === "power") {
            botonDisparo.textContent = "Fijar potencia y disparar";
            estadoLienzo.textContent = "CLIC: DISPARAR";
            lienzo.setAttribute("aria-label", "Pulsa para fijar la potencia y disparar");
        }
        else if (paso === "defend") {
            estadoLienzo.textContent = "ELIGE LA ESTIRADA · 3";
            lienzo.setAttribute("aria-label", "Arrastra los guantes al punto de la portería que quieres defender antes de que termine la cuenta regresiva");
        }
        if (paso === "defend")
            iniciarCuentaRegresivaPortero();
        else
            detenerCuentaRegresivaPortero();
    }
    function animarIndicadoresTiempo(tiempo) {
        if (!pantallaJuego.hidden && !animando) {
            if (pasoActual === "direction") {
                medidorDireccion = (Math.sin(tiempo / 430) + 1) / 2;
                marcadorPunteria.style.left = `${10 + medidorDireccion * 80}%`;
            }
            else if (pasoActual === "height") {
                medidorAltura = (Math.sin(tiempo / 380) + 1) / 2;
                marcadorPunteria.style.top = `${90 - medidorAltura * 80}%`;
                marcadorAltura.style.bottom = `${10 + medidorAltura * 80}%`;
            }
            else if (pasoActual === "power") {
                const medidorPotencia = (Math.sin(tiempo / 330) + 1) / 2;
                rangoPotencia.value = String(35 + Math.round(medidorPotencia * 65));
                actualizarPotencia();
            }
        }
        requestAnimationFrame(animarIndicadoresTiempo);
    }
    function fijarEleccionActual() {
        if (animando)
            return;
        if (pasoActual === "direction") {
            direccionSeleccionada = medidorDireccion < 0.34 ? "left" : medidorDireccion > 0.66 ? "right" : "center";
            direccionPlan.textContent = `Dirección: ${etiquetasDireccion[direccionSeleccionada]}`;
            actualizarPunteriaArcade();
            mostrarPaso("height");
        }
        else if (pasoActual === "height") {
            alturaSeleccionada = medidorAltura < 0.34 ? "low" : medidorAltura > 0.66 ? "high" : "middle";
            alturaPlan.textContent = `Altura: ${etiquetasAltura[alturaSeleccionada]}`;
            actualizarPunteriaArcade();
            if (ladoActivo === "rival")
                realizarDisparoRival();
            else
                mostrarPaso("power");
        }
        else if (pasoActual === "power")
            realizarDisparo();
    }
    function renderizarHistorial() {
        const casillas = Math.max(TOTAL_DISPAROS, registros.length, registrosRival.length);
        const marcas = (lado, disparos) => Array.from({ length: casillas }, (_, indice) => {
            const registro = disparos[indice];
            const simbolo = !registro ? "•" : registro.resultado === "goal" ? "✓" : "×";
            const descripcion = !registro ? `Penalti ${indice + 1} pendiente` : registro.resultado === "goal" ? `Penalti ${indice + 1}: gol` : registro.resultado === "saved" ? `Penalti ${indice + 1}: parado` : `Penalti ${indice + 1}: fuera`;
            const desenlace = !registro ? "pending" : registro.resultado === "goal" ? "goal" : "failed";
            return `<span class="penalty-mark ${desenlace} ${lado}" title="${descripcion}" aria-label="${descripcion}">${simbolo}</span>`;
        }).join("");
        marcasPenaltisJugador.innerHTML = marcas("player", registros);
        marcasPenaltisRival.innerHTML = marcas("rival", registrosRival);
    }
    function goles(disparos) {
        return disparos.filter((registro) => registro.resultado === "goal").length;
    }
    function actualizarMarcador() {
        golesJugador.textContent = String(goles(registros));
        golesRival.textContent = String(goles(registrosRival));
        marcadorRonda.textContent = rondaTanda <= TOTAL_DISPAROS ? `RONDA ${rondaTanda} / ${TOTAL_DISPAROS}` : `MUERTE SÚBITA ${rondaTanda - TOTAL_DISPAROS}`;
        etiquetaTurno.textContent = ladoActivo === "player" ? "TÚ LANZAS" : "TÚ DEFIENDES";
        tableroJugador.classList.toggle("active", ladoActivo === "player");
        tableroRival.classList.toggle("active", ladoActivo === "rival");
    }
    function reiniciarEleccion() {
        direccionSeleccionada = null;
        alturaSeleccionada = null;
        puntoPorteroSeleccionado = { x: 0, y: 0.5 };
        rangoPotencia.value = "70";
        direccionPlan.textContent = "Dirección: —";
        alturaPlan.textContent = "Altura: —";
        actualizarPotencia();
        potenciaPlan.textContent = ladoActivo === "player" ? "Potencia: —" : modoJuego === "online" ? "Potencia: rival" : "Potencia: CPU";
        posicionBalon = null;
        radioBalon = 13;
        posicionPortero = { x: 0, y: 0.53 };
        estiradaPortero = 0;
        progresoDisparo = 0;
        actualizarPunteriaArcade();
        tarjetaControl.classList.toggle("defending", ladoActivo === "rival");
        tituloDireccion.textContent = ladoActivo === "player" ? "Fija la dirección" : "Elige el lado de la estirada";
        ayudaDireccion.textContent = ladoActivo === "player"
            ? "Observa el punto que se mueve dentro de la portería y pulsa cuando llegue al lado deseado."
            : modoJuego === "online"
                ? "El rival está preparando su tiro. Mueve los guantes durante tres segundos; tu elección seguirá oculta."
                : "El lanzador de la CPU ya eligió su tiro. Fija primero hacia qué lado se lanzará tu portero.";
        tituloAltura.textContent = ladoActivo === "player" ? "Fija la altura" : "Elige la altura de la parada";
        ayudaAltura.textContent = ladoActivo === "player"
            ? "El indicador sube y baja. Pulsa cuando alcance la altura que quieres para el disparo."
            : "Pulsa cuando el indicador alcance la altura a la que quieres estirar las manos.";
        if (ladoActivo === "rival")
            aplicarObjetivoPortero(puntoPorteroSeleccionado);
        else
            posicionarGuantes(puntoPorteroSeleccionado);
        mostrarPaso(ladoActivo === "rival" ? "defend" : "direction");
        actualizarMarcador();
        dibujarEscena();
    }
    function iniciarJuego() {
        modoJuego = "cpu";
        registros = [];
        registrosRival = [];
        ladoActivo = "player";
        accionSiguiente = "shoot";
        rondaTanda = 1;
        pantallaInicio.hidden = true;
        pantallaJuego.hidden = false;
        botonSalirPartidaOnline.hidden = true;
        nombreJugadorMarcador.textContent = "TÚ";
        nombreRivalMarcador.textContent = "CPU";
        asientoJugadorMarcador.textContent = "LOCAL";
        asientoRivalMarcador.textContent = "VISITANTE";
        renderizarHistorial();
        reiniciarEleccion();
        pantallaJuego.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    function elegirObjetivoPortero() {
        const configuracion = configuracionDificultad[dificultad];
        const direcciones = ["left", "center", "right"];
        const alturas = ["low", "middle", "high"];
        const prediceDireccion = registros.length > 0 && Math.random() < configuracion.anticipacion;
        const prediceAltura = registros.length > 1 && Math.random() < configuracion.anticipacion * 0.78;
        const direccion = prediceDireccion
            ? masFrecuente(registros.map((registro) => registro.direccion), direcciones)
            : elementoAleatorio(direcciones);
        const altura = prediceAltura
            ? masFrecuente(registros.map((registro) => registro.altura), alturas)
            : elementoAleatorio(alturas);
        return { x: direccion === "left" ? -0.72 : direccion === "right" ? 0.72 : 0, y: altura === "high" ? 0.2 : altura === "middle" ? 0.5 : 0.78 };
    }
    function calcularDisparo(eleccion) {
        const xBase = eleccion.direccion === "left" ? -0.72 : eleccion.direccion === "right" ? 0.72 : 0;
        const yBase = eleccion.altura === "high" ? 0.2 : eleccion.altura === "middle" ? 0.5 : 0.78;
        const imprecision = 0.07 + Math.max(0, eleccion.potencia - 82) * 0.008;
        const balon = {
            x: xBase + (Math.random() - 0.5) * imprecision * 2,
            y: yBase + (Math.random() - 0.5) * imprecision * 1.3,
        };
        const probabilidadFallo = Math.max(0, eleccion.potencia - 90) * 0.012 + (eleccion.altura === "high" ? 0.025 : 0);
        const fallado = Math.random() < probabilidadFallo || Math.abs(balon.x) > 0.95 || balon.y < 0.045;
        if (fallado) {
            if (eleccion.altura === "high" && Math.random() < 0.5)
                balon.y = -0.08;
            else
                balon.x = Math.sign(xBase || (Math.random() - 0.5)) * 1.08;
        }
        const portero = elegirObjetivoPortero();
        const configuracion = configuracionDificultad[dificultad];
        const bonificacionLentitud = Math.max(0, 50 - eleccion.potencia) / 180;
        const parado = !fallado
            && Math.abs(balon.x - portero.x) < configuracion.alcanceX + bonificacionLentitud
            && Math.abs(balon.y - portero.y) < configuracion.alcanceY + bonificacionLentitud;
        return { resultado: fallado ? "miss" : parado ? "saved" : "goal", balon, portero };
    }
    function objetivoPorteroDesdeEleccion() {
        return puntoPorteroSeleccionado;
    }
    function crearDisparoRival() {
        const rangos = {
            rookie: [52, 86],
            pro: [64, 95],
            elite: [74, 100],
        };
        const [minimo, maximo] = rangos[dificultad];
        return {
            direccion: elementoAleatorio(["left", "center", "right"]),
            altura: elementoAleatorio(["low", "middle", "high"]),
            potencia: minimo + Math.floor(Math.random() * (maximo - minimo + 1)),
        };
    }
    function calcularDisparoRival(eleccion) {
        const xBase = eleccion.direccion === "left" ? -0.72 : eleccion.direccion === "right" ? 0.72 : 0;
        const yBase = eleccion.altura === "high" ? 0.2 : eleccion.altura === "middle" ? 0.5 : 0.78;
        const precision = dificultad === "rookie" ? 0.17 : dificultad === "pro" ? 0.1 : 0.055;
        const probabilidadFallo = dificultad === "rookie" ? 0.17 : dificultad === "pro" ? 0.075 : 0.025;
        const balon = {
            x: xBase + (Math.random() - 0.5) * precision * 2,
            y: yBase + (Math.random() - 0.5) * precision * 1.35,
        };
        const fallado = Math.random() < probabilidadFallo || Math.abs(balon.x) > 0.96 || balon.y < 0.04;
        if (fallado) {
            if (eleccion.altura === "high" && Math.random() < 0.55)
                balon.y = -0.1;
            else
                balon.x = Math.sign(xBase || (Math.random() - 0.5)) * 1.1;
        }
        const portero = objetivoPorteroDesdeEleccion();
        const parado = !fallado
            && Math.abs(balon.x - portero.x) < 0.43
            && Math.abs(balon.y - portero.y) < 0.38;
        return { resultado: fallado ? "miss" : parado ? "saved" : "goal", balon, portero };
    }
    function animarRechace(origen, terminar) {
        const inicio = performance.now();
        const duracion = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 140 : 620;
        const direccion = origen.x === 0 ? (origen.y < 0.5 ? -1 : 1) : Math.sign(origen.x);
        const objetivo = {
            x: Math.max(-1.25, Math.min(1.25, origen.x + direccion * 0.58)),
            y: 2.15,
        };
        estadoLienzo.textContent = "¡RECHACE!";
        function fotograma(ahora) {
            const progreso = Math.min(1, (ahora - inicio) / duracion);
            const suavizado = 1 - Math.pow(1 - progreso, 2);
            posicionBalon = {
                x: origen.x + (objetivo.x - origen.x) * suavizado,
                y: origen.y + (objetivo.y - origen.y) * suavizado - Math.sin(progreso * Math.PI) * 0.22,
            };
            radioBalon = 6 + suavizado * 7;
            dibujarEscena();
            if (progreso < 1)
                requestAnimationFrame(fotograma);
            else
                terminar();
        }
        requestAnimationFrame(fotograma);
    }
    function animarDisparo(objetivoBalon, objetivoPortero, resultado, potencia, terminar) {
        const inicio = performance.now();
        const duracion = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 180 : 1250 - potencia * 5;
        const momentoContacto = 0.38;
        const yInicialBalon = (499 - PORTERIA.y) / PORTERIA.alto;
        animando = true;
        botonDisparo.disabled = true;
        estadoLienzo.textContent = "BALÓN EN JUEGO";
        function fotograma(ahora) {
            const progreso = Math.min(1, (ahora - inicio) / duracion);
            const progresoVuelo = Math.max(0, (progreso - momentoContacto) / (1 - momentoContacto));
            const suavizadoVuelo = 1 - Math.pow(1 - progresoVuelo, 3);
            posicionBalon = {
                x: objetivoBalon.x * suavizadoVuelo,
                y: yInicialBalon + (objetivoBalon.y - yInicialBalon) * suavizadoVuelo - Math.sin(progresoVuelo * Math.PI) * 0.18,
            };
            radioBalon = 13 - suavizadoVuelo * 7;
            posicionPortero = {
                x: objetivoPortero.x * suavizadoVuelo,
                y: 0.53 + (objetivoPortero.y - 0.53) * suavizadoVuelo,
            };
            estiradaPortero = suavizadoVuelo;
            progresoDisparo = progreso;
            dibujarEscena();
            if (progreso < 1)
                requestAnimationFrame(fotograma);
            else {
                const completar = () => {
                    animando = false;
                    botonDisparo.disabled = false;
                    terminar();
                };
                if (resultado === "saved")
                    animarRechace(objetivoBalon, completar);
                else
                    completar();
            }
        }
        requestAnimationFrame(fotograma);
    }
    function realizarDisparo() {
        if (animando || !direccionSeleccionada || !alturaSeleccionada)
            return;
        const eleccion = {
            direccion: direccionSeleccionada,
            altura: alturaSeleccionada,
            potencia: Number(rangoPotencia.value),
        };
        if (modoJuego === "online") {
            void enviarEleccionDisparoOnline(eleccion);
            return;
        }
        const desenlace = calcularDisparo(eleccion);
        animarDisparo(desenlace.balon, desenlace.portero, desenlace.resultado, eleccion.potencia, () => finalizarDisparo(eleccion, desenlace.resultado, "player"));
    }
    function realizarDisparoRival() {
        if (animando)
            return;
        detenerCuentaRegresivaPortero();
        moviendoGuantes = false;
        guantesPortero.hidden = true;
        const eleccion = crearDisparoRival();
        const desenlace = calcularDisparoRival(eleccion);
        potenciaPlan.textContent = `Potencia CPU: ${eleccion.potencia}%`;
        animarDisparo(desenlace.balon, desenlace.portero, desenlace.resultado, eleccion.potencia, () => finalizarDisparo(eleccion, desenlace.resultado, "rival"));
    }
    async function enviarEleccionDisparoOnline(eleccion) {
        if (!servicioSalas || !salaOnline?.match || enviandoEleccionOnline)
            return;
        const indice = salaOnline.match.indiceDisparo;
        enviandoEleccionOnline = true;
        mostrarPaso("waiting");
        try {
            await servicioSalas.mutar(codigoSalaOnline, (sala) => {
                if (!sala || sala.status !== "playing" || sala.match?.indiceDisparo !== indice || sala.match.tiradorId !== servicioSalas?.uid)
                    return sala;
                const disparo = sala.shots?.[String(indice)];
                if (disparo && !disparo.eleccionDisparo)
                    disparo.eleccionDisparo = eleccion;
                return sala;
            });
        }
        finally {
            enviandoEleccionOnline = false;
        }
    }
    async function enviarEleccionPorteroOnline() {
        if (!servicioSalas || !salaOnline?.match || enviandoEleccionOnline)
            return;
        const indice = salaOnline.match.indiceDisparo;
        enviandoEleccionOnline = true;
        detenerCuentaRegresivaPortero();
        moviendoGuantes = false;
        guantesPortero.hidden = true;
        mostrarPaso("waiting");
        try {
            const eleccion = { x: puntoPorteroSeleccionado.x, y: puntoPorteroSeleccionado.y };
            await servicioSalas.mutar(codigoSalaOnline, (sala) => {
                if (!sala || sala.status !== "playing" || sala.match?.indiceDisparo !== indice || sala.match.porteroId !== servicioSalas?.uid)
                    return sala;
                const disparo = sala.shots?.[String(indice)];
                if (disparo && !disparo.eleccionPortero)
                    disparo.eleccionPortero = eleccion;
                return sala;
            });
        }
        finally {
            enviandoEleccionOnline = false;
        }
    }
    function tandaTerminada() {
        const disparosJugador = registros.length;
        const disparosRival = registrosRival.length;
        const marcadorJugador = goles(registros);
        const marcadorRival = goles(registrosRival);
        const restantesJugador = Math.max(0, TOTAL_DISPAROS - disparosJugador);
        const restantesRival = Math.max(0, TOTAL_DISPAROS - disparosRival);
        if (disparosJugador <= TOTAL_DISPAROS && disparosRival <= TOTAL_DISPAROS) {
            if (marcadorJugador > marcadorRival + restantesRival || marcadorRival > marcadorJugador + restantesJugador)
                return true;
            if (disparosJugador < TOTAL_DISPAROS || disparosRival < TOTAL_DISPAROS)
                return false;
        }
        if (disparosJugador !== disparosRival)
            return false;
        return disparosJugador === disparosRival && marcadorJugador !== marcadorRival;
    }
    function finalizarDisparo(eleccion, resultado, lado) {
        const registrosObjetivo = lado === "player" ? registros : registrosRival;
        registrosObjetivo.push({ ...eleccion, resultado });
        renderizarHistorial();
        actualizarMarcador();
        const exitoJugador = lado === "player" ? resultado === "goal" : resultado !== "goal";
        pasoResultado.classList.toggle("missed", !exitoJugador);
        if (lado === "player" && resultado === "goal") {
            tituloResultado.textContent = "¡Gol!";
            detalleResultado.textContent = eleccion.potencia > 88 ? "La potencia superó la reacción del portero." : "Colocación precisa: el portero no llegó.";
            estadoLienzo.textContent = "GOL";
        }
        else if (lado === "player" && resultado === "saved") {
            tituloResultado.textContent = "Te lo pararon";
            detalleResultado.textContent = "El portero leyó tu intención y rechazó el balón hacia el campo.";
            estadoLienzo.textContent = "PARADA DEL PORTERO";
        }
        else if (lado === "player") {
            tituloResultado.textContent = "Fuera";
            detalleResultado.textContent = "El disparo arriesgó demasiado y no encontró la portería.";
            estadoLienzo.textContent = "DISPARO FUERA";
        }
        else if (resultado === "saved") {
            tituloResultado.textContent = "¡La paraste!";
            detalleResultado.textContent = "Tu estirada alcanzó el balón y lo rechazó fuera de la portería.";
            estadoLienzo.textContent = "¡PARADA TUYA!";
        }
        else if (resultado === "miss") {
            tituloResultado.textContent = "¡Falló la CPU!";
            detalleResultado.textContent = "El lanzamiento rival salió fuera de la portería.";
            estadoLienzo.textContent = "RIVAL FUERA";
        }
        else {
            tituloResultado.textContent = "Gol de la CPU";
            detalleResultado.textContent = "El lanzamiento rival superó la estirada de tu portero.";
            estadoLienzo.textContent = "GOL RIVAL";
        }
        resultadoEnVivo.textContent = `${tituloResultado.textContent}. ${detalleResultado.textContent}`;
        accionSiguiente = tandaTerminada() ? "finish" : lado === "player" ? "save" : "shoot";
        elemento("nextShot").textContent = accionSiguiente === "finish"
            ? "Ver resultado →"
            : accionSiguiente === "save"
                ? "Defender penalti →"
                : "Siguiente ronda →";
        mostrarPaso("result");
    }
    function mostrarResultadoOnline(disparo) {
        if (!disparo.resultado || !servicioSalas)
            return;
        cargarRegistrosOnline(salaOnline);
        renderizarHistorial();
        actualizarMarcador();
        const resultado = disparo.resultado.resultado;
        const lanzamientoPropio = disparo.tiradorId === servicioSalas.uid;
        const exitoJugador = lanzamientoPropio ? resultado === "goal" : resultado !== "goal";
        pasoResultado.classList.toggle("missed", !exitoJugador);
        if (lanzamientoPropio && resultado === "goal") {
            tituloResultado.textContent = "¡Gol!";
            detalleResultado.textContent = "Tu lanzamiento superó la elección del portero rival.";
            estadoLienzo.textContent = "GOL";
        }
        else if (lanzamientoPropio && resultado === "saved") {
            tituloResultado.textContent = "Te lo pararon";
            detalleResultado.textContent = "El portero rival alcanzó el balón.";
            estadoLienzo.textContent = "PARADA DEL PORTERO";
        }
        else if (lanzamientoPropio) {
            tituloResultado.textContent = "Fuera";
            detalleResultado.textContent = "El disparo no encontró la portería.";
            estadoLienzo.textContent = "DISPARO FUERA";
        }
        else if (resultado === "saved") {
            tituloResultado.textContent = "¡La paraste!";
            detalleResultado.textContent = "Tu estirada alcanzó el lanzamiento rival.";
            estadoLienzo.textContent = "¡PARADA TUYA!";
        }
        else if (resultado === "miss") {
            tituloResultado.textContent = "¡Falló el rival!";
            detalleResultado.textContent = "El lanzamiento rival salió fuera.";
            estadoLienzo.textContent = "RIVAL FUERA";
        }
        else {
            tituloResultado.textContent = "Gol rival";
            detalleResultado.textContent = "El lanzamiento superó tu estirada.";
            estadoLienzo.textContent = "GOL RIVAL";
        }
        resultadoEnVivo.textContent = `${tituloResultado.textContent}. ${detalleResultado.textContent}`;
        const todosLoVieron = Object.keys(disparo.reproducidoPor ?? {}).length >= 2;
        const botonSiguiente = elemento("nextShot");
        botonSiguiente.disabled = !todosLoVieron;
        botonSiguiente.textContent = todosLoVieron
            ? tandaTerminada() ? "Ver resultado →" : "Continuar →"
            : "Esperando animación rival...";
        mostrarPaso("result");
    }
    async function confirmarResultadoReproducido(indice) {
        if (!servicioSalas)
            return;
        try {
            await servicioSalas.mutar(codigoSalaOnline, (sala) => {
                const disparo = sala?.shots?.[String(indice)];
                if (!sala || sala.status !== "playing" || sala.match?.indiceDisparo !== indice || !disparo?.resultado)
                    return sala;
                disparo.reproducidoPor || (disparo.reproducidoPor = {});
                disparo.reproducidoPor[servicioSalas?.uid ?? ""] = true;
                return sala;
            });
        }
        catch {
            detalleResultado.textContent = "Resultado guardado, pero no se pudo confirmar la animación. Revisa la conexión.";
        }
    }
    function reproducirResultadoOnline(indice, disparo) {
        if (!disparo.resultado || !disparo.eleccionDisparo)
            return;
        cargarRegistrosOnline(salaOnline);
        renderizarHistorial();
        actualizarMarcador();
        if (indiceOnlineAnimado === indice) {
            if (!animando)
                mostrarResultadoOnline(disparo);
            return;
        }
        indiceOnlineAnimado = indice;
        detenerCuentaRegresivaPortero();
        guantesPortero.hidden = true;
        animarDisparo(disparo.resultado.balon, disparo.resultado.portero, disparo.resultado.resultado, disparo.resultado.potencia, () => {
            if (salaOnline?.status !== "playing" || salaOnline.match?.indiceDisparo !== indice)
                return;
            mostrarResultadoOnline(disparo);
            void confirmarResultadoReproducido(indice);
        });
    }
    function tandaTerminadaEnSala(sala) {
        const porAsiento = { home: [], away: [] };
        Object.entries(sala.shots ?? {}).sort(([a], [b]) => Number(a) - Number(b)).forEach(([, disparo]) => {
            if (!disparo.eleccionDisparo || !disparo.resultado)
                return;
            const asiento = sala.players[disparo.tiradorId]?.asiento;
            if (asiento)
                porAsiento[asiento].push({ ...disparo.eleccionDisparo, resultado: disparo.resultado.resultado });
        });
        const disparosLocal = porAsiento.home.length;
        const disparosVisitante = porAsiento.away.length;
        const golesLocal = goles(porAsiento.home);
        const golesVisitante = goles(porAsiento.away);
        const restantesLocal = Math.max(0, TOTAL_DISPAROS - disparosLocal);
        const restantesVisitante = Math.max(0, TOTAL_DISPAROS - disparosVisitante);
        if (disparosLocal <= TOTAL_DISPAROS && disparosVisitante <= TOTAL_DISPAROS) {
            if (golesLocal > golesVisitante + restantesVisitante || golesVisitante > golesLocal + restantesLocal)
                return true;
            if (disparosLocal < TOTAL_DISPAROS || disparosVisitante < TOTAL_DISPAROS)
                return false;
        }
        if (disparosLocal !== disparosVisitante)
            return false;
        return golesLocal !== golesVisitante;
    }
    async function avanzarDisparoOnline() {
        if (!servicioSalas || !salaOnline?.match)
            return;
        const indice = salaOnline.match.indiceDisparo;
        elemento("nextShot").disabled = true;
        try {
            await servicioSalas.mutar(codigoSalaOnline, (sala) => {
                var _a, _b;
                if (!sala || sala.status !== "playing" || sala.match?.indiceDisparo !== indice || sala.match.fase !== "result")
                    return sala;
                const disparoActual = sala.shots?.[String(indice)];
                if (Object.keys(disparoActual?.reproducidoPor ?? {}).length < 2)
                    return sala;
                if (tandaTerminadaEnSala(sala)) {
                    sala.status = "finished";
                    return sala;
                }
                const siguiente = indice + 1;
                const asientoTirador = siguiente % 2 === 0 ? "home" : "away";
                const tirador = jugadorPorAsiento(asientoTirador, sala);
                const portero = jugadorPorAsiento(asientoTirador === "home" ? "away" : "home", sala);
                if (!tirador || !portero)
                    return sala;
                sala.match = { indiceDisparo: siguiente, fase: "choosing", tiradorId: tirador[0], porteroId: portero[0] };
                sala.shots || (sala.shots = {});
                (_a = sala.shots)[_b = String(siguiente)] || (_a[_b] = { tiradorId: tirador[0], porteroId: portero[0] });
                return sala;
            });
        }
        finally {
            elemento("nextShot").disabled = false;
        }
    }
    function mostrarResumen() {
        const marcadorJugador = goles(registros);
        const marcadorRival = goles(registrosRival);
        const ganado = marcadorJugador > marcadorRival;
        elemento("summaryScore").textContent = `${marcadorJugador} - ${marcadorRival}`;
        const abandonoRival = modoJuego === "online" && Boolean(salaOnline?.abandonoId) && salaOnline?.abandonoId !== servicioSalas?.uid;
        const titulo = abandonoRival
            ? "El rival salió"
            : ganado
                ? "¡Ganaste la tanda!"
                : modoJuego === "online" ? "El rival gana la tanda" : "La CPU gana la tanda";
        const texto = abandonoRival
            ? "La partida terminó porque el otro jugador abandonó la sala."
            : ganado
                ? `Completaste ${registros.length} lanzamientos y detuviste ${registrosRival.filter((registro) => registro.resultado === "saved").length}.`
                : modoJuego === "online" ? "La tanda terminó con ventaja para tu rival." : "Alterna tus lanzamientos y espera un poco más antes de decidir la estirada del portero.";
        elemento("summaryTitle").textContent = titulo;
        elemento("summaryText").textContent = texto;
        if (modoJuego === "cpu")
            guardarEstadisticas(marcadorJugador, registrosRival.filter((registro) => registro.resultado === "saved").length, ganado);
        elemento("restartGame").textContent = modoJuego === "online" ? "Volver al inicio ↻" : "Jugar otra tanda ↻";
        mostrarPaso("summary");
    }
    function guardarEstadisticas(anotados, paradas, ganado) {
        try {
            const clave = "penalfut_stats_v1";
            const actuales = JSON.parse(localStorage.getItem(clave) || "null");
            localStorage.setItem(clave, JSON.stringify({
                rounds: (actuales?.rounds ?? 0) + 1,
                goals: (actuales?.goals ?? 0) + anotados,
                saves: (actuales?.saves ?? 0) + paradas,
                wins: (actuales?.wins ?? 0) + (ganado ? 1 : 0),
                best: Math.max(actuales?.best ?? 0, anotados),
            }));
        }
        catch {
            // La tanda funciona aunque el almacenamiento esté bloqueado.
        }
    }
    function volverInicioOnline(mantenerSuscripcion = false) {
        detenerCuentaRegresivaPortero();
        if (!mantenerSuscripcion) {
            desuscribirSala?.();
            desuscribirSala = null;
        }
        salaOnline = null;
        codigoSalaOnline = "";
        indiceOnlineAnimado = -1;
        indiceOnlinePreparado = -1;
        enviandoEleccionOnline = false;
        pantallaJuego.hidden = true;
        pantallaInicio.hidden = false;
        lobbyOnline.hidden = true;
        configuracionOnline.hidden = false;
        opcionesDificultad.hidden = true;
        botonIniciarCPU.hidden = true;
        botonSalirPartidaOnline.hidden = true;
    }
    async function salirSalaOnline() {
        if (!servicioSalas || !codigoSalaOnline) {
            volverInicioOnline();
            return;
        }
        const codigo = codigoSalaOnline;
        const uid = servicioSalas.uid;
        try {
            await servicioSalas.mutar(codigo, (sala) => {
                if (!sala?.players?.[uid])
                    return sala;
                if (sala.status === "lobby") {
                    if (sala.hostId === uid)
                        return null;
                    delete sala.players[uid];
                    return sala;
                }
                if (sala.status === "playing") {
                    sala.status = "finished";
                    sala.abandonoId = uid;
                }
                return sala;
            });
        }
        catch {
            // La interfaz local debe poder salir aunque se haya perdido la conexión.
        }
        volverInicioOnline();
        mostrarMensajeOnline("Saliste de la sala.");
    }
    function puntoPorteria(punto) {
        return {
            x: PORTERIA.x + ((punto.x + 1) / 2) * PORTERIA.ancho,
            y: PORTERIA.y + punto.y * PORTERIA.alto,
        };
    }
    function poligono(contextoDibujo, puntos, color) {
        contextoDibujo.fillStyle = color;
        contextoDibujo.beginPath();
        puntos.forEach((punto, indice) => {
            if (indice === 0)
                contextoDibujo.moveTo(punto.x, punto.y);
            else
                contextoDibujo.lineTo(punto.x, punto.y);
        });
        contextoDibujo.closePath();
        contextoDibujo.fill();
    }
    function dibujarPortero(contextoDibujo, posicion) {
        const direccion = Math.sign(posicionPortero.x);
        const alcance = direccion * estiradaPortero;
        const escalaPortero = 0.64;
        const centroNeutral = PORTERIA.y + PORTERIA.alto * 0.53;
        const desplazamientoVertical = (posicion.y - centroNeutral) * 0.72;
        const apoyoEnLinea = PORTERIA.y + PORTERIA.alto - 66 * escalaPortero;
        contextoDibujo.save();
        contextoDibujo.fillStyle = `rgba(2, 8, 5, ${0.5 - estiradaPortero * 0.18})`;
        contextoDibujo.filter = "blur(3px)";
        contextoDibujo.beginPath();
        contextoDibujo.ellipse(posicion.x, PORTERIA.y + PORTERIA.alto + 3, 28 + estiradaPortero * 18, 6, 0, 0, Math.PI * 2);
        contextoDibujo.fill();
        contextoDibujo.filter = "none";
        contextoDibujo.translate(posicion.x, apoyoEnLinea + desplazamientoVertical);
        contextoDibujo.rotate(alcance * 0.92);
        contextoDibujo.scale(escalaPortero, escalaPortero * (1 + estiradaPortero * 0.28));
        if (estiradaPortero > 0.08) {
            contextoDibujo.strokeStyle = `rgba(217, 255, 114, ${estiradaPortero * 0.42})`;
            contextoDibujo.lineWidth = 4;
            contextoDibujo.lineCap = "round";
            [-24, 0, 24].forEach((x, indice) => {
                contextoDibujo.beginPath();
                contextoDibujo.moveTo(x, 28 + indice * 8);
                contextoDibujo.lineTo(x, 72 + indice * 10);
                contextoDibujo.stroke();
            });
        }
        const pieIzquierdo = {
            x: -28 + (13) * estiradaPortero,
            y: 66 + 12 * estiradaPortero,
        };
        const pieDerecho = {
            x: 28 - (13) * estiradaPortero,
            y: 66 + 5 * estiradaPortero,
        };
        contextoDibujo.lineCap = "round";
        contextoDibujo.strokeStyle = "#e76a18";
        contextoDibujo.lineWidth = 17;
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(-12, 25);
        contextoDibujo.lineTo(pieIzquierdo.x, pieIzquierdo.y - 5);
        contextoDibujo.stroke();
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(12, 25);
        contextoDibujo.lineTo(pieDerecho.x, pieDerecho.y - 5);
        contextoDibujo.stroke();
        contextoDibujo.strokeStyle = "#f5f7ef";
        contextoDibujo.lineWidth = 10;
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(pieIzquierdo.x, pieIzquierdo.y - 11);
        contextoDibujo.lineTo(pieIzquierdo.x, pieIzquierdo.y);
        contextoDibujo.stroke();
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(pieDerecho.x, pieDerecho.y - 11);
        contextoDibujo.lineTo(pieDerecho.x, pieDerecho.y);
        contextoDibujo.stroke();
        contextoDibujo.strokeStyle = "#e9422e";
        contextoDibujo.lineWidth = 7;
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(pieIzquierdo.x - 3, pieIzquierdo.y);
        contextoDibujo.lineTo(pieIzquierdo.x - 13, pieIzquierdo.y + 2);
        contextoDibujo.stroke();
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(pieDerecho.x + 3, pieDerecho.y);
        contextoDibujo.lineTo(pieDerecho.x + 13, pieDerecho.y + 2);
        contextoDibujo.stroke();
        const camisetaPortero = contextoDibujo.createLinearGradient(-28, -24, 30, 34);
        camisetaPortero.addColorStop(0, "#ffd438");
        camisetaPortero.addColorStop(0.5, "#ff9a19");
        camisetaPortero.addColorStop(1, "#e55b16");
        poligono(contextoDibujo, [
            { x: -29, y: -24 }, { x: 29, y: -24 }, { x: 24, y: 31 },
            { x: 12, y: 38 }, { x: -12, y: 38 }, { x: -24, y: 31 },
        ], camisetaPortero);
        contextoDibujo.strokeStyle = "#fff7bd99";
        contextoDibujo.lineWidth = 2;
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(-22, -18);
        contextoDibujo.lineTo(-18, 29);
        contextoDibujo.stroke();
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(22, -18);
        contextoDibujo.lineTo(18, 29);
        contextoDibujo.stroke();
        contextoDibujo.fillStyle = "#b92d1d";
        contextoDibujo.fillRect(-24, 27, 48, 10);
        contextoDibujo.fillStyle = "#fff8dc";
        contextoDibujo.font = "900 20px Arial";
        contextoDibujo.textAlign = "center";
        contextoDibujo.fillText("1", 0, 16);
        const manoIzquierda = {
            x: -61 + 47 * estiradaPortero,
            y: -10 - 82 * estiradaPortero,
        };
        const manoDerecha = {
            x: 61 - 47 * estiradaPortero,
            y: -10 - 73 * estiradaPortero,
        };
        const codoIzquierdo = {
            x: -42 + 27 * estiradaPortero,
            y: -5 - 48 * estiradaPortero,
        };
        const codoDerecho = {
            x: 42 - 27 * estiradaPortero,
            y: -5 - 43 * estiradaPortero,
        };
        contextoDibujo.strokeStyle = "#f58b18";
        contextoDibujo.lineWidth = 16;
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(-21, -14);
        contextoDibujo.lineTo(codoIzquierdo.x, codoIzquierdo.y);
        contextoDibujo.lineTo(manoIzquierda.x, manoIzquierda.y);
        contextoDibujo.stroke();
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(21, -14);
        contextoDibujo.lineTo(codoDerecho.x, codoDerecho.y);
        contextoDibujo.lineTo(manoDerecha.x, manoDerecha.y);
        contextoDibujo.stroke();
        [manoIzquierda, manoDerecha].forEach((mano) => {
            const guante = contextoDibujo.createLinearGradient(mano.x - 10, mano.y - 8, mano.x + 10, mano.y + 8);
            guante.addColorStop(0, "#fff36a");
            guante.addColorStop(1, "#e94b2d");
            contextoDibujo.fillStyle = guante;
            contextoDibujo.strokeStyle = "#9b2b25";
            contextoDibujo.lineWidth = 3;
            contextoDibujo.beginPath();
            contextoDibujo.ellipse(mano.x, mano.y, 13, 9, alcance * 0.2, 0, Math.PI * 2);
            contextoDibujo.fill();
            contextoDibujo.stroke();
        });
        contextoDibujo.fillStyle = "#d99a61";
        contextoDibujo.fillRect(-7, -35, 14, 12);
        const piel = contextoDibujo.createRadialGradient(-6, -49, 4, 0, -45, 20);
        piel.addColorStop(0, "#ffd29a");
        piel.addColorStop(1, "#cf874e");
        contextoDibujo.fillStyle = piel;
        contextoDibujo.beginPath();
        contextoDibujo.ellipse(0, -48, 18, 21, 0, 0, Math.PI * 2);
        contextoDibujo.fill();
        contextoDibujo.fillStyle = "#6f371d";
        contextoDibujo.beginPath();
        contextoDibujo.arc(0, -54, 18, Math.PI, Math.PI * 2);
        contextoDibujo.fill();
        contextoDibujo.fillRect(-18, -56, 36, 8);
        contextoDibujo.fillStyle = "#38251c";
        contextoDibujo.beginPath();
        contextoDibujo.arc(-6, -47, 1.8, 0, Math.PI * 2);
        contextoDibujo.arc(6, -47, 1.8, 0, Math.PI * 2);
        contextoDibujo.fill();
        contextoDibujo.strokeStyle = "#8b4c35";
        contextoDibujo.lineWidth = 1.5;
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(-5, -38);
        contextoDibujo.quadraticCurveTo(0, -35, 5, -38);
        contextoDibujo.stroke();
        contextoDibujo.fillStyle = "#ffffff55";
        contextoDibujo.beginPath();
        contextoDibujo.ellipse(-7, -55, 4, 6, -0.45, 0, Math.PI * 2);
        contextoDibujo.fill();
        contextoDibujo.restore();
    }
    function dibujarJugador(contextoDibujo) {
        const carrera = Math.min(1, progresoDisparo / 0.38);
        const fasePatada = Math.max(0, Math.min(1, (progresoDisparo - 0.12) / 0.52));
        const x = 70 + carrera * 225;
        const y = 565 - carrera * 17;
        const patada = Math.sin(fasePatada * Math.PI);
        contextoDibujo.save();
        contextoDibujo.translate(x, y);
        contextoDibujo.scale(0.76, 0.76);
        contextoDibujo.fillStyle = "#02080570";
        contextoDibujo.filter = "blur(3px)";
        contextoDibujo.beginPath();
        contextoDibujo.ellipse(5, 67, 42, 10, 0, 0, Math.PI * 2);
        contextoDibujo.fill();
        contextoDibujo.filter = "none";
        const pieApoyo = { x: -14 - progresoDisparo * 6, y: 66 };
        const pieGolpeo = { x: 22 + patada * 55, y: 61 - patada * 125 };
        contextoDibujo.strokeStyle = "#e8a866";
        contextoDibujo.lineWidth = 15;
        contextoDibujo.lineCap = "round";
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(-9, 13);
        contextoDibujo.lineTo(pieApoyo.x, 38);
        contextoDibujo.stroke();
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(9, 13);
        contextoDibujo.lineTo(pieGolpeo.x - 5, pieGolpeo.y - 22);
        contextoDibujo.stroke();
        contextoDibujo.strokeStyle = "#f5f7ef";
        contextoDibujo.lineWidth = 13;
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(pieApoyo.x, 35);
        contextoDibujo.lineTo(pieApoyo.x, 61);
        contextoDibujo.stroke();
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(pieGolpeo.x - 5, pieGolpeo.y - 24);
        contextoDibujo.lineTo(pieGolpeo.x, pieGolpeo.y - 3);
        contextoDibujo.stroke();
        contextoDibujo.strokeStyle = ladoActivo === "rival" ? "#ca2934" : "#17a59a";
        contextoDibujo.lineWidth = 8;
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(pieApoyo.x, 63);
        contextoDibujo.lineTo(pieApoyo.x - 15, 65);
        contextoDibujo.stroke();
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(pieGolpeo.x, pieGolpeo.y);
        contextoDibujo.lineTo(pieGolpeo.x + 15, pieGolpeo.y + 2);
        contextoDibujo.stroke();
        poligono(contextoDibujo, [
            { x: -23, y: -5 }, { x: 23, y: -5 }, { x: 20, y: 18 },
            { x: 5, y: 21 }, { x: 0, y: 13 }, { x: -5, y: 21 }, { x: -20, y: 18 },
        ], "#f4f2e7");
        contextoDibujo.strokeStyle = "#d6d4ca";
        contextoDibujo.lineWidth = 2;
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(-21, 4);
        contextoDibujo.lineTo(21, 4);
        contextoDibujo.stroke();
        const camiseta = contextoDibujo.createLinearGradient(-30, -64, 28, 10);
        camiseta.addColorStop(0, ladoActivo === "rival" ? "#c32835" : "#0a315f");
        camiseta.addColorStop(0.52, ladoActivo === "rival" ? "#ef4c48" : "#155387");
        camiseta.addColorStop(1, ladoActivo === "rival" ? "#7e1829" : "#061d43");
        poligono(contextoDibujo, [
            { x: -25, y: -58 }, { x: -34, y: -45 }, { x: -23, y: -35 },
            { x: -20, y: 4 }, { x: 20, y: 4 }, { x: 23, y: -35 },
            { x: 34, y: -45 }, { x: 25, y: -58 },
        ], camiseta);
        contextoDibujo.fillStyle = "#f2c72e";
        contextoDibujo.fillRect(-5, -58, 10, 62);
        contextoDibujo.fillStyle = "#ffd849";
        contextoDibujo.fillRect(-25, -58, 8, 47);
        contextoDibujo.fillRect(17, -58, 8, 47);
        contextoDibujo.strokeStyle = "#ffffff5c";
        contextoDibujo.lineWidth = 2;
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(-18, -52);
        contextoDibujo.quadraticCurveTo(0, -45, 18, -52);
        contextoDibujo.stroke();
        contextoDibujo.fillStyle = "#f7f8ec";
        contextoDibujo.font = "900 19px Arial";
        contextoDibujo.textAlign = "center";
        contextoDibujo.fillText(ladoActivo === "rival" ? "10" : "9", 0, -24);
        contextoDibujo.strokeStyle = "#e8a866";
        contextoDibujo.lineWidth = 11;
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(-27, -45);
        contextoDibujo.lineTo(-39 - patada * 6, -2);
        contextoDibujo.stroke();
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(27, -45);
        contextoDibujo.lineTo(41 + patada * 8, -9);
        contextoDibujo.stroke();
        contextoDibujo.fillStyle = "#d38a52";
        contextoDibujo.fillRect(-7, -71, 14, 12);
        const piel = contextoDibujo.createRadialGradient(-6, -87, 4, 0, -84, 20);
        piel.addColorStop(0, "#ffd197");
        piel.addColorStop(1, "#d1874e");
        contextoDibujo.fillStyle = piel;
        contextoDibujo.beginPath();
        contextoDibujo.ellipse(0, -86, 18, 21, 0, 0, Math.PI * 2);
        contextoDibujo.fill();
        contextoDibujo.fillStyle = "#e6b334";
        contextoDibujo.beginPath();
        contextoDibujo.arc(0, -91, 18, Math.PI, Math.PI * 2);
        contextoDibujo.fill();
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(-18, -92);
        contextoDibujo.lineTo(-13, -104);
        contextoDibujo.lineTo(-5, -99);
        contextoDibujo.lineTo(2, -106);
        contextoDibujo.lineTo(10, -99);
        contextoDibujo.lineTo(18, -93);
        contextoDibujo.fill();
        contextoDibujo.fillStyle = "#ffffff50";
        contextoDibujo.beginPath();
        contextoDibujo.ellipse(-7, -92, 4, 6, -0.4, 0, Math.PI * 2);
        contextoDibujo.fill();
        contextoDibujo.restore();
    }
    function dibujarBalon(contextoDibujo, posicion) {
        const radio = radioBalon;
        contextoDibujo.save();
        contextoDibujo.translate(posicion.x, posicion.y);
        contextoDibujo.rotate(progresoDisparo * 11);
        contextoDibujo.beginPath();
        contextoDibujo.arc(0, 0, radio, 0, Math.PI * 2);
        contextoDibujo.clip();
        const cuero = contextoDibujo.createRadialGradient(-radio * 0.38, -radio * 0.42, radio * 0.08, 0, 0, radio);
        cuero.addColorStop(0, "#ffffff");
        cuero.addColorStop(0.72, "#e7ece8");
        cuero.addColorStop(1, "#aeb9b2");
        contextoDibujo.fillStyle = cuero;
        contextoDibujo.fillRect(-radio, -radio, radio * 2, radio * 2);
        const radioPanel = radio * 0.31;
        const dibujarPanel = (x, y, tamano) => {
            contextoDibujo.fillStyle = "#15231c";
            contextoDibujo.strokeStyle = "#07100c";
            contextoDibujo.lineWidth = Math.max(0.7, radio * 0.05);
            contextoDibujo.beginPath();
            for (let ladoPoligono = 0; ladoPoligono < 5; ladoPoligono += 1) {
                const angulo = -Math.PI / 2 + (ladoPoligono * Math.PI * 2) / 5;
                const puntoX = x + Math.cos(angulo) * tamano;
                const puntoY = y + Math.sin(angulo) * tamano;
                if (ladoPoligono === 0)
                    contextoDibujo.moveTo(puntoX, puntoY);
                else
                    contextoDibujo.lineTo(puntoX, puntoY);
            }
            contextoDibujo.closePath();
            contextoDibujo.fill();
            contextoDibujo.stroke();
        };
        dibujarPanel(0, 0, radioPanel);
        for (let indice = 0; indice < 5; indice += 1) {
            const angulo = -Math.PI / 2 + (indice * Math.PI * 2) / 5;
            const x = Math.cos(angulo) * radio * 0.72;
            const y = Math.sin(angulo) * radio * 0.72;
            contextoDibujo.strokeStyle = "#7c8981";
            contextoDibujo.lineWidth = Math.max(0.6, radio * 0.045);
            contextoDibujo.beginPath();
            contextoDibujo.moveTo(Math.cos(angulo) * radioPanel, Math.sin(angulo) * radioPanel);
            contextoDibujo.lineTo(x, y);
            contextoDibujo.stroke();
            dibujarPanel(x, y, radio * 0.2);
        }
        contextoDibujo.restore();
        contextoDibujo.strokeStyle = "#ffffff99";
        contextoDibujo.lineWidth = Math.max(1, radio * 0.08);
        contextoDibujo.beginPath();
        contextoDibujo.arc(posicion.x, posicion.y, radio, Math.PI * 1.08, Math.PI * 1.55);
        contextoDibujo.stroke();
    }
    function dibujarEscena() {
        const contextoDibujo = contexto;
        const ancho = lienzo.width;
        const alto = lienzo.height;
        contextoDibujo.clearRect(0, 0, ancho, alto);
        const cielo = contextoDibujo.createLinearGradient(0, 0, 0, 178);
        cielo.addColorStop(0, "#020713");
        cielo.addColorStop(0.55, "#071a31");
        cielo.addColorStop(1, "#16405b");
        contextoDibujo.fillStyle = cielo;
        contextoDibujo.fillRect(0, 0, ancho, 180);
        const resplandor = contextoDibujo.createRadialGradient(ancho / 2, 96, 5, ancho / 2, 96, 330);
        resplandor.addColorStop(0, "#7fd3ff42");
        resplandor.addColorStop(1, "#7fd3ff00");
        contextoDibujo.fillStyle = resplandor;
        contextoDibujo.fillRect(0, 0, ancho, 240);
        contextoDibujo.fillStyle = "#02060d";
        poligono(contextoDibujo, [
            { x: 0, y: 0 }, { x: ancho, y: 0 }, { x: ancho, y: 22 },
            { x: 625, y: 37 }, { x: 95, y: 37 }, { x: 0, y: 22 },
        ], "#02060d");
        contextoDibujo.strokeStyle = "#34445b";
        contextoDibujo.lineWidth = 3;
        for (let x = 42; x < ancho; x += 84) {
            contextoDibujo.beginPath();
            contextoDibujo.moveTo(x, 3);
            contextoDibujo.lineTo(x + 44, 36);
            contextoDibujo.stroke();
        }
        [62, ancho - 62].forEach((focoX) => {
            const haciaCentro = focoX < ancho / 2 ? 1 : -1;
            const haz = contextoDibujo.createLinearGradient(focoX, 26, focoX + haciaCentro * 180, 340);
            haz.addColorStop(0, "#dff7ff24");
            haz.addColorStop(1, "#dff7ff00");
            poligono(contextoDibujo, [
                { x: focoX - 25, y: 25 }, { x: focoX + 25, y: 25 },
                { x: focoX + haciaCentro * 245 + 90, y: 390 }, { x: focoX + haciaCentro * 245 - 90, y: 390 },
            ], haz);
            contextoDibujo.save();
            contextoDibujo.shadowColor = "#dff8ff";
            contextoDibujo.shadowBlur = 16;
            contextoDibujo.fillStyle = "#eaffff";
            for (let fila = 0; fila < 2; fila += 1) {
                for (let columna = 0; columna < 5; columna += 1) {
                    contextoDibujo.fillRect(focoX - 21 + columna * 10, 17 + fila * 9, 7, 6);
                }
            }
            contextoDibujo.restore();
        });
        const gradas = contextoDibujo.createLinearGradient(0, 35, 0, 150);
        gradas.addColorStop(0, "#10213e");
        gradas.addColorStop(0.5, "#183d65");
        gradas.addColorStop(1, "#071224");
        contextoDibujo.fillStyle = gradas;
        contextoDibujo.fillRect(0, 36, ancho, 113);
        contextoDibujo.fillStyle = "#ffffff12";
        for (let fila = 0; fila < 7; fila += 1)
            contextoDibujo.fillRect(0, 42 + fila * 15, ancho, 2);
        const coloresPublico = ["#dcecff", "#5d8fd8", "#efc63d", "#e74949", "#78c9be", "#203e72"];
        for (let fila = 0; fila < 7; fila += 1) {
            for (let columna = 0; columna < 49; columna += 1) {
                const espectadorX = columna * 15 - (fila % 2) * 7;
                const espectadorY = 45 + fila * 15;
                const indiceColor = (fila * 11 + columna * 7) % coloresPublico.length;
                contextoDibujo.fillStyle = ["#c58d62", "#8f5f40", "#e0ad80"][(fila + columna) % 3];
                contextoDibujo.beginPath();
                contextoDibujo.arc(espectadorX + 4, espectadorY - 3, 2.6, 0, Math.PI * 2);
                contextoDibujo.fill();
                contextoDibujo.fillStyle = coloresPublico[indiceColor];
                contextoDibujo.fillRect(espectadorX, espectadorY, 8, 7);
                if ((columna + fila * 3) % 17 === 0) {
                    contextoDibujo.fillStyle = indiceColor % 2 ? "#c9ff4a" : "#f4f7ff";
                    contextoDibujo.fillRect(espectadorX - 3, espectadorY - 9, 14, 3);
                }
            }
        }
        contextoDibujo.fillStyle = "#07101e";
        contextoDibujo.fillRect(0, 71, ancho, 5);
        contextoDibujo.fillRect(0, 122, ancho, 5);
        contextoDibujo.strokeStyle = "#93acc04d";
        contextoDibujo.lineWidth = 1;
        for (let x = 0; x <= ancho; x += 24) {
            contextoDibujo.beginPath();
            contextoDibujo.moveTo(x, 122);
            contextoDibujo.lineTo(x, 146);
            contextoDibujo.stroke();
        }
        const barrera = contextoDibujo.createLinearGradient(0, 129, 0, 163);
        barrera.addColorStop(0, "#0b1f34");
        barrera.addColorStop(1, "#020912");
        contextoDibujo.fillStyle = barrera;
        contextoDibujo.fillRect(0, 128, ancho, 36);
        contextoDibujo.fillStyle = "#c9ff4a";
        contextoDibujo.fillRect(0, 128, ancho, 3);
        contextoDibujo.font = "900 14px Manrope, Arial";
        contextoDibujo.textAlign = "center";
        for (let panel = 0; panel < 6; panel += 1) {
            contextoDibujo.fillStyle = panel % 2 ? "#eaf2ff" : "#c9ff4a";
            contextoDibujo.fillText(panel % 2 ? "JUEGOS Y MÁS FÚTBOL" : "PENALFUT", 60 + panel * 120, 152);
            contextoDibujo.fillStyle = "#ffffff20";
            contextoDibujo.fillRect(panel * 120 + 119, 133, 1, 24);
        }
        const campo = contextoDibujo.createLinearGradient(0, 154, 0, alto);
        campo.addColorStop(0, "#167b37");
        campo.addColorStop(0.45, "#15963b");
        campo.addColorStop(1, "#08712d");
        contextoDibujo.fillStyle = campo;
        contextoDibujo.fillRect(0, 164, ancho, alto - 164);
        for (let franja = 0; franja < 10; franja += 1) {
            const xSuperiorA = ancho / 2 + (franja - 5) * 34;
            const xSuperiorB = ancho / 2 + (franja - 4) * 34;
            const xInferiorA = (franja - 1) * 90;
            const xInferiorB = franja * 90;
            poligono(contextoDibujo, [
                { x: xSuperiorA, y: 164 }, { x: xSuperiorB, y: 164 },
                { x: xInferiorB, y: alto }, { x: xInferiorA, y: alto },
            ], franja % 2 ? "#ffffff0a" : "#002c160d");
        }
        for (let fila = 0; fila < 8; fila += 1) {
            const y = 164 + fila * 76;
            contextoDibujo.fillStyle = fila % 2 ? "#ffffff08" : "#0032150b";
            contextoDibujo.fillRect(0, y, ancho, 76);
        }
        contextoDibujo.fillStyle = "#d7ffcf22";
        for (let brizna = 0; brizna < 190; brizna += 1) {
            const x = (brizna * 83) % ancho;
            const y = 170 + ((brizna * 137) % (alto - 180));
            contextoDibujo.fillRect(x, y, 1.4, 3 + (brizna % 3));
        }
        contextoDibujo.save();
        contextoDibujo.strokeStyle = "#efffeddd";
        contextoDibujo.shadowColor = "#dfffd477";
        contextoDibujo.shadowBlur = 3;
        contextoDibujo.lineWidth = 4;
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(0, 318);
        contextoDibujo.lineTo(ancho, 318);
        contextoDibujo.stroke();
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(0, 594);
        contextoDibujo.lineTo(ancho, 594);
        contextoDibujo.stroke();
        contextoDibujo.beginPath();
        contextoDibujo.arc(ancho / 2, 720, 205, Math.PI * 1.12, Math.PI * 1.88);
        contextoDibujo.stroke();
        contextoDibujo.fillStyle = "#f5fff1";
        contextoDibujo.beginPath();
        contextoDibujo.arc(ancho / 2, 499, 5, 0, Math.PI * 2);
        contextoDibujo.fill();
        contextoDibujo.restore();
        const porteria = PORTERIA;
        contextoDibujo.fillStyle = "#02071277";
        contextoDibujo.filter = "blur(5px)";
        contextoDibujo.fillRect(porteria.x - 5, porteria.y + porteria.alto + 8, porteria.ancho + 10, 16);
        contextoDibujo.filter = "none";
        const fondoRed = contextoDibujo.createLinearGradient(0, porteria.y, 0, porteria.y + porteria.alto);
        fondoRed.addColorStop(0, "#dff3ff2e");
        fondoRed.addColorStop(0.62, "#c8e6f51c");
        fondoRed.addColorStop(1, "#07172638");
        contextoDibujo.fillStyle = fondoRed;
        contextoDibujo.fillRect(porteria.x, porteria.y, porteria.ancho, porteria.alto);
        contextoDibujo.strokeStyle = "#f1f7f2a8";
        contextoDibujo.lineWidth = 1.5;
        for (let x = porteria.x; x <= porteria.x + porteria.ancho; x += 17) {
            contextoDibujo.beginPath();
            contextoDibujo.moveTo(x, porteria.y);
            contextoDibujo.lineTo(x, porteria.y + porteria.alto);
            contextoDibujo.stroke();
        }
        for (let y = porteria.y; y <= porteria.y + porteria.alto; y += 14) {
            contextoDibujo.beginPath();
            contextoDibujo.moveTo(porteria.x, y);
            contextoDibujo.lineTo(porteria.x + porteria.ancho, y);
            contextoDibujo.stroke();
        }
        contextoDibujo.strokeStyle = "#3b4a51a6";
        contextoDibujo.lineWidth = 12;
        contextoDibujo.lineCap = "square";
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(porteria.x + 5, porteria.y + 6);
        contextoDibujo.lineTo(porteria.x + porteria.ancho + 5, porteria.y + 6);
        contextoDibujo.moveTo(porteria.x + 5, porteria.y + 6);
        contextoDibujo.lineTo(porteria.x + 5, porteria.y + porteria.alto + 6);
        contextoDibujo.moveTo(porteria.x + porteria.ancho + 5, porteria.y + 6);
        contextoDibujo.lineTo(porteria.x + porteria.ancho + 5, porteria.y + porteria.alto + 6);
        contextoDibujo.stroke();
        contextoDibujo.save();
        contextoDibujo.strokeStyle = "#f7faf7";
        contextoDibujo.shadowColor = "#d8efff";
        contextoDibujo.shadowBlur = 5;
        contextoDibujo.lineWidth = 9;
        contextoDibujo.lineCap = "square";
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(porteria.x, porteria.y + porteria.alto);
        contextoDibujo.lineTo(porteria.x, porteria.y);
        contextoDibujo.lineTo(porteria.x + porteria.ancho, porteria.y);
        contextoDibujo.lineTo(porteria.x + porteria.ancho, porteria.y + porteria.alto);
        contextoDibujo.stroke();
        contextoDibujo.restore();
        contextoDibujo.strokeStyle = "#f5fff1e6";
        contextoDibujo.lineWidth = 5;
        contextoDibujo.beginPath();
        contextoDibujo.moveTo(0, porteria.y + porteria.alto + 2);
        contextoDibujo.lineTo(ancho, porteria.y + porteria.alto + 2);
        contextoDibujo.stroke();
        dibujarPortero(contextoDibujo, puntoPorteria(posicionPortero));
        dibujarJugador(contextoDibujo);
        const balon = posicionBalon ? puntoPorteria(posicionBalon) : { x: ancho / 2, y: 499 };
        const intensidadImpacto = Math.max(0, 1 - Math.abs(progresoDisparo - 0.38) / 0.065);
        if (intensidadImpacto > 0) {
            contextoDibujo.save();
            contextoDibujo.translate(ancho / 2, 499);
            contextoDibujo.strokeStyle = `rgba(210, 255, 111, ${intensidadImpacto * 0.9})`;
            contextoDibujo.lineWidth = 3;
            contextoDibujo.shadowColor = "#d9ff72";
            contextoDibujo.shadowBlur = 12;
            for (let rayo = 0; rayo < 8; rayo += 1) {
                const angulo = (rayo * Math.PI * 2) / 8;
                contextoDibujo.beginPath();
                contextoDibujo.moveTo(Math.cos(angulo) * 18, Math.sin(angulo) * 18);
                contextoDibujo.lineTo(Math.cos(angulo) * (27 + intensidadImpacto * 10), Math.sin(angulo) * (27 + intensidadImpacto * 10));
                contextoDibujo.stroke();
            }
            contextoDibujo.restore();
        }
        if (posicionBalon && progresoDisparo > 0.39) {
            contextoDibujo.save();
            contextoDibujo.globalCompositeOperation = "screen";
            contextoDibujo.strokeStyle = "#d7f5ff70";
            contextoDibujo.lineWidth = Math.max(2, radioBalon * 0.45);
            contextoDibujo.lineCap = "round";
            contextoDibujo.beginPath();
            contextoDibujo.moveTo(ancho / 2, 499);
            contextoDibujo.lineTo(balon.x, balon.y);
            contextoDibujo.stroke();
            for (let estela = 8; estela >= 1; estela -= 1) {
                const retraso = estela * 0.035;
                const x = balon.x + (ancho / 2 - balon.x) * retraso;
                const y = balon.y + (499 - balon.y) * retraso;
                contextoDibujo.fillStyle = `rgba(210, 244, 255, ${0.026 * (9 - estela)})`;
                contextoDibujo.beginPath();
                contextoDibujo.arc(x, y, radioBalon * (0.38 + estela * 0.055), 0, Math.PI * 2);
                contextoDibujo.fill();
            }
            contextoDibujo.restore();
        }
        const progresoVuelo = Math.max(0, (progresoDisparo - 0.38) / 0.62);
        contextoDibujo.fillStyle = `rgba(0, 0, 0, ${0.32 * (1 - progresoVuelo)})`;
        contextoDibujo.beginPath();
        contextoDibujo.ellipse(balon.x + 5, balon.y + radioBalon * 0.9, radioBalon * 1.25, radioBalon * 0.38, 0, 0, Math.PI * 2);
        contextoDibujo.fill();
        dibujarBalon(contextoDibujo, balon);
        const vineta = contextoDibujo.createRadialGradient(ancho / 2, alto * 0.47, alto * 0.23, ancho / 2, alto * 0.47, alto * 0.74);
        vineta.addColorStop(0, "#00000000");
        vineta.addColorStop(0.72, "#0000000a");
        vineta.addColorStop(1, "#01050d8a");
        contextoDibujo.fillStyle = vineta;
        contextoDibujo.fillRect(0, 0, ancho, alto);
    }
    document.querySelectorAll("[data-difficulty]").forEach((boton) => {
        boton.addEventListener("click", () => {
            dificultad = boton.dataset.difficulty;
            document.querySelectorAll("[data-difficulty]").forEach((opcion) => {
                const seleccionado = opcion === boton;
                opcion.classList.toggle("selected", seleccionado);
                opcion.setAttribute("aria-checked", String(seleccionado));
            });
        });
    });
    document.querySelectorAll("[data-game-mode]").forEach((boton) => {
        boton.addEventListener("click", () => {
            modoJuego = boton.dataset.gameMode;
            document.querySelectorAll("[data-game-mode]").forEach((opcion) => {
                const seleccionada = opcion === boton;
                opcion.classList.toggle("selected", seleccionada);
                opcion.setAttribute("aria-checked", String(seleccionada));
            });
            const online = modoJuego === "online";
            opcionesDificultad.hidden = online;
            configuracionOnline.hidden = !online;
            botonIniciarCPU.hidden = online;
            elemento("startDescription").textContent = online
                ? "Crea una sala privada o entra con un código. El anfitrión juega como local y lanza primero."
                : "La CPU estudia tus lanzamientos y también intentará engañarte cuando te toque defender la portería.";
            if (online)
                mostrarMensajeOnline("Conecta con otro jugador mediante Firebase.");
        });
    });
    botonIniciarCPU.addEventListener("click", iniciarJuego);
    elemento("createOnlineRoom").addEventListener("click", () => void crearSalaOnline());
    elemento("joinOnlineRoom").addEventListener("click", () => void unirseSalaOnline());
    botonIniciarOnline.addEventListener("click", () => void iniciarPartidaOnline());
    elemento("leaveOnlineLobby").addEventListener("click", () => void salirSalaOnline());
    botonSalirPartidaOnline.addEventListener("click", () => void salirSalaOnline());
    entradaCodigoOnline.addEventListener("input", () => {
        entradaCodigoOnline.value = entradaCodigoOnline.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    });
    botonDisparo.addEventListener("click", fijarEleccionActual);
    lienzo.addEventListener("click", () => {
        if (pasoActual !== "defend")
            fijarEleccionActual();
    });
    lienzo.addEventListener("pointerdown", (evento) => {
        if (pasoActual !== "defend" || animando)
            return;
        moviendoGuantes = true;
        lienzo.setPointerCapture(evento.pointerId);
        actualizarObjetivoPortero(evento.clientX, evento.clientY);
    });
    lienzo.addEventListener("pointermove", (evento) => {
        if (!moviendoGuantes || pasoActual !== "defend")
            return;
        actualizarObjetivoPortero(evento.clientX, evento.clientY);
    });
    lienzo.addEventListener("pointerup", (evento) => {
        if (!moviendoGuantes)
            return;
        moviendoGuantes = false;
        lienzo.releasePointerCapture(evento.pointerId);
    });
    lienzo.addEventListener("pointercancel", () => {
        moviendoGuantes = false;
    });
    lienzo.addEventListener("keydown", (evento) => {
        if (pasoActual === "defend" && evento.key.startsWith("Arrow")) {
            evento.preventDefault();
            const movimiento = 0.08;
            aplicarObjetivoPortero({
                x: puntoPorteroSeleccionado.x + (evento.key === "ArrowLeft" ? -movimiento : evento.key === "ArrowRight" ? movimiento : 0),
                y: puntoPorteroSeleccionado.y + (evento.key === "ArrowUp" ? -movimiento : evento.key === "ArrowDown" ? movimiento : 0),
            });
            return;
        }
        if (pasoActual === "defend")
            return;
        if (evento.key !== "Enter" && evento.key !== " ")
            return;
        evento.preventDefault();
        fijarEleccionActual();
    });
    elemento("nextShot").addEventListener("click", () => {
        if (modoJuego === "online") {
            void avanzarDisparoOnline();
            return;
        }
        if (accionSiguiente === "finish")
            return mostrarResumen();
        if (accionSiguiente === "save")
            ladoActivo = "rival";
        else {
            ladoActivo = "player";
            rondaTanda += 1;
        }
        reiniciarEleccion();
    });
    elemento("restartGame").addEventListener("click", () => {
        if (modoJuego === "online")
            volverInicioOnline();
        else
            iniciarJuego();
    });
    window.addEventListener("beforeunload", () => desuscribirSala?.());
    actualizarPotencia();
    renderizarHistorial();
    dibujarEscena();
    requestAnimationFrame(animarIndicadoresTiempo);
})();

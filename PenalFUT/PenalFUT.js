"use strict";
(() => {
    const TOTAL_SHOTS = 5;
    const directionLabels = {
        left: "Izquierda",
        center: "Centro",
        right: "Derecha",
    };
    const heightLabels = {
        low: "Raso",
        middle: "Media",
        high: "Alta",
    };
    const difficultyConfig = {
        rookie: { anticipation: 0.2, reachX: 0.27, reachY: 0.22 },
        pro: { anticipation: 0.5, reachX: 0.34, reachY: 0.27 },
        elite: { anticipation: 0.72, reachX: 0.4, reachY: 0.32 },
    };
    const GOAL = { x: 90, y: 68, width: 540, height: 195 };
    function element(id) {
        const found = document.getElementById(id);
        if (!found)
            throw new Error(`No se encontró #${id}`);
        return found;
    }
    const startScreen = element("startScreen");
    const gameScreen = element("gameScreen");
    const canvas = element("penaltyCanvas");
    const context = (() => {
        const value = canvas.getContext("2d");
        if (!value)
            throw new Error("Canvas 2D no está disponible");
        return value;
    })();
    const steps = {
        direction: element("directionStep"),
        height: element("heightStep"),
        power: element("powerStep"),
        result: element("resultStep"),
        summary: element("summaryStep"),
    };
    const shotNumber = element("shotNumber");
    const goalCount = element("goalCount");
    const keeperHint = element("keeperHint");
    const canvasStatus = element("canvasStatus");
    const planDirection = element("planDirection");
    const planHeight = element("planHeight");
    const planPower = element("planPower");
    const powerRange = element("powerRange");
    const powerValue = element("powerValue");
    const powerLabel = element("powerLabel");
    const shootButton = element("shootButton");
    const resultTitle = element("resultTitle");
    const resultDetail = element("resultDetail");
    const resultStep = element("resultStep");
    const historySlots = element("historySlots");
    const liveResult = element("liveResult");
    const aimMarker = element("aimMarker");
    const heightMarker = element("heightMarker");
    const powerFill = element("powerFill");
    let difficulty = "pro";
    let currentStep = "direction";
    let selectedDirection = null;
    let selectedHeight = null;
    let records = [];
    let ballPosition = null;
    let ballRadius = 24;
    let keeperPosition = { x: 0, y: 0.53 };
    let keeperDive = 0;
    let shotProgress = 0;
    let directionMeter = 0.5;
    let heightMeter = 0.5;
    let animating = false;
    function randomItem(items) {
        return items[Math.floor(Math.random() * items.length)];
    }
    function mostFrequent(values, fallback) {
        if (!values.length)
            return randomItem(fallback);
        const counts = new Map();
        values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
        const highest = Math.max(...counts.values());
        return randomItem([...counts].filter(([, count]) => count === highest).map(([value]) => value));
    }
    function updatePower() {
        const power = Number(powerRange.value);
        powerValue.textContent = String(power);
        powerLabel.textContent = power < 55 ? "Colocada" : power < 86 ? "Firme" : "Arriesgada";
        planPower.textContent = `Potencia: ${power}%`;
        powerFill.style.height = `${power}%`;
    }
    function updateArcadeAim() {
        const left = selectedDirection === "left" ? 18 : selectedDirection === "right" ? 82 : 50;
        const top = selectedHeight === "high" ? 18 : selectedHeight === "low" ? 82 : 50;
        const heightBottom = selectedHeight === "high" ? 78 : selectedHeight === "low" ? 12 : 45;
        aimMarker.style.left = `${left}%`;
        aimMarker.style.top = `${top}%`;
        heightMarker.style.bottom = `${heightBottom}%`;
    }
    function showStep(step) {
        currentStep = step;
        Object.entries(steps).forEach(([name, panel]) => {
            panel.hidden = name !== step;
        });
        const order = ["direction", "height", "power"];
        document.querySelectorAll("[data-step-indicator]").forEach((indicator) => {
            const indicatorStep = indicator.dataset.stepIndicator;
            const currentIndex = order.indexOf(step);
            const indicatorIndex = order.indexOf(indicatorStep);
            indicator.classList.toggle("active", indicatorStep === step);
            indicator.classList.toggle("done", currentIndex > indicatorIndex || ["result", "summary"].includes(step));
        });
        const locking = ["direction", "height", "power"].includes(step);
        shootButton.hidden = !locking;
        if (step === "direction") {
            shootButton.textContent = "Fijar dirección";
            canvasStatus.textContent = "CLIC: FIJAR DIRECCIÓN";
            canvas.setAttribute("aria-label", "Pulsa para fijar la dirección del disparo");
        }
        else if (step === "height") {
            shootButton.textContent = "Fijar altura";
            canvasStatus.textContent = "CLIC: FIJAR ALTURA";
            canvas.setAttribute("aria-label", "Pulsa para fijar la altura del disparo");
        }
        else if (step === "power") {
            shootButton.textContent = "Fijar potencia y disparar";
            canvasStatus.textContent = "CLIC: DISPARAR";
            canvas.setAttribute("aria-label", "Pulsa para fijar la potencia y disparar");
        }
    }
    function animateTimingIndicators(time) {
        if (!gameScreen.hidden && !animating) {
            if (currentStep === "direction") {
                directionMeter = (Math.sin(time / 430) + 1) / 2;
                aimMarker.style.left = `${10 + directionMeter * 80}%`;
            }
            else if (currentStep === "height") {
                heightMeter = (Math.sin(time / 380) + 1) / 2;
                aimMarker.style.top = `${90 - heightMeter * 80}%`;
                heightMarker.style.bottom = `${10 + heightMeter * 80}%`;
            }
            else if (currentStep === "power") {
                const powerMeter = (Math.sin(time / 330) + 1) / 2;
                powerRange.value = String(35 + Math.round(powerMeter * 65));
                updatePower();
            }
        }
        requestAnimationFrame(animateTimingIndicators);
    }
    function lockCurrentChoice() {
        if (animating)
            return;
        if (currentStep === "direction") {
            selectedDirection = directionMeter < 0.34 ? "left" : directionMeter > 0.66 ? "right" : "center";
            planDirection.textContent = `Dirección: ${directionLabels[selectedDirection]}`;
            updateArcadeAim();
            showStep("height");
        }
        else if (currentStep === "height") {
            selectedHeight = heightMeter < 0.34 ? "low" : heightMeter > 0.66 ? "high" : "middle";
            planHeight.textContent = `Altura: ${heightLabels[selectedHeight]}`;
            updateArcadeAim();
            showStep("power");
        }
        else if (currentStep === "power") {
            takeShot();
        }
    }
    function renderHistory() {
        historySlots.innerHTML = Array.from({ length: TOTAL_SHOTS }, (_, index) => {
            const record = records[index];
            const symbol = !record ? String(index + 1) : record.result === "goal" ? "G" : record.result === "saved" ? "P" : "F";
            const label = !record ? `Penalti ${index + 1} pendiente` : record.result === "goal" ? `Penalti ${index + 1}: gol` : record.result === "saved" ? `Penalti ${index + 1}: parado` : `Penalti ${index + 1}: fuera`;
            return `<span class="history-slot ${record?.result ?? ""}" title="${label}" aria-label="${label}">${symbol}</span>`;
        }).join("");
    }
    function updateKeeperHint() {
        if (records.length < 2) {
            keeperHint.textContent = records.length ? "Analizando tu primer tiro" : "Sin datos";
            return;
        }
        const direction = mostFrequent(records.map((record) => record.direction), ["left", "center", "right"]);
        keeperHint.textContent = `Sospecha: ${directionLabels[direction]}`;
    }
    function resetChoice() {
        selectedDirection = null;
        selectedHeight = null;
        powerRange.value = "70";
        planDirection.textContent = "Dirección: —";
        planHeight.textContent = "Altura: —";
        updatePower();
        planPower.textContent = "Potencia: —";
        ballPosition = null;
        ballRadius = 24;
        keeperPosition = { x: 0, y: 0.53 };
        keeperDive = 0;
        shotProgress = 0;
        updateArcadeAim();
        canvasStatus.textContent = "PREPARA EL DISPARO";
        showStep("direction");
        drawScene();
    }
    function startGame() {
        records = [];
        shotNumber.textContent = "1";
        goalCount.textContent = "0";
        startScreen.hidden = true;
        gameScreen.hidden = false;
        renderHistory();
        updateKeeperHint();
        resetChoice();
        gameScreen.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    function pickKeeperTarget() {
        const config = difficultyConfig[difficulty];
        const directions = ["left", "center", "right"];
        const heights = ["low", "middle", "high"];
        const predictsDirection = records.length > 0 && Math.random() < config.anticipation;
        const predictsHeight = records.length > 1 && Math.random() < config.anticipation * 0.78;
        const direction = predictsDirection
            ? mostFrequent(records.map((record) => record.direction), directions)
            : randomItem(directions);
        const height = predictsHeight
            ? mostFrequent(records.map((record) => record.height), heights)
            : randomItem(heights);
        return { x: direction === "left" ? -0.72 : direction === "right" ? 0.72 : 0, y: height === "high" ? 0.2 : height === "middle" ? 0.5 : 0.78 };
    }
    function calculateShot(choice) {
        const baseX = choice.direction === "left" ? -0.72 : choice.direction === "right" ? 0.72 : 0;
        const baseY = choice.height === "high" ? 0.2 : choice.height === "middle" ? 0.5 : 0.78;
        const inaccuracy = 0.07 + Math.max(0, choice.power - 82) * 0.008;
        const ball = {
            x: baseX + (Math.random() - 0.5) * inaccuracy * 2,
            y: baseY + (Math.random() - 0.5) * inaccuracy * 1.3,
        };
        const missChance = Math.max(0, choice.power - 90) * 0.012 + (choice.height === "high" ? 0.025 : 0);
        const missed = Math.random() < missChance || Math.abs(ball.x) > 0.95 || ball.y < 0.045;
        if (missed) {
            if (choice.height === "high" && Math.random() < 0.5)
                ball.y = -0.08;
            else
                ball.x = Math.sign(baseX || (Math.random() - 0.5)) * 1.08;
        }
        const keeper = pickKeeperTarget();
        const config = difficultyConfig[difficulty];
        const powerPenalty = Math.max(0, choice.power - 55) / 220;
        const slowBonus = Math.max(0, 50 - choice.power) / 180;
        const saved = !missed
            && Math.abs(ball.x - keeper.x) < config.reachX - powerPenalty + slowBonus
            && Math.abs(ball.y - keeper.y) < config.reachY - powerPenalty * 0.55 + slowBonus;
        return { result: missed ? "miss" : saved ? "saved" : "goal", ball, keeper };
    }
    function animateShot(ballTarget, keeperTarget, done) {
        const start = performance.now();
        const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 180 : 1050;
        animating = true;
        shootButton.disabled = true;
        canvasStatus.textContent = "BALÓN EN JUEGO";
        function frame(now) {
            const progress = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            ballPosition = {
                x: ballTarget.x * eased,
                y: 2.38 + (ballTarget.y - 2.38) * eased - Math.sin(progress * Math.PI) * 0.12,
            };
            ballRadius = 24 - eased * 15;
            keeperPosition = {
                x: keeperTarget.x * eased,
                y: 0.53 + (keeperTarget.y - 0.53) * eased,
            };
            keeperDive = eased;
            shotProgress = eased;
            drawScene();
            if (progress < 1)
                requestAnimationFrame(frame);
            else {
                animating = false;
                shootButton.disabled = false;
                done();
            }
        }
        requestAnimationFrame(frame);
    }
    function takeShot() {
        if (animating || !selectedDirection || !selectedHeight)
            return;
        const choice = {
            direction: selectedDirection,
            height: selectedHeight,
            power: Number(powerRange.value),
        };
        const outcome = calculateShot(choice);
        animateShot(outcome.ball, outcome.keeper, () => finishShot(choice, outcome.result));
    }
    function finishShot(choice, result) {
        records.push({ ...choice, result });
        const goals = records.filter((record) => record.result === "goal").length;
        goalCount.textContent = String(goals);
        renderHistory();
        updateKeeperHint();
        resultStep.classList.toggle("missed", result !== "goal");
        if (result === "goal") {
            resultTitle.textContent = "¡Gol!";
            resultDetail.textContent = choice.power > 88 ? "La potencia superó la reacción del portero." : "Colocación precisa: el portero no llegó.";
            canvasStatus.textContent = "GOL";
        }
        else if (result === "saved") {
            resultTitle.textContent = "¡Parada!";
            resultDetail.textContent = "El portero leyó tu intención y alcanzó el balón.";
            canvasStatus.textContent = "PARADA DEL PORTERO";
        }
        else {
            resultTitle.textContent = "Fuera";
            resultDetail.textContent = "El disparo arriesgó demasiado y no encontró la portería.";
            canvasStatus.textContent = "DISPARO FUERA";
        }
        liveResult.textContent = `${resultTitle.textContent}. ${resultDetail.textContent}`;
        element("nextShot").textContent = records.length === TOTAL_SHOTS ? "Ver resultado →" : "Siguiente penalti →";
        showStep("result");
    }
    function showSummary() {
        const goals = records.filter((record) => record.result === "goal").length;
        element("summaryScore").textContent = `${goals} / ${TOTAL_SHOTS}`;
        const title = goals === 5 ? "Tanda perfecta" : goals === 4 ? "Especialista" : goals === 3 ? "Aprobado por poco" : "El portero ganó";
        const text = goals === 5
            ? "Cinco lanzamientos, cinco goles. No dejaste ninguna lectura clara."
            : goals >= 3
                ? "Buena tanda. Alternar dirección y altura hará todavía más difícil anticiparte."
                : "Prueba con potencia firme y cambia tus patrones para engañar al portero.";
        element("summaryTitle").textContent = title;
        element("summaryText").textContent = text;
        saveStats(goals);
        showStep("summary");
    }
    function saveStats(goals) {
        try {
            const key = "penalfut_stats_v1";
            const current = JSON.parse(localStorage.getItem(key) || "null");
            localStorage.setItem(key, JSON.stringify({
                rounds: (current?.rounds ?? 0) + 1,
                goals: (current?.goals ?? 0) + goals,
                best: Math.max(current?.best ?? 0, goals),
            }));
        }
        catch {
            // La tanda funciona aunque el almacenamiento esté bloqueado.
        }
    }
    function goalPoint(point) {
        return {
            x: GOAL.x + ((point.x + 1) / 2) * GOAL.width,
            y: GOAL.y + point.y * GOAL.height,
        };
    }
    function drawScene() {
        const ctx = context;
        const width = canvas.width;
        const height = canvas.height;
        ctx.fillStyle = "#0b1730";
        ctx.fillRect(0, 0, width, 105);
        for (let row = 0; row < 5; row += 1) {
            for (let column = 0; column < 44; column += 1) {
                const colors = ["#7596d1", "#d9e3f4", "#335083", "#111f40"];
                ctx.fillStyle = colors[(row * 5 + column * 3) % colors.length];
                ctx.fillRect(column * 18 - (row % 2) * 8, 12 + row * 17, 8, 7);
            }
        }
        ctx.fillStyle = "#b9c4cc";
        ctx.fillRect(0, 95, width, 32);
        ctx.fillStyle = "#71808b";
        ctx.fillRect(0, 121, width, 8);
        ctx.fillStyle = "#35a913";
        ctx.fillRect(0, 129, width, height - 129);
        const tileWidth = 90;
        const tileHeight = 82;
        for (let row = 0; row < 8; row += 1) {
            for (let column = 0; column < 8; column += 1) {
                ctx.fillStyle = (row + column) % 2 ? "#43b91b" : "#36a913";
                ctx.fillRect(column * tileWidth, 129 + row * tileHeight, tileWidth, tileHeight);
            }
        }
        ctx.strokeStyle = "#eef7e8";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(0, 302);
        ctx.lineTo(width, 302);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 586);
        ctx.lineTo(width, 586);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(width / 2, 720, 205, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        const goal = GOAL;
        ctx.strokeStyle = "#dce8df40";
        ctx.lineWidth = 2;
        for (let x = goal.x; x <= goal.x + goal.width; x += 24) {
            ctx.beginPath();
            ctx.moveTo(x, goal.y);
            ctx.lineTo(x, goal.y + goal.height);
            ctx.stroke();
        }
        for (let y = goal.y; y <= goal.y + goal.height; y += 19) {
            ctx.beginPath();
            ctx.moveTo(goal.x, y);
            ctx.lineTo(goal.x + goal.width, y);
            ctx.stroke();
        }
        ctx.fillStyle = "#ffffff12";
        ctx.fillRect(goal.x, goal.y, goal.width, goal.height);
        ctx.strokeStyle = "#f3f7f4";
        ctx.lineWidth = 9;
        ctx.lineJoin = "round";
        ctx.strokeRect(goal.x, goal.y, goal.width, goal.height);
        const keeper = goalPoint(keeperPosition);
        const direction = Math.sign(keeperPosition.x);
        ctx.save();
        ctx.translate(keeper.x, keeper.y + 6);
        ctx.rotate(direction * keeperDive * -0.3);
        ctx.strokeStyle = "#13275b";
        ctx.lineWidth = 13;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(0, 16);
        ctx.lineTo(-24 - direction * 25 * keeperDive, 64);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 16);
        ctx.lineTo(24 - direction * 25 * keeperDive, 64);
        ctx.stroke();
        ctx.strokeStyle = "#ff9d1f";
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(0, 38);
        ctx.stroke();
        ctx.strokeStyle = "#ff9d1f";
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(-4, -4);
        ctx.lineTo(-50 - direction * 28 * keeperDive, 4 - keeperDive * 24);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(4, -4);
        ctx.lineTo(50 - direction * 28 * keeperDive, 4 + keeperDive * 24);
        ctx.stroke();
        ctx.fillStyle = "#f2bb76";
        ctx.beginPath();
        ctx.arc(0, -35, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        const run = Math.min(1, shotProgress * 2.1);
        const playerX = 128 + run * 116;
        const playerY = 548 - run * 17;
        ctx.save();
        ctx.translate(playerX, playerY);
        ctx.fillStyle = "#f2c17d";
        ctx.beginPath();
        ctx.arc(0, -74, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f2b51d";
        ctx.beginPath();
        ctx.arc(0, -80, 15, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#142d64";
        ctx.lineWidth = 24;
        ctx.beginPath();
        ctx.moveTo(0, -52);
        ctx.lineTo(0, 7);
        ctx.stroke();
        ctx.strokeStyle = "#e9edf4";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-5, -51);
        ctx.lineTo(-5, 7);
        ctx.stroke();
        ctx.strokeStyle = "#f2c17d";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(-9, -43);
        ctx.lineTo(-24, 3);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(9, -43);
        ctx.lineTo(24, -1);
        ctx.stroke();
        ctx.strokeStyle = "#f4f5ed";
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(-7, 6);
        ctx.lineTo(-13 - shotProgress * 8, 61);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(7, 6);
        ctx.lineTo(17 + shotProgress * 25, 57 - shotProgress * 23);
        ctx.stroke();
        ctx.strokeStyle = "#d3342c";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(-14 - shotProgress * 8, 61);
        ctx.lineTo(-25 - shotProgress * 8, 63);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(18 + shotProgress * 25, 57 - shotProgress * 23);
        ctx.lineTo(30 + shotProgress * 25, 59 - shotProgress * 23);
        ctx.stroke();
        ctx.restore();
        const ball = ballPosition ? goalPoint(ballPosition) : { x: width / 2, y: 535 };
        ctx.fillStyle = "#0005";
        ctx.beginPath();
        ctx.ellipse(ball.x + 5, ball.y + ballRadius * 0.8, ballRadius * 1.2, ballRadius * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f7faf6";
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ballRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#15231a";
        for (let index = 0; index < 5; index += 1) {
            const angle = (Math.PI * 2 * index) / 5 - Math.PI / 2;
            ctx.beginPath();
            ctx.arc(ball.x + Math.cos(angle) * ballRadius * 0.55, ball.y + Math.sin(angle) * ballRadius * 0.55, ballRadius * 0.13, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    document.querySelectorAll("[data-difficulty]").forEach((button) => {
        button.addEventListener("click", () => {
            difficulty = button.dataset.difficulty;
            document.querySelectorAll("[data-difficulty]").forEach((item) => {
                const selected = item === button;
                item.classList.toggle("selected", selected);
                item.setAttribute("aria-checked", String(selected));
            });
        });
    });
    element("startGame").addEventListener("click", startGame);
    shootButton.addEventListener("click", lockCurrentChoice);
    canvas.addEventListener("click", lockCurrentChoice);
    canvas.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ")
            return;
        event.preventDefault();
        lockCurrentChoice();
    });
    element("nextShot").addEventListener("click", () => {
        if (records.length >= TOTAL_SHOTS)
            showSummary();
        else {
            shotNumber.textContent = String(records.length + 1);
            resetChoice();
        }
    });
    element("restartGame").addEventListener("click", startGame);
    updatePower();
    renderHistory();
    drawScene();
    requestAnimationFrame(animateTimingIndicators);
})();

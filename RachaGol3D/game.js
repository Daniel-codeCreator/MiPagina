import { answerQuestion, createMatch, drawQuestion } from "./logic/logic.mjs";

const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (selector) => document.querySelector(selector);
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, reducedMotion ? Math.min(milliseconds, 250) : milliseconds));
window.RACHAGOL_DURACION_TIEMPO_MINUTOS ??= 5;
const halfDurationMilliseconds = () => {
  const minutes = Number(window.RACHAGOL_DURACION_TIEMPO_MINUTOS);
  return (Number.isFinite(minutes) && minutes > 0 ? minutes : 5) * 60_000;
};

const elements = {
  setup: $("#setupScreen"), match: $("#matchScreen"), form: $("#setupForm"),
  one: $("#playerOne"), two: $("#playerTwo"), sound: $("#soundToggle"),
  homeName: $("#homeName"), awayName: $("#awayName"), homeGoals: $("#homeGoals"), awayGoals: $("#awayGoals"),
  scoreHome: $("#scoreHome"), scoreAway: $("#scoreAway"), homeTeam: $("#homeTeam"), awayTeam: $("#awayTeam"),
  possession: $("#possessionLabel"), periodLabel: $("#periodLabel"), timer: $("#periodTimer"), attacker: $("#attackerName"), count: $("#streakCount"), track: $("#attackTrack"),
  category: $("#questionCategory"), number: $("#questionNumber"), question: $("#questionText"), answers: $("#answers"),
  explanation: $("#explanation"), banner: $("#eventBanner"), confetti: $("#confetti"), status: $("#stadiumStatus"),
  fallback: $("#webglFallback"), canvas: $("#stadiumCanvas"), live: $("#liveFeedback"),
  final: $("#finalOverlay"), finalTitle: $("#finalTitle"), finalScore: $("#finalScore"), rematch: $("#rematchButton"),
};

let questions = [];
let deck = [];
let currentQuestion = null;
let match = createMatch();
let questionCount = 0;
let transitionLocked = false;
let soundEnabled = true;
let sceneApi = createFallbackScene();
let period = 1;
let periodDeadline = 0;
let periodTimerId = null;
let periodEndPending = false;
let periodTransitioning = false;
let matchFinished = false;

const questionsReady = fetch("./data/questions.json")
  .then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  })
  .then((data) => {
    if (!Array.isArray(data) || data.length < 32) throw new Error("Banco incompleto");
    questions = data;
  })
  .catch(() => {
    elements.question.textContent = "No se pudo cargar el banco de preguntas.";
    elements.live.textContent = "Error al cargar las preguntas. Recarga la página para intentarlo de nuevo.";
  });

class ProceduralAudio {
  constructor() { this.context = null; }
  start() {
    if (!soundEnabled) return;
    try {
      this.context ??= new (window.AudioContext || window.webkitAudioContext)();
      if (this.context.state === "suspended") this.context.resume();
    } catch { this.context = null; }
  }
  tone(frequency, duration, type = "sine", volume = .05, delay = 0) {
    if (!soundEnabled || !this.context) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const start = this.context.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + .02);
    gain.gain.exponentialRampToValueAtTime(.001, start + duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + .03);
  }
  whistle() { this.tone(1300, .12, "sine", .035); this.tone(1650, .16, "sine", .03, .1); }
  kick() { this.tone(95, .16, "triangle", .1); this.tone(52, .22, "sine", .08, .03); }
  correct() { this.tone(440, .09, "square", .025); this.tone(660, .12, "square", .025, .09); }
  save() { this.kick(); this.tone(150, .4, "sawtooth", .035, .25); }
  goal() {
    this.kick();
    [392, 523, 659, 784].forEach((frequency, index) => this.tone(frequency, .34, "sawtooth", .035, .25 + index * .08));
    for (let index = 0; index < 8; index += 1) this.tone(100 + Math.random() * 150, .7, "sawtooth", .012, .25 + index * .03);
  }
}
const audio = new ProceduralAudio();

function createFallbackScene() {
  return {
    setTeam() {}, setHalf() {}, reset() {}, progress: async () => wait(500), save: async () => wait(900), goal: async () => wait(1100), dispose() {},
  };
}

async function createStadium() {
  let THREE;
  try {
    THREE = await import(THREE_URL);
    const renderer = new THREE.WebGLRenderer({ canvas: elements.canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06110d);
    scene.fog = new THREE.Fog(0x06110d, 38, 88);
    const camera = new THREE.PerspectiveCamera(46, 1, .1, 160);
    camera.position.set(40, 22, 1);
    camera.lookAt(0, 1.6, 0);

    scene.add(new THREE.HemisphereLight(0xbbe8ff, 0x18351d, 1.25));
    const key = new THREE.DirectionalLight(0xfff3d0, 3.2);
    key.position.set(-12, 24, 13);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -24; key.shadow.camera.right = 24; key.shadow.camera.top = 34; key.shadow.camera.bottom = -26;
    scene.add(key);
    [[-19, 18, -24], [19, 18, -24], [-19, 17, 21], [19, 17, 21]].forEach(([x, y, z]) => {
      const light = new THREE.SpotLight(0xc7e9ff, 55, 75, .5, .7, 1.2);
      light.position.set(x, y, z); light.target.position.set(0, 0, -3); scene.add(light, light.target);
    });

    const createWindowTexture = (seed, warm) => {
      const canvas = document.createElement("canvas");
      canvas.width = 128; canvas.height = 256;
      const context = canvas.getContext("2d");
      context.fillStyle = seed % 2 ? "#101b22" : "#142229";
      context.fillRect(0, 0, canvas.width, canvas.height);
      for (let row = 0; row < 10; row += 1) {
        for (let column = 0; column < 5; column += 1) {
          const lit = (row * 7 + column * 11 + seed * 13) % 6 !== 0;
          context.fillStyle = lit
            ? ((row + column + seed) % 3 === 0 ? "#8ddcff" : warm ? "#ffd77a" : "#b9edff")
            : "#1e3138";
          context.fillRect(10 + column * 24, 12 + row * 24, 13, 14);
        }
      }
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      return texture;
    };
    const windowMaterials = Array.from({ length: 4 }, (_, index) => new THREE.MeshBasicMaterial({
      map: createWindowTexture(index + 1, index % 2 === 0),
      fog: false,
      toneMapped: false,
    }));
    const buildingColors = [0x16272d, 0x1d2f35, 0x202b38, 0x172e2b];
    const cityBuildings = [
      [-31, -42, 6, 7, 15], [-32, -33, 5, 6, 20], [-31, -22, 7, 7, 14], [-33, -11, 5, 6, 24],
      [-32, 2, 7, 8, 18], [-31, 15, 6, 7, 22], [-33, 28, 7, 6, 16], [-31, 40, 6, 8, 20],
      [-18, -47, 5, 6, 14], [-8, -48, 6, 7, 19], [8, -48, 7, 6, 16], [18, -47, 5, 7, 21],
      [-18, 47, 6, 6, 18], [-7, 48, 5, 7, 14], [7, 48, 7, 6, 21], [18, 47, 5, 7, 16],
    ];
    cityBuildings.forEach(([x, z, width, depth, height], index) => {
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        new THREE.MeshStandardMaterial({ color: buildingColors[index % buildingColors.length], roughness: .86, metalness: .08 }),
      );
      building.position.set(x, height / 2, z);
      scene.add(building);

      const sideFacade = new THREE.Mesh(new THREE.PlaneGeometry(depth * .82, height * .84), windowMaterials[index % windowMaterials.length]);
      sideFacade.position.set(x + width / 2 + .02, height * .51, z);
      sideFacade.rotation.y = Math.PI / 2;
      scene.add(sideFacade);

      if (Math.abs(z) > 35) {
        const endFacade = new THREE.Mesh(new THREE.PlaneGeometry(width * .82, height * .84), windowMaterials[(index + 1) % windowMaterials.length]);
        endFacade.position.set(x, height * .51, z + (z < 0 ? depth / 2 + .02 : -depth / 2 - .02));
        if (z > 0) endFacade.rotation.y = Math.PI;
        scene.add(endFacade);
      }

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(width * .72, .35, depth * .72),
        new THREE.MeshBasicMaterial({ color: index % 2 ? 0x244653 : 0x293d52, fog: false }),
      );
      roof.position.set(x, height + .18, z); scene.add(roof);
      if (index % 3 === 0) {
        const antenna = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 2.4, 6), new THREE.MeshBasicMaterial({ color: 0xb8d6db, fog: false }));
        antenna.position.set(x, height + 1.4, z); scene.add(antenna);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(.13, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff5f55, fog: false, toneMapped: false }));
        beacon.position.set(x, height + 2.65, z); scene.add(beacon);
      }
    });

    [[-27, -31], [-27, 31], [-21, -42], [-21, 42]].forEach(([x, z], index) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, 8, 7), new THREE.MeshStandardMaterial({ color: 0x51615d, metalness: .6, roughness: .35 }));
      pole.position.set(x, 4, z); scene.add(pole);
      const lampColor = index % 2 ? 0x89d9ff : 0xffd878;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(.24, 8, 6), new THREE.MeshBasicMaterial({ color: lampColor, fog: false, toneMapped: false }));
      lamp.position.set(x, 8.1, z); scene.add(lamp);
      const glow = new THREE.PointLight(lampColor, 7, 15, 2);
      glow.position.copy(lamp.position); scene.add(glow);
    });

    const pitch = new THREE.Group();
    for (let index = 0; index < 10; index += 1) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 58), new THREE.MeshStandardMaterial({ color: index % 2 ? 0x226c3d : 0x287b46, roughness: .86 }));
      strip.rotation.x = -Math.PI / 2; strip.position.x = -16.2 + index * 3.6; strip.receiveShadow = true; pitch.add(strip);
    }
    scene.add(pitch);

    const lineMaterial = new THREE.LineBasicMaterial({ color: 0xe8f2e9, transparent: true, opacity: .82 });
    const line = (points) => {
      const geometry = new THREE.BufferGeometry().setFromPoints(points.map(([x, z]) => new THREE.Vector3(x, .045, z)));
      scene.add(new THREE.Line(geometry, lineMaterial));
    };
    line([[-18, -29], [18, -29], [18, 29], [-18, 29], [-18, -29]]);
    line([[-18, 0], [18, 0]]);
    line([[-10, -29], [-10, -17], [10, -17], [10, -29]]);
    line([[-5, -29], [-5, -23], [5, -23], [5, -29]]);
    line([[-10, 29], [-10, 17], [10, 17], [10, 29]]);
    line([[-5, 29], [-5, 23], [5, 23], [5, 29]]);
    const circlePoints = Array.from({ length: 49 }, (_, index) => { const angle = index / 48 * Math.PI * 2; return [Math.cos(angle) * 4.8, Math.sin(angle) * 4.8]; });
    line(circlePoints);

    const goal = new THREE.Group();
    const postMaterial = new THREE.MeshStandardMaterial({ color: 0xf3f6ef, metalness: .35, roughness: .3 });
    const postGeometry = new THREE.CylinderGeometry(.12, .12, 7, 10);
    [-4.6, 4.6].forEach((x) => { const post = new THREE.Mesh(postGeometry, postMaterial); post.position.set(x, 3.5, -28.5); post.castShadow = true; goal.add(post); });
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 9.3, 10), postMaterial);
    crossbar.rotation.z = Math.PI / 2; crossbar.position.set(0, 7, -28.5); goal.add(crossbar);
    const netMaterial = new THREE.LineBasicMaterial({ color: 0xcfe1d5, transparent: true, opacity: .28 });
    const net = new THREE.Group();
    for (let x = -4.6; x <= 4.61; x += .77) {
      const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 0, -28.55), new THREE.Vector3(x, 7, -28.55), new THREE.Vector3(x * .82, 5.5, -31)]);
      net.add(new THREE.Line(geometry, netMaterial));
    }
    for (let y = 0; y <= 7.01; y += .7) {
      const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-4.6, y, -28.55), new THREE.Vector3(4.6, y, -28.55)]);
      net.add(new THREE.Line(geometry, netMaterial));
    }
    goal.add(net); scene.add(goal);
    const oppositeGoal = goal.clone();
    oppositeGoal.rotation.y = Math.PI;
    const oppositeNet = oppositeGoal.children[3];
    scene.add(oppositeGoal);

    const standMaterials = [0x17372b, 0x1d4637].map((color) => new THREE.MeshBasicMaterial({ color, fog: false }));
    const addTerraceStep = (width, top, depth, x, z, row, bottom = 0) => {
      const height = top - bottom;
      const step = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), standMaterials[row % standMaterials.length]);
      step.position.set(x, bottom + height / 2, z);
      scene.add(step);
    };
    for (let row = 0; row < 3; row += 1) {
      const top = .72 + row * .78;
      addTerraceStep(1.08, top, 55.5, -18.58 - row * 1.08, 0, row);
    }
    for (let row = 0; row < 3; row += 1) {
      const top = 4.87 + row * .78;
      addTerraceStep(1.08, top, 55.5, -22.2 - row * 1.08, 0, row, 3.55);
    }
    for (let row = 0; row < 3; row += 1) {
      const top = .72 + row * .8;
      addTerraceStep(36.5, top, 1.08, 0, -32.2 - row * 1.08, row);
      addTerraceStep(36.5, top, 1.08, 0, 32.2 + row * 1.08, row);
    }
    for (let row = 0; row < 3; row += 1) {
      const top = 4.87 + row * .8;
      addTerraceStep(36.5, top, 1.08, 0, -35.82 - row * 1.08, row, 3.55);
      addTerraceStep(36.5, top, 1.08, 0, 35.82 + row * 1.08, row, 3.55);
    }
    const blueFascia = new THREE.MeshBasicMaterial({ color: 0x0057b8, fog: false });
    const redFascia = new THREE.MeshBasicMaterial({ color: 0xf5f6f2, fog: false });
    const addFascia = (width, height, depth, x, y, z, material) => {
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
      fascia.position.set(x, y, z); scene.add(fascia);
    };
    addFascia(.22, .7, 55.8, -21.55, 3.72, 0, blueFascia);
    addFascia(36.8, .7, .22, 0, 3.72, -35.18, blueFascia);
    addFascia(36.8, .7, .22, 0, 3.72, 35.18, redFascia);
    const tunnel = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 5), new THREE.MeshStandardMaterial({ color: 0x050a08 }));
    tunnel.position.set(0, 2.2, -41.5); scene.add(tunnel);

    const crowdData = [];
    const addCrowdStand = (rows, columns, position, faceX, faceZ) => {
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const [x, y, z] = position(row, column);
          crowdData.push({ x, y, z, row, column, faceX, faceZ, phase: Math.random() * Math.PI * 2 });
        }
      }
    };
    addCrowdStand(3, 52, (row, column) => [-18.58 - row * 1.08, 1.24 + row * .78, -26 + column * 1.02], 1, 0);
    addCrowdStand(3, 52, (row, column) => [-22.2 - row * 1.08, 5.39 + row * .78, -26 + column * 1.02], 1, 0);
    addCrowdStand(3, 25, (row, column) => [-16 + column * 1.33, 1.24 + row * .8, -32.2 - row * 1.08], 0, 1);
    addCrowdStand(3, 25, (row, column) => [-16 + column * 1.33, 5.39 + row * .8, -35.82 - row * 1.08], 0, 1);
    addCrowdStand(3, 25, (row, column) => [-16 + column * 1.33, 1.24 + row * .8, 32.2 + row * 1.08], 0, -1);
    addCrowdStand(3, 25, (row, column) => [-16 + column * 1.33, 5.39 + row * .8, 35.82 + row * 1.08], 0, -1);

    const crowdCount = crowdData.length;
    const crowdMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false });
    const skinMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false });
    const legMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false });
    const crowd = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.18, .42, 2, 5), crowdMaterial, crowdCount);
    const crowdHeads = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(.17, 1),
      skinMaterial,
      crowdCount,
    );
    const crowdArmsLeft = new THREE.InstancedMesh(
      new THREE.CapsuleGeometry(.06, .3, 2, 4),
      crowdMaterial,
      crowdCount,
    );
    const crowdArmsRight = new THREE.InstancedMesh(
      new THREE.CapsuleGeometry(.06, .3, 2, 4),
      crowdMaterial,
      crowdCount,
    );
    const crowdLegsLeft = new THREE.InstancedMesh(
      new THREE.CapsuleGeometry(.065, .25, 2, 4),
      legMaterial,
      crowdCount,
    );
    const crowdLegsRight = new THREE.InstancedMesh(
      new THREE.CapsuleGeometry(.065, .25, 2, 4),
      legMaterial,
      crowdCount,
    );
    const crowdFaces = new THREE.InstancedMesh(
      new THREE.SphereGeometry(.045, 5, 4),
      new THREE.MeshBasicMaterial({ color: 0x14201a, fog: false, toneMapped: false }),
      crowdCount,
    );
    const crowdHair = new THREE.InstancedMesh(
      new THREE.SphereGeometry(.18, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false }),
      crowdCount,
    );
    const dummy = new THREE.Object3D();
    const crowdColors = [0x39a7ff, 0xff5f55, 0xffdf67, 0xc8ff4d, 0xf4f7ef];
    for (let index = 0; index < crowdCount; index += 1) {
      const shirtColor = new THREE.Color(crowdColors[index % crowdColors.length]);
      const legColor = shirtColor.clone().multiplyScalar(.32);
      crowd.setColorAt(index, shirtColor);
      crowdArmsLeft.setColorAt(index, shirtColor);
      crowdArmsRight.setColorAt(index, shirtColor);
      crowdLegsLeft.setColorAt(index, legColor);
      crowdLegsRight.setColorAt(index, legColor);
      crowdHeads.setColorAt(index, new THREE.Color(index % 3 === 0 ? 0x8f573e : index % 3 === 1 ? 0xc88762 : 0xe0ad85));
      crowdHair.setColorAt(index, new THREE.Color(index % 4 === 0 ? 0x2b1711 : index % 4 === 1 ? 0x6f321f : index % 4 === 2 ? 0xd19a4a : 0x151515));
    }
    [crowd, crowdHeads, crowdArmsLeft, crowdArmsRight, crowdLegsLeft, crowdLegsRight, crowdHair].forEach((mesh) => {
      mesh.instanceColor.needsUpdate = true;
    });
    scene.add(crowd, crowdHeads, crowdArmsLeft, crowdArmsRight, crowdLegsLeft, crowdLegsRight, crowdFaces, crowdHair);

    const createScarfTexture = (background, accent, textColor) => {
      const canvas = document.createElement("canvas");
      canvas.width = 512; canvas.height = 96;
      const context = canvas.getContext("2d");
      context.fillStyle = background; context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = accent; context.fillRect(0, 0, 28, canvas.height); context.fillRect(canvas.width - 28, 0, 28, canvas.height);
      context.strokeStyle = "#ffffff"; context.lineWidth = 6; context.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
      context.fillStyle = textColor; context.font = "900 42px Arial"; context.textAlign = "center"; context.textBaseline = "middle";
      context.fillText("VAMOO EQUIPO", canvas.width / 2, canvas.height / 2 + 2);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.minFilter = THREE.LinearFilter;
      return texture;
    };
    const scarfMaterials = [
      new THREE.MeshBasicMaterial({ map: createScarfTexture("#0057b8", "#a50044", "#ffffff"), side: THREE.DoubleSide, fog: false, toneMapped: false }),
      new THREE.MeshBasicMaterial({ map: createScarfTexture("#f5f6f2", "#0057b8", "#0057b8"), side: THREE.DoubleSide, fog: false, toneMapped: false }),
    ];
    const scarvesByFan = new Map();
    for (let index = 6; index < crowdCount; index += 13) {
      const person = crowdData[index];
      const scarf = new THREE.Group();
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.75, .3), scarfMaterials[Math.floor(index / 13) % 2]);
      scarf.add(cloth);
      scarf.rotation.y = person.faceX > 0 ? Math.PI / 2 : person.faceZ < 0 ? Math.PI : 0;
      scarf.userData = { cloth, phase: person.phase };
      scarvesByFan.set(index, scarf);
      scene.add(scarf);
    }

    const flags = [];
    const flagPositions = [
      [-24.36, 6.43, -21], [-24.36, 6.43, -10.5], [-24.36, 6.43, 0], [-24.36, 6.43, 10.5], [-24.36, 6.43, 21],
      [-11, 6.47, -37.98], [0, 6.47, -37.98], [11, 6.47, -37.98],
      [-11, 6.47, 37.98], [0, 6.47, 37.98], [11, 6.47, 37.98],
    ];
    const flagColors = [0x39a7ff, 0xff5f55, 0xc8ff4d, 0xffdf67];
    flagPositions.forEach(([x, y, z], index) => {
      const flag = new THREE.Group();
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(.025, .025, 2.2, 6),
        new THREE.MeshBasicMaterial({ color: 0xdde8e1, fog: false }),
      );
      pole.position.y = 1.1;
      const cloth = new THREE.Mesh(
        new THREE.PlaneGeometry(.9, .58, 4, 2),
        new THREE.MeshBasicMaterial({ color: flagColors[index % flagColors.length], side: THREE.DoubleSide, fog: false, toneMapped: false }),
      );
      cloth.position.set(.46, 1.75, 0);
      cloth.rotation.y = Math.PI / 2;
      flag.add(pole, cloth);
      flag.position.set(x, y, z);
      flag.userData = { cloth, phase: index * .73 };
      flags.push(flag);
      scene.add(flag);
    });

    const createStripedJerseyTexture = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 128; canvas.height = 128;
      const context = canvas.getContext("2d");
      const colors = ["#0057b8", "#a50044"];
      for (let stripe = 0; stripe < 8; stripe += 1) {
        context.fillStyle = colors[stripe % colors.length];
        context.fillRect(stripe * 16, 0, 16, canvas.height);
      }
      context.fillStyle = "#003f87";
      context.fillRect(0, 0, canvas.width, 8);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return texture;
    };
    const skinMaterialPlayer = new THREE.MeshStandardMaterial({ color: 0xb9754f, roughness: .8 });
    const bootMaterial = new THREE.MeshStandardMaterial({ color: 0x111714, roughness: .7 });
    const homeKit = {
      shirt: new THREE.MeshStandardMaterial({ map: createStripedJerseyTexture(), roughness: .58 }),
      shorts: new THREE.MeshStandardMaterial({ color: 0x0057b8, roughness: .72 }),
      socks: new THREE.MeshStandardMaterial({ color: 0x0057b8, roughness: .68 }),
    };
    const awayKit = {
      shirt: new THREE.MeshStandardMaterial({ color: 0xf5f6f2, roughness: .58 }),
      shorts: new THREE.MeshStandardMaterial({ color: 0xf5f6f2, roughness: .72 }),
      socks: new THREE.MeshStandardMaterial({ color: 0xf5f6f2, roughness: .68 }),
    };

    function createPlayer(kit) {
      const group = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.55, 1.05, 4, 8), kit.shirt); torso.position.y = 2.25; group.add(torso);
      const shorts = new THREE.Mesh(new THREE.BoxGeometry(1.02, .48, .68), kit.shorts); shorts.position.y = 1.28; group.add(shorts);
      const head = new THREE.Mesh(new THREE.IcosahedronGeometry(.43, 1), skinMaterialPlayer); head.position.y = 3.55; group.add(head);
      const legs = [-.28, .28].map((x) => {
        const leg = new THREE.Group();
        leg.position.set(x, 1.1, 0);
        const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(.13, .28, 3, 6), skinMaterialPlayer); thigh.position.y = -.27;
        const sock = new THREE.Mesh(new THREE.CapsuleGeometry(.14, .36, 3, 6), kit.socks); sock.position.y = -.75;
        const boot = new THREE.Mesh(new THREE.BoxGeometry(.28, .16, .48), bootMaterial); boot.position.set(0, -1.08, -.1);
        leg.add(thigh, sock, boot); group.add(leg); return leg;
      });
      const arms = [-.75, .75].map((x) => {
        const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(.16, .24, 3, 6), kit.shirt);
        sleeve.position.set(x * .86, 2.62, 0); sleeve.rotation.z = x > 0 ? -.25 : .25; group.add(sleeve);
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.11, .65, 3, 6), skinMaterialPlayer);
        arm.position.set(x, 2.18, 0); arm.rotation.z = x > 0 ? -.25 : .25; group.add(arm); return arm;
      });
      group.userData.limbs = { legs, arms };
      group.traverse((object) => { if (object.isMesh) { object.castShadow = true; object.receiveShadow = true; } });
      return group;
    }

    const createTeam = (kit) => Array.from({ length: 11 }, (_, index) => {
      const player = createPlayer(kit);
      player.scale.setScalar(index === 0 ? .72 : .68);
      scene.add(player);
      return player;
    });
    const teams = [
      createTeam(homeKit),
      createTeam(awayKit),
    ];
    const allPlayers = teams.flat();
    const formation = [
      [0, 25], [-13, 16], [-5, 18], [5, 18], [13, 16],
      [-12, 7], [-4, 8], [5, 5], [12, 7], [-5, -5], [5, -8],
    ];
    const passRoute = [6, 7, 9, 10];
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.32, 2), new THREE.MeshStandardMaterial({ color: 0xf5f3e8, roughness: .42, metalness: .05 }));
    ball.castShadow = true; scene.add(ball);

    let team = 0;
    let half = 1;
    let streak = 0;
    let crowdEnergy = .22;
    let cameraFocusZ = 0;
    let animation = null;
    let running = true;
    const clock = new THREE.Clock();
    const resetLimbs = (player) => {
      const { legs, arms } = player.userData.limbs;
      legs.forEach((leg) => { leg.rotation.x = 0; });
      arms[0].rotation.set(0, 0, .25);
      arms[1].rotation.set(0, 0, -.25);
    };
    const applyFormation = () => {
      teams.forEach((players, teamIndex) => {
        const direction = teamIndex === 0 ? (half === 1 ? -1 : 1) : (half === 1 ? 1 : -1);
        players.forEach((player, index) => {
          const [x, baseZ] = formation[index];
          const z = direction === -1 ? baseZ : -baseZ;
          player.position.set(x, 0, z);
          player.rotation.set(0, direction === -1 ? Math.PI : 0, 0);
          resetLimbs(player);
        });
      });
    };
    const attackDirection = (teamIndex = team) => teamIndex === 0 ? (half === 1 ? -1 : 1) : (half === 1 ? 1 : -1);
    const currentCarrier = () => teams[team][passRoute[Math.min(streak, passRoute.length - 1)]];
    const activeKeeper = () => teams[1 - team][0];
    const placeAttack = () => {
      const carrier = currentCarrier();
      const direction = attackDirection();
      ball.position.set(carrier.position.x, .35, carrier.position.z + direction * .9);
      net.position.z = 0;
      oppositeNet.position.z = 0;
      cameraFocusZ = carrier.position.z * .12;
    };
    applyFormation();
    placeAttack();

    function tween(duration, update) {
      if (reducedMotion) { update(1); return Promise.resolve(); }
      return new Promise((resolve) => { animation = { start: performance.now(), duration, update, resolve }; });
    }
    const ease = (value) => 1 - Math.pow(1 - value, 3);
    const setTeam = (index) => { team = index; };
    const setHalf = (index) => {
      half = index === 2 ? 2 : 1;
      streak = 0;
      applyFormation(); placeAttack();
    };
    const reset = (nextTeam = team) => {
      team = nextTeam; streak = 0; crowdEnergy = .22;
      applyFormation(); placeAttack();
    };
    const progress = async (nextStreak) => {
      const passer = currentCarrier();
      const receiver = teams[team][passRoute[nextStreak]];
      const from = ball.position.clone();
      const target = new THREE.Vector3(receiver.position.x, .35, receiver.position.z + attackDirection() * .9);
      crowdEnergy = Math.min(.28 + nextStreak * .16, .76);
      await tween(900, (raw) => {
        const value = ease(raw);
        const kick = Math.sin(Math.min(raw * 2, 1) * Math.PI);
        passer.userData.limbs.legs[0].rotation.x = -kick * 1.05;
        receiver.userData.limbs.arms[0].rotation.x = Math.sin(raw * Math.PI * 2) * .35;
        receiver.userData.limbs.arms[1].rotation.x = -Math.sin(raw * Math.PI * 2) * .35;
        ball.position.lerpVectors(from, target, value);
        ball.position.y = .35 + Math.sin(raw * Math.PI) * 1.45;
        ball.rotation.x += .2;
        cameraFocusZ = ball.position.z * .12;
      });
      resetLimbs(passer); resetLimbs(receiver);
      streak = nextStreak;
      placeAttack();
    };
    const save = async () => {
      const carrier = currentCarrier(); const keeper = activeKeeper();
      const direction = attackDirection();
      const bx = ball.position.x; const bz = ball.position.z; crowdEnergy = .48;
      await tween(1200, (raw) => {
        const value = ease(raw); carrier.userData.limbs.legs[0].rotation.x = -Math.sin(Math.min(raw * 2, 1) * Math.PI) * 1.05;
        ball.position.set(bx + 2.5 * value, .35 + Math.sin(value * Math.PI) * 3.2, bz + (direction * 25 - bz) * value); ball.rotation.x += .2;
        if (value > .35) { keeper.position.x = (value - .35) * 4; keeper.rotation.z = -(value - .35) * 1.3; }
        cameraFocusZ = ball.position.z * .12;
      });
      resetLimbs(carrier);
      await wait(250);
    };
    const goalAnimation = async () => {
      const carrier = currentCarrier(); const keeper = activeKeeper();
      const direction = attackDirection();
      const targetNet = direction === -1 ? net : oppositeNet;
      const bx = ball.position.x; const bz = ball.position.z; const carrierZ = carrier.position.z;
      const corner = team ? -3.1 : 3.1; crowdEnergy = 1;
      await tween(1350, (raw) => {
        const value = ease(raw); carrier.userData.limbs.legs[0].rotation.x = -Math.sin(Math.min(raw * 2, 1) * Math.PI) * 1.15;
        carrier.position.z = carrierZ + direction * value * 2.4; ball.position.set(bx + (corner - bx) * value, .35 + Math.sin(value * Math.PI) * 4.2, bz + (direction * 30 - bz) * value); ball.rotation.x += .25;
        keeper.position.x = team ? 2.7 * value : -2.7 * value; keeper.rotation.z = team ? -value * 1.1 : value * 1.1;
        if (value > .75) targetNet.position.z = Math.sin((value - .75) * Math.PI * 4) * .38;
        cameraFocusZ = ball.position.z * .12;
      });
      resetLimbs(carrier);
      await tween(650, (value) => { carrier.rotation.y = Math.PI + value * Math.PI * 2; carrier.position.y = Math.sin(value * Math.PI) * .7; });
    };

    const resize = () => {
      const width = elements.canvas.clientWidth; const height = elements.canvas.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix();
    };
    const onVisibility = () => { running = !document.hidden; if (running) { clock.getDelta(); requestAnimationFrame(render); } };
    window.addEventListener("resize", resize, { passive: true }); document.addEventListener("visibilitychange", onVisibility); resize();

    function render(now = performance.now()) {
      if (!running) return;
      const time = clock.getElapsedTime();
      if (animation) {
        const value = Math.min(1, (now - animation.start) / animation.duration); animation.update(value);
        if (value === 1) { const done = animation; animation = null; done.resolve(); }
      }
      const energy = reducedMotion ? 0 : crowdEnergy;
      crowdData.forEach((person, index) => {
        const rhythm = Math.sin(time * (3.6 + energy * 4.5) + person.phase);
        const wave = Math.sin(time * 2.4 + person.column * .32 + person.row * .68);
        const cheer = Math.max(0, rhythm, wave * .78);
        const jump = cheer * (.14 + energy * .72);
        const sway = Math.sin(time * 2.8 + person.phase) * (.025 + energy * .055);
        const armsUp = .55 + energy * .9 + cheer * .42;
        const baseY = person.y + jump;

        dummy.position.set(person.x + sway, baseY, person.z);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(1 + cheer * .06, 1 - cheer * .07, 1); dummy.updateMatrix(); crowd.setMatrixAt(index, dummy.matrix);
        dummy.position.set(person.x + sway, baseY + .62, person.z);
        dummy.rotation.set(0, 0, sway * 1.8); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        dummy.updateMatrix(); crowdHeads.setMatrixAt(index, dummy.matrix);
        dummy.position.set(person.x + sway, baseY + .62, person.z);
        dummy.rotation.set(0, 0, sway * 1.8); dummy.updateMatrix(); crowdHair.setMatrixAt(index, dummy.matrix);
        dummy.position.set(person.x - .22 + sway, baseY + .31, person.z);
        dummy.rotation.z = armsUp; dummy.updateMatrix(); crowdArmsLeft.setMatrixAt(index, dummy.matrix);
        dummy.position.x = person.x + .22 + sway;
        dummy.rotation.z = -armsUp; dummy.updateMatrix(); crowdArmsRight.setMatrixAt(index, dummy.matrix);
        dummy.position.set(person.x - .09 + sway, baseY - .34, person.z);
        dummy.rotation.set(0, 0, .08 + cheer * .14); dummy.updateMatrix(); crowdLegsLeft.setMatrixAt(index, dummy.matrix);
        dummy.position.x = person.x + .09 + sway;
        dummy.rotation.z = -.08 - cheer * .14; dummy.updateMatrix(); crowdLegsRight.setMatrixAt(index, dummy.matrix);
        dummy.position.set(person.x + person.faceX * .16 + sway, baseY + .64, person.z + person.faceZ * .16);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); crowdFaces.setMatrixAt(index, dummy.matrix);
        const scarf = scarvesByFan.get(index);
        if (scarf) {
          scarf.position.set(person.x + sway, baseY + 1.04 + Math.sin(time * 4 + scarf.userData.phase) * .035, person.z);
          scarf.userData.cloth.rotation.z = Math.sin(time * 3.5 + scarf.userData.phase) * (.04 + energy * .08);
        }
      });
      crowd.instanceMatrix.needsUpdate = true;
      crowdHeads.instanceMatrix.needsUpdate = true;
      crowdArmsLeft.instanceMatrix.needsUpdate = true;
      crowdArmsRight.instanceMatrix.needsUpdate = true;
      crowdLegsLeft.instanceMatrix.needsUpdate = true;
      crowdLegsRight.instanceMatrix.needsUpdate = true;
      crowdFaces.instanceMatrix.needsUpdate = true;
      crowdHair.instanceMatrix.needsUpdate = true;
      if (!reducedMotion) flags.forEach((flag) => {
        const motion = Math.sin(time * (3.4 + energy * 2) + flag.userData.phase);
        flag.rotation.z = motion * (.05 + energy * .12);
        flag.userData.cloth.rotation.y = Math.PI / 2 + motion * (.12 + energy * .18);
      });
      if (!animation) allPlayers.forEach((player, index) => { player.position.y = reducedMotion ? 0 : Math.sin(time * 1.4 + index) * .025; });
      if (!animation) ball.rotation.y += .008;
      camera.position.set(40, 22 + (reducedMotion ? 0 : Math.sin(time * .2) * .18), cameraFocusZ + 1);
      camera.lookAt(0, 1.6, cameraFocusZ);
      renderer.render(scene, camera); requestAnimationFrame(render);
    }
    requestAnimationFrame(render);

    return {
      setTeam, setHalf, reset, progress, save, goal: goalAnimation,
      dispose() { running = false; window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", onVisibility); renderer.dispose(); },
    };
  } catch (error) {
    console.warn("Racha de Gol 3D: vista WebGL no disponible", error);
    elements.canvas.hidden = true;
    elements.fallback.hidden = false;
    elements.live.textContent = "La vista 3D no está disponible. El partido continúa en modo táctico.";
    return createFallbackScene();
  }
}

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function renderPeriodTime(totalSeconds) {
  elements.periodLabel.textContent = period === 1 ? "PRIMER TIEMPO" : "SEGUNDO TIEMPO";
  elements.timer.textContent = formatTime(totalSeconds);
}

function stopPeriodTimer() {
  if (periodTimerId !== null) clearInterval(periodTimerId);
  periodTimerId = null;
}

function tickPeriodTimer() {
  if (matchFinished || periodTransitioning) return;
  const remaining = Math.max(0, Math.ceil((periodDeadline - Date.now()) / 1000));
  renderPeriodTime(remaining);
  if (remaining > 0) return;
  stopPeriodTimer();
  if (transitionLocked) periodEndPending = true;
  else void handlePeriodEnd();
}

function startPeriodTimer() {
  stopPeriodTimer();
  periodDeadline = Date.now() + halfDurationMilliseconds();
  renderPeriodTime(Math.ceil(halfDurationMilliseconds() / 1000));
  periodTimerId = window.setInterval(tickPeriodTimer, 250);
}

async function finishTimedMatch() {
  matchFinished = true;
  transitionLocked = true;
  currentQuestion = null;
  stopPeriodTimer();
  elements.answers.querySelectorAll("button").forEach((button) => { button.disabled = true; });
  elements.status.textContent = "FINAL DEL PARTIDO";
  showBanner("FINAL");
  const [home, away] = match.players;
  if (home.goals === away.goals) {
    match.winner = null;
    elements.finalTitle.textContent = "Empate final";
    elements.live.textContent = `El partido termina empatado ${home.goals} a ${away.goals}.`;
  } else {
    match.winner = home.goals > away.goals ? 0 : 1;
    const winner = match.players[match.winner];
    elements.finalTitle.textContent = `${winner.name} gana`;
    elements.live.textContent = `${winner.name} gana el partido por ${home.goals} a ${away.goals}.`;
  }
  elements.finalScore.textContent = `${home.goals} - ${away.goals}`;
  await wait(650);
  elements.final.hidden = false;
  elements.rematch.focus();
}

async function handlePeriodEnd() {
  if (periodTransitioning || matchFinished) return;
  periodTransitioning = true;
  periodEndPending = false;
  transitionLocked = true;
  currentQuestion = null;
  stopPeriodTimer();
  elements.answers.querySelectorAll("button").forEach((button) => { button.disabled = true; });

  if (period === 2) {
    await finishTimedMatch();
    periodTransitioning = false;
    return;
  }

  elements.status.textContent = "DESCANSO · CAMBIO DE LADO";
  elements.live.textContent = "Termina el primer tiempo. Los equipos cambian de lado.";
  showBanner("DESCANSO");
  audio.whistle();
  await wait(1800);
  period = 2;
  match.possession = 1;
  match.players.forEach((player) => { player.streak = 0; });
  sceneApi.setHalf(2);
  sceneApi.reset(match.possession);
  renderMatch();
  periodTransitioning = false;
  nextQuestion();
  startPeriodTimer();
}

function renderMatch() {
  const [home, away] = match.players;
  elements.homeName.textContent = home.name; elements.awayName.textContent = away.name;
  elements.homeGoals.textContent = home.goals; elements.awayGoals.textContent = away.goals;
  elements.scoreHome.textContent = home.goals; elements.scoreAway.textContent = away.goals;
  elements.homeTeam.classList.toggle("active", match.possession === 0); elements.awayTeam.classList.toggle("active", match.possession === 1);
  elements.possession.textContent = `POSESIÓN ${match.possession ? "VISITANTE" : "LOCAL"}`;
  const attacker = match.players[match.possession];
  elements.attacker.textContent = attacker.name; elements.count.textContent = `${attacker.streak}/4`;
  elements.track.setAttribute("aria-label", `Progreso del ataque: ${attacker.streak} de cuatro`);
  elements.track.querySelectorAll("[data-step]").forEach((node) => node.classList.toggle("complete", Number(node.dataset.step) <= attacker.streak));
  sceneApi.setTeam(match.possession);
}

function nextQuestion() {
  if (!questions.length || matchFinished || periodTransitioning) return;
  const draw = drawQuestion(deck, questions.length);
  deck = draw.deck; currentQuestion = questions[draw.index]; questionCount += 1;
  elements.category.textContent = currentQuestion.category.toUpperCase();
  elements.number.textContent = `JUGADA ${String(questionCount).padStart(2, "0")}`;
  elements.question.textContent = currentQuestion.question;
  elements.explanation.hidden = true; elements.explanation.textContent = "";
  elements.answers.replaceChildren(...currentQuestion.options.map((option, index) => {
    const button = document.createElement("button");
    button.className = "answer"; button.type = "button"; button.dataset.index = index;
    button.innerHTML = `<b>${String.fromCharCode(65 + index)}</b><span></span>`;
    button.querySelector("span").textContent = option;
    button.addEventListener("click", () => chooseAnswer(index));
    return button;
  }));
  transitionLocked = false;
  elements.status.textContent = "ELIGE TU RESPUESTA";
  elements.answers.querySelector("button")?.focus({ preventScroll: true });
}

function showBanner(text, type = "") {
  elements.banner.textContent = text; elements.banner.className = `event-banner ${type}`;
  void elements.banner.offsetWidth; elements.banner.classList.add("show");
}

function launchConfetti() {
  if (reducedMotion) return;
  const colors = ["#c8ff4d", "#39a7ff", "#ff5f55", "#ffc84a", "#ffffff"];
  elements.confetti.replaceChildren(...Array.from({ length: 70 }, (_, index) => {
    const piece = document.createElement("i");
    piece.style.left = `${Math.random() * 100}%`; piece.style.setProperty("--confetti", colors[index % colors.length]);
    piece.style.setProperty("--drift", `${-100 + Math.random() * 200}px`); piece.style.animationDelay = `${Math.random() * .35}s`;
    return piece;
  }));
  setTimeout(() => elements.confetti.replaceChildren(), 2300);
}

async function chooseAnswer(index) {
  if (transitionLocked || !currentQuestion || matchFinished) return;
  transitionLocked = true; audio.start();
  const correct = index === currentQuestion.correct;
  const buttons = [...elements.answers.querySelectorAll("button")];
  buttons.forEach((button, buttonIndex) => {
    button.disabled = true;
    if (buttonIndex === currentQuestion.correct) button.classList.add("correct");
    if (buttonIndex === index && !correct) button.classList.add("wrong");
  });
  elements.explanation.textContent = currentQuestion.explanation; elements.explanation.hidden = false;
  const previousPossession = match.possession;
  const result = answerQuestion(match, correct); match = result.state;

  if (result.event === "progress") {
    audio.correct(); elements.status.textContent = "PASE COMPLETADO";
    elements.live.textContent = `Pase correcto. ${match.players[previousPossession].streak} de 4 en la racha.`;
    await sceneApi.progress(match.players[previousPossession].streak);
  } else if (result.event === "save") {
    audio.save(); elements.status.textContent = "DISPARO Y PARADA"; showBanner("¡PARADA!", "save");
    elements.live.textContent = `Respuesta incorrecta. Parada del portero y posesión para ${match.players[match.possession].name}.`;
    await sceneApi.save();
  } else {
    audio.goal(); elements.status.textContent = "¡GOL!"; showBanner("¡GOOOL!"); launchConfetti();
    elements.live.textContent = `Gol de ${match.players[previousPossession].name}. Marcador ${match.players[0].goals} a ${match.players[1].goals}.`;
    await sceneApi.goal();
  }

  renderMatch();
  if (result.event === "goal" || result.event === "save") sceneApi.reset(match.possession);
  if (periodEndPending) { await handlePeriodEnd(); return; }
  await wait(450);
  if (periodEndPending) { await handlePeriodEnd(); return; }
  nextQuestion();
}

async function startMatch(event) {
  event?.preventDefault(); audio.start(); await questionsReady;
  if (!questions.length) return;
  match = createMatch([elements.one.value, elements.two.value]); deck = []; questionCount = 0; currentQuestion = null;
  stopPeriodTimer(); period = 1; periodEndPending = false; periodTransitioning = false; matchFinished = false;
  elements.final.hidden = true; elements.setup.hidden = true; elements.match.hidden = false;
  sceneApi.dispose(); sceneApi = await createStadium(); sceneApi.setHalf(1); sceneApi.reset(0);
  renderMatch(); audio.whistle(); nextQuestion(); startPeriodTimer();
}

elements.form.addEventListener("submit", startMatch);
elements.rematch.addEventListener("click", () => {
  elements.final.hidden = true; match = createMatch(match.players.map((player) => player.name)); deck = []; questionCount = 0;
  stopPeriodTimer(); period = 1; periodEndPending = false; periodTransitioning = false; matchFinished = false;
  sceneApi.setHalf(1); sceneApi.reset(0); renderMatch(); audio.whistle(); nextQuestion(); startPeriodTimer();
});
elements.sound.addEventListener("click", () => {
  soundEnabled = !soundEnabled; elements.sound.setAttribute("aria-pressed", String(soundEnabled));
  elements.sound.setAttribute("aria-label", soundEnabled ? "Desactivar sonido" : "Activar sonido");
  elements.sound.querySelector("b").textContent = soundEnabled ? "ON" : "OFF";
  if (soundEnabled) audio.start();
});
window.addEventListener("beforeunload", () => { stopPeriodTimer(); sceneApi.dispose(); }, { once: true });

import { FIREBASE_ACTIVO, FIREBASE_CONFIG } from "./firebase-config.js";

const STORAGE_PREFIX = "basta_futbolero_room_";

class LocalRoomService {
  constructor() {
    this.channel = new BroadcastChannel("basta-futbolero");
    this.listeners = new Map();
  }

  key(code) {
    return `${STORAGE_PREFIX}${code}`;
  }

  now() {
    return Date.now();
  }

  get(code) {
    return Promise.resolve(
      JSON.parse(localStorage.getItem(this.key(code)) || "null"),
    );
  }

  withLock(code, operation) {
    if (navigator.locks)
      return navigator.locks.request(`basta-room-${code}`, operation);
    return operation();
  }

  emit(code) {
    this.listeners.get(code)?.forEach((callback) => callback());
  }

  async create(code, room) {
    return this.withLock(code, async () => {
      if (await this.get(code)) return false;
      localStorage.setItem(this.key(code), JSON.stringify(room));
      this.emit(code);
      this.channel.postMessage(code);
      return true;
    });
  }

  async mutate(code, updater) {
    return this.withLock(code, async () => {
      const current = await this.get(code);
      const next = updater(current);
      if (next === undefined) return current;
      if (next === null) localStorage.removeItem(this.key(code));
      else localStorage.setItem(this.key(code), JSON.stringify(next));
      this.emit(code);
      this.channel.postMessage(code);
      return next;
    });
  }

  subscribe(code, callback) {
    const emit = () =>
      callback(JSON.parse(localStorage.getItem(this.key(code)) || "null"));
    const onStorage = (event) => {
      if (event.key === this.key(code)) emit();
    };
    const onMessage = (event) => {
      if (event.data === code) emit();
    };
    window.addEventListener("storage", onStorage);
    this.channel.addEventListener("message", onMessage);
    if (!this.listeners.has(code)) this.listeners.set(code, new Set());
    this.listeners.get(code).add(emit);
    emit();
    return () => {
      window.removeEventListener("storage", onStorage);
      this.channel.removeEventListener("message", onMessage);
      this.listeners.get(code)?.delete(emit);
    };
  }
}

class FirebaseRoomService {
  async init() {
    const appModule =
      await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js");
    const authModule =
      await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js");
    const databaseModule =
      await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js");
    this.dbApi = databaseModule;
    const app = appModule.initializeApp(FIREBASE_CONFIG);
    const auth = authModule.getAuth(app);
    await authModule.signInAnonymously(auth);
    this.database = databaseModule.getDatabase(app);
    this.serverOffset = 0;
    databaseModule.onValue(
      databaseModule.ref(this.database, ".info/serverTimeOffset"),
      (snapshot) => (this.serverOffset = snapshot.val() || 0),
    );
  }

  now() {
    return Date.now() + this.serverOffset;
  }

  roomRef(code) {
    return this.dbApi.ref(this.database, `bastaRooms/${code}`);
  }

  async get(code) {
    const snapshot = await this.dbApi.get(this.roomRef(code));
    return snapshot.val();
  }

  async create(code, room) {
    const result = await this.dbApi.runTransaction(
      this.roomRef(code),
      (value) => (value ? undefined : room),
    );
    return result.committed;
  }

  async mutate(code, updater) {
    const result = await this.dbApi.runTransaction(this.roomRef(code), updater);
    return result.snapshot.val();
  }

  subscribe(code, callback) {
    return this.dbApi.onValue(this.roomRef(code), (snapshot) =>
      callback(snapshot.val()),
    );
  }
}

export async function crearServicioSalas() {
  if (!FIREBASE_ACTIVO)
    return { service: new LocalRoomService(), online: false };
  const service = new FirebaseRoomService();
  await service.init();
  return { service, online: true };
}

// Pega aquí la configuración web de tu proyecto Firebase para habilitar salas
// entre dispositivos. Las claves de configuración web de Firebase son públicas.
export const FIREBASE_CONFIG = {
  apiKey: "",
  authDomain: "",
  databaseURL: "",
  projectId: "",
  appId: "",
};

export const FIREBASE_ACTIVO = Object.values(FIREBASE_CONFIG).every(Boolean);

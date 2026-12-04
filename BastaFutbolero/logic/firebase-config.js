// Pega aquí la configuración web de tu proyecto Firebase para habilitar salas
// entre dispositivos. Las claves de configuración web de Firebase son públicas.
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBLPMSc9IS0Lxd8iWrJaA9bU5W6yrILoA0",
  authDomain: "bastafut11.firebaseapp.com",
  databaseURL: "https://bastafut11-default-rtdb.firebaseio.com",
  projectId: "bastafut11",
  appId: "1:960340994820:web:4419e9b627cddb0b4cfe51",
};

export const FIREBASE_ACTIVO = Object.values(FIREBASE_CONFIG).every(Boolean);

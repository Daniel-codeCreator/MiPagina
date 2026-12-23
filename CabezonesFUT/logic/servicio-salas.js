import { FIREBASE_ACTIVO, FIREBASE_CONFIG } from "../../BastaFutbolero/logic/firebase-config.js";

const VERSION_FIREBASE = "11.0.2";
const PREFIJO_SALA = "CF-";

async function crearServicioSalasCabezonesFUT() {
  if (!FIREBASE_ACTIVO) throw new Error("Firebase no está configurado para el modo en línea.");

  const [appApi, authApi, dbApi] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${VERSION_FIREBASE}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${VERSION_FIREBASE}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${VERSION_FIREBASE}/firebase-database.js`),
  ]);
  const aplicacion = appApi.getApps().find((app) => app.options.projectId === FIREBASE_CONFIG.projectId)
    || appApi.initializeApp(FIREBASE_CONFIG);
  const autenticacion = authApi.getAuth(aplicacion);
  await autenticacion.authStateReady();
  const credencial = autenticacion.currentUser
    ? { user: autenticacion.currentUser }
    : await authApi.signInAnonymously(autenticacion);
  const baseDatos = dbApi.getDatabase(aplicacion);
  let desfaseServidor = 0;
  const desuscribirReloj = dbApi.onValue(
    dbApi.ref(baseDatos, ".info/serverTimeOffset"),
    (captura) => { desfaseServidor = captura.val() || 0; },
  );
  const rutaSala = (codigo) => `bastaRooms/${PREFIJO_SALA}${codigo}`;
  const referenciaSala = (codigo) => dbApi.ref(baseDatos, rutaSala(codigo));

  return {
    uid: credencial.user.uid,
    ahora: () => Date.now() + desfaseServidor,
    obtener: async (codigo) => (await dbApi.get(referenciaSala(codigo))).val(),
    crear: async (codigo, sala) => {
      const resultado = await dbApi.runTransaction(referenciaSala(codigo), (actual) => actual ? undefined : sala);
      return resultado.committed;
    },
    mutar: async (codigo, actualizador) => {
      const resultado = await dbApi.runTransaction(referenciaSala(codigo), actualizador);
      return resultado.snapshot.val();
    },
    escuchar: (codigo, alCambiar, alError) => dbApi.onValue(
      referenciaSala(codigo),
      (captura) => alCambiar(captura.val()),
      alError,
    ),
    publicarEntrada: (codigo, uid, entrada) => dbApi.set(
      dbApi.ref(baseDatos, `${rutaSala(codigo)}/inputs/${uid}`),
      entrada,
    ),
    publicarEstado: (codigo, estado) => dbApi.set(
      dbApi.ref(baseDatos, `${rutaSala(codigo)}/state`),
      estado,
    ),
    cerrar: desuscribirReloj,
  };
}

const promesaServicio = crearServicioSalasCabezonesFUT();
window.CABEZONESFUT_SERVICIO_PROMESA = promesaServicio;
promesaServicio.catch(() => {
  // El modo contra la PC sigue disponible aunque Firebase falle.
});

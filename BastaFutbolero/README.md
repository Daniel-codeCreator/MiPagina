# Basta Futbolero

El juego funciona automáticamente en modo local entre pestañas del mismo navegador.

Para habilitar salas entre dispositivos:

1. Crea un proyecto en Firebase.
2. Activa Authentication > Anonymous.
3. Crea una Realtime Database.
4. Copia la configuración web en `logic/firebase-config.js`.
5. Publica las reglas de `firebase-rules.json` en Realtime Database > Rules.

La configuración web de Firebase identifica el proyecto, pero no es una contraseña. La seguridad de las salas depende de Authentication y de las reglas de Realtime Database.

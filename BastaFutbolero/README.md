# Basta Futbolero

El juego admite hasta cinco participantes y dos modalidades:

- **Por letra:** una letra aleatoria con temática de fútbol o categorías clásicas.
- **Por clubes:** un club aleatorio con las categorías máxima leyenda, mejor jugador actual, máximo goleador histórico, jugador con más títulos, fichaje más caro y DT más exitoso.

La modalidad por clubes incluye Real Madrid, Barcelona, Atlético de Madrid, Manchester United, Liverpool, Arsenal, Manchester City, Chelsea, Bayern Múnich, Borussia Dortmund, Juventus, AC Milan, Inter de Milán, Paris Saint-Germain, Ajax, Boca Juniors, River Plate, Municipal, Comunicaciones y Xelajú MC. Un club no se repite en dos rondas consecutivas.

Las respuestas pasan por la revisión manual del anfitrión. Una respuesta válida y única suma 10 puntos; una respuesta válida repetida suma 5. Esto permite resolver categorías con varias respuestas defendibles, como máxima leyenda o mejor jugador actual.

El juego funciona automáticamente en modo local entre pestañas del mismo navegador. La modalidad, el club elegido, las respuestas y la revisión también se sincronizan en las salas online.

Para habilitar salas entre dispositivos:

1. Crea un proyecto en Firebase.
2. Activa Authentication > Anonymous.
3. Crea una Realtime Database.
4. Copia la configuración web en `logic/firebase-config.js`.
5. Publica las reglas de `firebase-rules.json` en Realtime Database > Rules.

La configuración web de Firebase identifica el proyecto, pero no es una contraseña. La seguridad de las salas depende de Authentication y de las reglas de Realtime Database.

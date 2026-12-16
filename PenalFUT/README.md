# PenalFUT

Tanda completa con una cámara arcade situada detrás del lanzador. Se puede jugar contra la CPU o en línea 1v1.

## Flujo

1. Al lanzar, el jugador fija dirección, altura y potencia mediante tres pulsaciones.
2. La CPU responde con su penalti; aparecen unos guantes en el centro del arco y el jugador dispone de tres segundos para tocarlos o arrastrarlos al punto exacto que quiere defender.
3. Ambos equipos disponen inicialmente de cinco lanzamientos alternados.
4. La tanda termina antes si uno de los equipos ya no puede alcanzar al otro con sus tiros restantes.
5. Si continúan empatados después de cinco lanzamientos por equipo, se juega muerte súbita por parejas completas de penaltis.
6. Cuando un portero detiene el disparo, el balón rebota de regreso hacia el campo.

La tabla superior muestra al jugador a la izquierda, el resultado y la ronda en el centro, y a la CPU a la derecha. Debajo de cada equipo, `✓` representa un gol y `×` un lanzamiento fallado o detenido. Los guantes también pueden moverse con las flechas del teclado; al terminar la cuenta regresiva, el portero se lanza automáticamente. La duración puede configurarse antes de cargar el juego mediante la variable global `window.PENALFUT_TIEMPO_PORTERO_MS`.

Una potencia alta acelera el balón, pero aumenta el margen de error. La dificultad modifica tanto al portero como la precisión del lanzador rival. La partida guarda goles, paradas, victorias y mejor registro en `localStorage` con la clave `penalfut_stats_v1`.

La decisión de parada usa el mismo alcance que representan el cuerpo y los guantes del portero: si el balón entra visualmente en esa zona, el resultado siempre se registra como parada.

## Modo en línea

1. Selecciona **En línea**, escribe un nombre de hasta 18 caracteres y crea una sala o introduce un código de seis caracteres.
2. El anfitrión ocupa `home`, dispara primero y puede iniciar cuando hay exactamente dos jugadores. El visitante ocupa `away`.
3. En cada penalti el tirador fija dirección, altura y potencia con los controles habituales. El portero mueve los guantes durante tres segundos; al terminar, la posición se envía automáticamente.
4. Quien termine primero espera. La animación comienza cuando la sala contiene ambas elecciones y un único resultado resuelto.
5. Los papeles se alternan en cada penalti. Se conservan cinco tiros por equipo, cierre anticipado y muerte súbita por parejas completas.

El modo en línea usa el mismo proyecto Firebase, Authentication anónima y Realtime Database que Basta Futbolero. `servicio-salas.js` importa `BastaFutbolero/logic/firebase-config.js` y carga el SDK modular Firebase 11.0.2. El código público sigue teniendo seis caracteres, pero la ruta interna es `bastaRooms/PF-{CODIGO}` para funcionar con las reglas actuales de `bastaRooms`.

La sala guarda esta estructura principal:

```text
game: "penalfut"
code, hostId, status, players
match: indiceDisparo, fase, tiradorId, porteroId
shots/{indice}: tiradorId, porteroId, eleccionDisparo, eleccionPortero, resultado
```

Las elecciones, fases y resultados se sincronizan; los fotogramas de Canvas no. La resolución se ejecuta en una transacción, usa una semilla derivada de sala, índice y elecciones, y persiste resultado, posición del balón, posición del portero y potencia. El avance también es transaccional e idempotente por índice.

### Seguridad y limitaciones

Este es un juego casual. Las reglas actuales solo exigen autenticación y los campos básicos de la sala; no validan turnos, asientos ni elecciones, y el cliente no es una autoridad competitiva. Un usuario que manipule su cliente o escriba directamente en Realtime Database podría alterar una partida. No se usan Cloud Functions.

No se registra `onDisconnect`. Cerrar la pestaña, perder Internet o suspender el dispositivo no marca automáticamente un abandono; el rival puede quedar esperando. El botón **Salir** sí cierra el lobby si sale el anfitrión o finaliza una partida iniciada notificando al rival. Las salas terminadas no tienen limpieza automática.

## Tecnología

La lógica fuente está escrita en TypeScript en `PenalFUT.ts`. El navegador ejecuta el archivo compilado `PenalFUT.js`; la cancha, el lanzador, el balón y el portero se dibujan mediante Canvas 2D. El modo CPU no necesita Firebase ni conexión a Internet.

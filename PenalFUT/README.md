# PenalFUT

Tanda completa contra la CPU con una cámara arcade situada detrás del lanzador. El jugador alterna entre ejecutar penaltis y controlar al portero.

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

## Tecnología

La lógica fuente está escrita en TypeScript en `PenalFUT.ts`. El navegador ejecuta el archivo compilado `PenalFUT.js`; la cancha, el lanzador, el balón y el portero se dibujan mediante Canvas 2D sin dependencias externas.

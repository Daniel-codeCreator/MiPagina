# PenalFUT

Tanda individual de cinco penaltis con una cámara arcade situada detrás del lanzador.

## Flujo

1. El indicador de dirección se mueve horizontalmente y el jugador pulsa para fijarlo.
2. El indicador de altura sube y baja hasta que el jugador vuelve a pulsar.
3. El medidor de potencia oscila; el tercer clic fija la fuerza y ejecuta el disparo.
4. El portero reacciona según la dificultad y las tendencias de los tiros anteriores.

Una potencia alta dificulta la reacción del portero, pero aumenta el margen de error. La partida guarda estadísticas generales en `localStorage` con la clave `penalfut_stats_v1`.

## Tecnología

La lógica fuente está escrita en TypeScript en `PenalFUT.ts`. El navegador ejecuta el archivo compilado `PenalFUT.js`; la cancha, el lanzador, el balón y el portero se dibujan mediante Canvas 2D sin dependencias externas.

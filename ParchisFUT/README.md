# ParchísFUT

Juego de Parchís futbolero para dos, tres o cuatro participantes. Permite jugar en multijugador local o con una persona contra una, dos o tres IA.

## Modos de juego

- **Multijugador local:** conserva el flujo de dos, tres o cuatro personas en la misma pantalla.
- **1 jugador contra IA:** el primer participante es humano y los restantes son IA con nombres y colores fijos. Por defecto, cada IA responde con un 48 % de error (52 % de acierto) y elige únicamente entre movimientos legales.

## Flujo del turno

1. El jugador activo lanza un dado de seis caras.
2. El juego muestra una pregunta de fútbol con cuatro opciones.
3. Si falla, pierde el turno y no utiliza la tirada.
4. Si acierta, el juego ilumina las fichas que pueden avanzar ese resultado.
5. El jugador elige manualmente cuál de sus cuatro fichas quiere mover.

En un turno de IA, el mismo modal muestra primero la pregunta y un breve estado de pensamiento. Después resalta la opción elegida, la respuesta correcta y la explicación antes de continuar automáticamente. El modal permanece bloqueado para el jugador humano. Las preguntas quedan consumidas del mismo banco y los movimientos pasan por la misma animación y reglas que los movimientos humanos.

La ficha se desplaza visualmente casilla por casilla hasta completar el movimiento.

## Estructura de lógica

- `logic/ParchisFUT.js` es el motor y orquestador compartido. Conserva el estado, reglas, tablero, preguntas, movimientos, capturas, render y persistencia.
- `logic/controlador-ia.mjs` gestiona temporizadores cancelables, respuesta automática, heurística de fichas y reanudación de turnos IA mediante callbacks del motor.
- `logic/controlador-jugador.mjs` abre preguntas humanas y registra las interacciones de dado, respuesta, feedback y selección de fichas, bloqueándolas durante turnos IA.

Los controladores no mantienen una copia de la partida ni implementan un segundo motor de reglas.

## Porcentaje de error de la IA

La global configurable `window.PARCHISFUT_PORCENTAJE_ERROR_IA` indica el porcentaje de equivocación. Su valor predeterminado es `48`, admite números entre `0` y `100`, y los valores fuera del rango se limitan al extremo correspondiente. Los valores inválidos usan `48`.

Puede definirse antes de cargar el módulo o modificarse desde la consola durante una partida; la IA lo lee al responder, sin necesidad de recargar:

```js
window.PARCHISFUT_PORCENTAJE_ERROR_IA = 35;
```

`0` hace que la IA siempre acierte y `100` hace que siempre falle.

## Reglas

- Cada color tiene cuatro fichas.
- Después de acertar, cualquier resultado del dado permite sacar una ficha de casa.
- La llegada al estadio requiere una tirada exacta.
- Las casillas iniciales y las casillas con estrella son seguras.
- Caer sobre una ficha rival fuera de una casilla segura la devuelve a casa.
- Gana el primer jugador que lleva sus cuatro fichas al estadio.

## Datos

El banco contiene 130 preguntas en `data/questions.json`. Cada objeto incluye una categoría, el enunciado, cuatro opciones y el índice de la respuesta correcta. El juego recorre todo el banco sin repetir preguntas y, al comenzar un nuevo ciclo, excluye las dos preguntas mostradas más recientemente.

La partida se guarda en `localStorage` con la clave `parchis_fut_partida_v1`.

Cada jugador persistido incluye `isAI`. Las partidas anteriores que no tengan ese campo se interpretan como partidas de jugadores humanos.

Los archivos JSON se cargan mediante `fetch`, por lo que el proyecto debe abrirse desde un servidor HTTP y no directamente con `file://`.

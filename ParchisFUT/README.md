# ParchísFUT

Juego local de Parchís futbolero para dos, tres o cuatro participantes en la misma pantalla.

## Flujo del turno

1. El jugador activo lanza un dado de seis caras.
2. El juego muestra una pregunta de fútbol con cuatro opciones.
3. Si falla, pierde el turno y no utiliza la tirada.
4. Si acierta, el juego ilumina las fichas que pueden avanzar ese resultado.
5. El jugador elige manualmente cuál de sus cuatro fichas quiere mover.

La ficha se desplaza visualmente casilla por casilla hasta completar el movimiento.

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

Los archivos JSON se cargan mediante `fetch`, por lo que el proyecto debe abrirse desde un servidor HTTP y no directamente con `file://`.

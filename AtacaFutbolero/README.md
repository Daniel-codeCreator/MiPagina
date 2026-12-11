# Ataca Futbolero

Juego local de conquista futbolera para dos jugadores en el mismo dispositivo. Cada participante intenta controlar la mayor cantidad de clubes antes de que termine una partida de 20 minutos.

## Objetivo

Gana el jugador que tenga mas clubes conquistados cuando termine el tiempo o cuando todos los territorios alcancen su limite de batallas.

## Preparacion

1. Escribe el nombre del jugador azul.
2. Escribe el nombre del jugador rojo.
3. Pulsa `Iniciar conquista`.
4. El indicador central muestra de quien es el turno.

## Turnos

- Solo el jugador indicado en el centro puede seleccionar el siguiente club.
- Al terminar una batalla, el turno pasa al otro jugador.
- Un jugador puede atacar un territorio neutral o un club del rival.
- Un jugador no puede atacar un club que ya le pertenece.

## Conquistar un club neutral

1. El jugador de turno selecciona un club sin dueño.
2. Solo ese jugador responde una pregunta de nivel medio.
3. La respuesta debe ser correcta para conquistar el territorio.
4. Si falla, el club permanece neutral.

En una pregunta numerica de conquista inicial se debe escribir el valor exacto.

La respuesta de una conquista inicial permanece visible mientras el jugador escribe. El ocultamiento se utiliza solamente cuando atacante y defensor responden en un duelo.

La primera pregunta de cada jugador para cada club se elige al azar y queda guardada. Si ese jugador falla y vuelve a intentar el mismo club mientras siga neutral, recibe la misma pregunta. El otro jugador recibe una pregunta diferente para ese club.

## Atacar un club conquistado

1. El atacante selecciona un club que pertenece al rival.
2. Atacante y defensor escriben en campos colocados uno junto al otro.
3. Mientras escriben, las respuestas aparecen ocultas con puntos como una contraseña.
4. Ambos campos se bloquean al mismo tiempo.
5. Las respuestas reales se muestran solamente cuando ambos terminaron.

En preguntas de texto gana el unico jugador que tenga una respuesta aceptada. Si ambos aciertan o ambos fallan, el defensor conserva el club.

En preguntas numericas gana quien mas se acerque al valor correcto. Si los dos quedan a la misma distancia, el defensor conserva el club.

Los duelos seleccionan al azar una pregunta que todavía no se haya utilizado en ese territorio.

## Limite de batallas

Cada club puede participar en un maximo de tres batallas. Al alcanzar ese limite queda cerrado y ya no puede cambiar de propietario.

Los tres puntos que aparecen en cada territorio indican cuantos intentos se han utilizado.

## Corrector de nombres

El corrector funciona completamente en el navegador:

- Ignora mayusculas, tildes y signos de puntuacion.
- Reconoce alias registrados para jugadores, estadios y apodos.
- Tolera errores tipograficos pequenos mediante distancia de edicion.
- No utiliza un LLM ni envia respuestas a servicios externos.

Por ejemplo, una pregunta cuya respuesta sea `Ronaldinho` puede aceptar variantes registradas como `Ronaldino` o `Ronaldiño`.

## Paises y clubes

El atlas permite elegir una liga desde un mapa regional con paises coloreados como sus banderas y fichas con el progreso de la campaña. Al abrir una liga, el atlas se reemplaza por una vista amplia del pais dividido en territorios: cada division pertenece a un club, muestra su escudo y cambia de color segun el jugador que la controla. El boton `Volver al atlas de ligas` permite regresar al selector general.

| Liga | Clubes |
| --- | --- |
| LaLiga | Barcelona, Real Madrid y Atletico de Madrid |
| Premier League | Chelsea, Tottenham, Arsenal, Manchester City, Manchester United y Liverpool |
| Serie A | Juventus, Inter y AC Milan |
| Bundesliga | Bayern Munich y Borussia Dortmund |
| Ligue 1 | Paris Saint-Germain |
| Liga Nacional de Guatemala | Municipal y Comunicaciones |

## Arquitectura

```text
AtacaFutbolero/
|-- index.html
|-- styles.css
|-- README.md
|-- data/
|   |-- clubs.json
|   `-- questions/
|       |-- laliga.json
|       |-- premier-league.json
|       |-- serie-a.json
|       |-- bundesliga.json
|       |-- ligue-1.json
|       `-- liga-nacional-guatemala.json
`-- logic/
    |-- DatosAtaca.js
    `-- JuegoAtaca.js
```

`clubs.json` contiene los paises, ligas, clubes, colores y direcciones de los escudos.

Cada archivo de `data/questions/` contiene exclusivamente las preguntas de su liga. Cada club tiene nueve preguntas: las tres necesarias para cubrir sus batallas y seis adicionales para variar las asignaciones.

En territorios neutrales se conserva una asignacion por jugador y club. En los duelos se eligen preguntas nuevas entre las disponibles para ese territorio.

`DatosAtaca.js` carga y combina los archivos JSON. `JuegoAtaca.js` contiene el temporizador, los turnos, la correccion de respuestas y el control de territorios.

## Uso local

Los datos se cargan mediante `fetch`, por lo que el juego debe abrirse desde un servidor HTTP y no directamente con `file://`.

Desde la raiz del repositorio se puede usar:

```bash
python -m http.server 8000
```

Despues abre:

```text
http://localhost:8000/AtacaFutbolero/
```

No es necesario instalar paquetes para jugar.

## Persistencia

La partida se guarda en `localStorage` con la clave `ataca_futbolero_partida_v1`. Recargar la pagina conserva jugadores, tiempo, territorios, turnos y registro de batallas.

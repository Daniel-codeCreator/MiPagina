# Racha de Gol 3D

Partido de trivia local para dos jugadores. Cada respuesta correcta avanza el ataque; cuatro aciertos consecutivos producen un gol. Un fallo activa una parada, reinicia la racha y entrega la posesión. Se juegan dos tiempos de cinco minutos y gana quien termine con más goles; un empate se conserva como resultado final.

## Arquitectura

- `index.html`: estructura accesible del prepartido, HUD, estadio, preguntas y final.
- `styles.css`: interfaz responsive, temas oscuro y claro, feedback y movimiento reducido.
- `game.js`: controlador de partida, render procedural con Three.js y audio Web Audio.
- `logic/logic.mjs`: reglas puras, estado del partido y mazo aleatorio.
- `data/questions.json`: banco local de 40 preguntas independientes.
- `game.test.mjs`: pruebas de racha, posesión, goles, victoria y preguntas no repetidas.

Three.js se carga como módulo ES desde jsDelivr con la versión fija `0.170.0`. La escena muestra una cámara lateral de transmisión, dos equipos de once futbolistas y una secuencia de pases entre compañeros por cada respuesta correcta antes del remate. El equipo local usa camiseta de franjas granates y azul Barcelona con pantalón y medias del mismo azul; el visitante viste completamente de blanco. Los equipos conservan su lado aunque cambie la posesión y solo intercambian porterías al comenzar el segundo tiempo. El público procedural ocupa dos niveles de terrazas escalonadas en la tribuna lateral y los fondos norte y sur; cada fila retrocede y gana altura sobre la anterior. Cada aficionado tiene torso, cabeza, cabello, rostro, brazos y piernas. Sus saltos forman ondas coordinadas, aumentan conforme avanza el ataque y se acompañan con banderas y bufandas animadas en los colores de ambos equipos con el mensaje `VAMOO EQUIPO`. Las zonas exteriores sin gradería muestran un skyline procedural de edificios con fachadas iluminadas, azoteas, antenas, balizas y luminarias urbanas. No se usan modelos, texturas ni audios externos. Si Three.js o WebGL no están disponibles, aparece una vista táctica y la trivia sigue siendo jugable. El audio procedural solo se inicia después de una interacción.

La duración de cada tiempo se puede configurar antes de iniciar el partido mediante la variable global `window.RACHAGOL_DURACION_TIEMPO_MINUTOS`; su valor predeterminado es `5`.

## Desarrollo

El juego debe abrirse mediante HTTP para permitir la carga del módulo y del JSON:

```bash
python -m http.server 8000
```

Pruebas y comprobaciones:

```bash
node --test RachaGol3D/game.test.mjs
node --experimental-default-type=module --check RachaGol3D/game.js
node -e "JSON.parse(require('fs').readFileSync('RachaGol3D/data/questions.json', 'utf8'))"
```

# Juegos y Mas Futbol

Portal web de juegos, simuladores y retos de futbol. Incluye quinielas, predicciones, trivias, juegos de palabras, formaciones y experiencias multijugador.

Sitio publicado: [daniel-codecreator.github.io/MiPagina](https://daniel-codecreator.github.io/MiPagina/)

## Experiencias disponibles

| Experiencia | Descripcion |
| --- | --- |
| CabezonesFUT | Partido arcade 1 contra 1 para cabecear y patear contra la PC o un rival online. |
| Racha de Gol 3D | Partido local para dos jugadores: cuatro aciertos crean un gol durante dos tiempos de cinco minutos. |
| ¿Quién soy? Futbolero | Diez retos aleatorios de un banco de cuarenta identidades; motor en Rust y WebAssembly. |
| PenalFUT | Tanda arcade contra la CPU o en línea 1v1 para lanzar, atajar y disputar muerte súbita. |
| ParchísFUT | Parchís para una a cuatro personas, con multijugador local o rivales controlados por IA. |
| Ataca Futbolero | Conquista territorial de clubes para dos jugadores con preguntas históricas. |
| Champions League | Resultados, tabla, estadisticas, predicciones y cuadro eliminatorio 2026/27. |
| Quiniela Mundial | Pronosticos, marcadores, rondas y desempates. |
| Mundial Predict | Simulador conservado en el proyecto y marcado como proxima edicion en el portal. |
| Adivina el jugador | Juego diario para descubrir un futbolista en ocho intentos. |
| Futbol 11 | Constructor de alineaciones actuales e historicas. |
| Tat Quiz | Trivia de futbol para partidas rapidas. |
| Grid Fut | Cuadricula de conexiones entre clubes, paises y jugadores. |
| CruciFUT | Crucigrama futbolero basado en pistas. |
| Basta Futbolero | Basta por letras o por clubes con salas locales y multijugador mediante Firebase. |
| Mundo11 | Juego de palabras para adivinar apellidos de futbolistas. |

## Arquitectura

El proyecto es una aplicacion web estatica. No utiliza un framework de interfaz, un servidor de aplicacion ni una base de datos propia.

```text
MiPagina/
|-- index.html                 Portal principal
|-- portal.css                 Estilos del portal principal
|-- portal.js                  Interacciones del portal (filtros, juego aleatorio y animaciones)
|-- site.css                   Estilos compartidos de las paginas de juego
|-- site-loader.js             Cargador comun de las paginas de juego
|-- game-theme.css             Ajustes de tema para los juegos
|-- portal-theme.ts            Fuente TypeScript del selector de tema
|-- portal-theme.js            JavaScript compilado usado por el navegador
|-- CabezonesFUT/              Fútbol arcade 1v1 contra la PC o en línea
|-- PenalFUT/                  Tanda de penaltis con cámara arcade
|-- QuienSoyFutbolero/         Juego de identidades en Rust y WebAssembly
|-- AtacaFutbolero/            Conquista de clubes para dos jugadores
|-- RachaGol3D/                Partido de trivia local con estadio procedural 3D
|-- ParchisFUT/                Parchís futbolero para dos a cuatro jugadores
|-- ChampionsLeague/           Simulador de Champions y sincronizacion ESPN
|-- Quiniela/                  Quiniela Mundial
|-- MundialPredict/            Simulador Mundial Predict
|-- AdivinaJugador/            Juego Adivina el jugador
|-- Futbol11/                  Constructor de alineaciones
|-- TatQuiz/                   Trivia
|-- GridFut/                   Juego de cuadricula
|-- CruciFUT/                  Crucigrama
|-- BastaFutbolero/            Juego multijugador
`-- Mundo11/                   Juego de palabras
```

Cada carpeta contiene su propio `index.html`, estilos, datos y logica. Los juegos se pueden mantener de forma independiente y comparten solamente los recursos globales del portal.

### Racha de Gol 3D

Partido local para dos jugadores de diez minutos, dividido en dos tiempos configurables de cinco. Cada acierto avanza una racha de cuatro tramos; un fallo produce una parada y cambia la posesión, mientras que el cuarto acierto termina en gol. Los equipos solo cambian de portería al descanso y gana quien tenga más goles al terminar, con empate permitido. La escena usa Three.js `0.170.0` desde jsDelivr y construye el estadio, futbolistas, público, balón y porterías con geometrías procedurales, sin modelos externos. La lógica pura y el banco local de cuarenta preguntas permiten probar las reglas sin depender del render. Más información en [`RachaGol3D/README.md`](RachaGol3D/README.md).

### ¿Quién soy? Futbolero

Minijuego individual de 8 a 12 minutos que selecciona diez preguntas sin repetir de un banco de cuarenta jugadores, clubes, selecciones, entrenadores y estadios. Cada identidad ofrece cuatro pistas con valor decreciente y cuatro intentos; los tres primeros errores revelan la pista siguiente. Al terminar la ronda se descubre una imagen de la identidad. Las preguntas, respuestas, normalización, puntuación, artículos y progreso se resuelven en Rust compilado a WebAssembly; `adaptador.js` conecta el motor y carga las imágenes desde Wikipedia. Más información en [`QuienSoyFutbolero/README.md`](QuienSoyFutbolero/README.md).

### PenalFUT

Tanda completa contra la CPU o en línea 1v1. El jugador alterna entre construir sus disparos y controlar las estiradas del portero; se aplican cierre anticipado después de resultados inalcanzables y muerte súbita tras un empate en cinco rondas. La lógica fuente está escrita en TypeScript y la escena arcade se dibuja con Canvas 2D.

El modo en línea reutiliza la configuración, Authentication anónima y Realtime Database de Basta Futbolero. Las salas se guardan bajo `bastaRooms/PF-{CODIGO}` para ser compatibles con las reglas desplegadas actuales; el prefijo no se muestra al usuario. Solo se sincronizan elecciones, fase y resultado determinista, no animaciones. Es un modo casual sin autoridad de servidor, Cloud Functions ni detección automática al cerrar la pestaña. Más información en [`PenalFUT/README.md`](PenalFUT/README.md).

### CabezonesFUT

Partido lateral 1 contra 1 con un único motor de física para ambos modos. El jugador puede moverse, saltar, cabecear y patear; gana quien marque más goles durante los tres minutos configurados por `window.CABEZONESFUT_DURACION_PARTIDO_SEGUNDOS`. Incluye amistosos y una eliminatoria contra la PC de cuartos, semifinal y final entre ocho clubes europeos.

El modo contra la PC genera entradas mediante un controlador independiente. En línea reutiliza Firebase Authentication y Realtime Database con salas `bastaRooms/CF-{CODIGO}`: el anfitrión mantiene la autoridad física y el visitante envía entradas compactas. Más información en [`CabezonesFUT/README.md`](CabezonesFUT/README.md).

### Ataca Futbolero

Es un juego local para dos participantes en la misma pantalla. La partida dura 20 minutos, cada club admite hasta tres batallas y gana quien controle mas territorios. Para conquistar un club neutral solo responde el jugador de turno y debe acertar; para quitarle un club al rival, atacante y defensor responden con sus respuestas ocultas.

El corrector de nombres se ejecuta localmente. Normaliza mayusculas, tildes y puntuacion, reconoce alias registrados y tolera errores tipograficos pequenos mediante distancia de edicion. No usa un LLM ni envia las respuestas a servicios externos.

Los equipos y sus escudos se configuran en `AtacaFutbolero/data/clubs.json`. Las preguntas estan separadas por competicion dentro de `AtacaFutbolero/data/questions/`: LaLiga, Premier League, Serie A, Bundesliga, Ligue 1 y Liga Nacional de Guatemala. La logica carga y combina estos JSON al iniciar el juego.

Las reglas completas y la guia para ampliar el juego estan en [`AtacaFutbolero/README.md`](AtacaFutbolero/README.md).

### ParchísFUT

Juego para una a cuatro personas. Permite multijugador local con dos, tres o cuatro participantes, o un modo individual contra una, dos o tres IA. Cada jugador controla cuatro fichas, lanza el dado y debe responder correctamente una pregunta de opcion multiple para utilizar la tirada. La IA consume las mismas preguntas y usa los mismos movimientos, capturas y animaciones que una persona.

Las preguntas se administran en `ParchisFUT/data/questions.json`. Las reglas completas estan en [`ParchisFUT/README.md`](ParchisFUT/README.md).

### Flujo general

1. `index.html` presenta el catalogo y enlaza a cada experiencia.
2. El navegador carga directamente los archivos HTML, CSS y JavaScript de la carpeta elegida.
3. Las partidas y preferencias se guardan en `localStorage` o `sessionStorage` cuando la experiencia lo necesita.
4. GitHub Pages publica los mismos archivos estaticos, sin un proceso de compilacion obligatorio.

### Champions League

`ChampionsLeague/app.js` coordina los tres modos disponibles:

- **Resultados reales:** sincroniza marcadores, clasificacion, goleadores y asistentes desde endpoints publicos de ESPN.
- **Prediccion propia:** permite introducir resultados y construir un escenario personal.
- **Prediccion IA:** genera resultados mediante reglas y distribuciones probabilisticas ejecutadas en el navegador.

La prediccion IA es una simulacion local. No utiliza un LLM, no envia instrucciones a un modelo externo y no necesita una API key.

La sincronizacion de ESPN usa datos de respaldo y cache local. Si el servicio no responde, la pagina conserva la ultima informacion disponible y sigue funcionando en modo degradado.

### Basta Futbolero

El juego funciona entre pestanas del mismo navegador usando almacenamiento local. Permite jugar el Basta tradicional por letras o una modalidad por clubes con seis categorías históricas. Para salas entre dispositivos utiliza Firebase Authentication anonimo y Realtime Database.

La configuracion se encuentra en `BastaFutbolero/logic/firebase-config.js`. La clave web identifica el proyecto de Firebase y no sustituye las reglas de seguridad. Si se conecta otro proyecto, deben configurarse Authentication, Realtime Database y sus reglas. Hay instrucciones adicionales en [`BastaFutbolero/README.md`](BastaFutbolero/README.md).

## Uso local

### Requisitos para jugar

No es necesario instalar paquetes. Solo se necesita un navegador moderno y conexion a Internet para los datos en vivo, Firebase, escudos, banderas y otras imagenes externas.

Se recomienda abrir el proyecto mediante un servidor HTTP local. Abrir `index.html` directamente con `file://` puede impedir solicitudes externas o modulos JavaScript por las politicas de seguridad del navegador.

Primero descarga el repositorio y entra en su carpeta:

```bash
git clone https://github.com/Daniel-codeCreator/MiPagina.git
cd MiPagina
```

### Opcion 1: Python

Desde la raiz del repositorio:

```bash
python -m http.server 8000
```

En Windows tambien puede usarse:

```powershell
py -m http.server 8000
```

Despues abre [http://localhost:8000](http://localhost:8000).

### Opcion 2: Node.js

Si ya tienes Node.js instalado, `npx` puede descargar temporalmente el servidor `serve`:

```bash
npx serve .
```

Abre la direccion local que muestre el comando.

## Desarrollo

Node.js es necesario para recompilar el selector de tema y PenalFUT, ambos escritos en TypeScript, y para preparar el paquete de despliegue de Netlify. Rust solo es necesario si se modifica el motor de ¿Quién soy? Futbolero; el `.wasm` compilado está versionado para que GitHub Pages y Netlify puedan servirlo directamente.

Instala exactamente las dependencias registradas:

```bash
npm ci
```

Compila únicamente `portal-theme.ts`:

```bash
npm run build:theme
```

PenalFUT se puede compilar de forma independiente con:

```bash
npm run build:penal
```

Para compilar todo y generar el sitio listo para Netlify:

```bash
npm run build
```

Los archivos JavaScript compilados están versionados porque GitHub Pages los sirve directamente desde la raíz. El build completo también crea `dist/`, pero esa carpeta se regenera y está excluida de Git.

## Servicios externos

| Servicio | Uso | Obligatorio |
| --- | --- | --- |
| ESPN | Marcadores y estadisticas de Champions. | No; existe fallback local. |
| Firebase | Salas de Basta y modo en línea 1v1 de PenalFUT entre dispositivos. | No; los demás modos siguen disponibles. |
| UEFA, FotMob y FlagCDN | Escudos y banderas. | No; la interfaz dispone de alternativas visuales. |
| Google Fonts | Tipografias de algunas paginas. | No; el navegador usa fuentes de respaldo. |

Los endpoints de ESPN usados por el proyecto son publicos y no requieren token, pero no forman parte de un contrato de API controlado por este repositorio. Un cambio del proveedor puede activar el modo de respaldo.

## Persistencia y privacidad

- Las predicciones, partidas, estadisticas locales y preferencias de tema se guardan en el navegador.
- Borrar los datos del sitio en el navegador elimina ese progreso local.
- Champions no envia predicciones personales a ESPN.
- Basta Futbolero y PenalFUT solo usan Firebase para sus salas entre dispositivos.

## Publicacion

### GitHub Pages

La raíz del repositorio contiene la página principal y los archivos JavaScript compilados. GitHub Pages puede publicar directamente esa raíz sin ejecutar un comando de construcción.

### Netlify

Netlify usa la configuración versionada en `netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = "dist"
```

El comando `npm run build` realiza tres pasos:

1. Compila `portal-theme.ts` en `portal-theme.js`.
2. Compila `PenalFUT/PenalFUT.ts` en `PenalFUT/PenalFUT.js`.
3. Ejecuta `prepare-dist.mjs`, que limpia y vuelve a crear `dist/` con el portal, los juegos y los recursos estáticos necesarios.

La carpeta `dist/` está incluida en `.gitignore` porque es un resultado del build. Netlify la genera nuevamente en cada despliegue.

Esta preparación se añadió porque Netlify estaba configurado para publicar `dist`, pero el build anterior solo compilaba JavaScript en sus carpetas originales. La compilación terminaba, pero el despliegue fallaba con `Deploy directory 'dist' does not exist`. Ahora el directorio publicado siempre se crea antes de la etapa de despliegue.

Antes de publicar cambios en el tema se recomienda ejecutar:

```bash
npm ci
npm run build
npm audit
```

Para cambios en JavaScript tambien puede comprobarse la sintaxis con:

```bash
node --check ruta/al/archivo.js
```

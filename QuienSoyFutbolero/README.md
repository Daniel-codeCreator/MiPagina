# ¿Quién soy? Futbolero

Minijuego con un banco de cuarenta identidades de fútbol. El motor está escrito en Rust y se ejecuta en el navegador mediante WebAssembly.

## Reglas

1. Cada partida selecciona diez preguntas sin repetir y en orden aleatorio de un banco de cuarenta identidades.
2. Hay cuatro pistas por identidad. La primera vale 1,000 puntos; las siguientes valen 750, 500 y 300.
3. El jugador dispone de cuatro intentos por pregunta. Los tres primeros errores revelan, respectivamente, las pistas 2, 3 y 4 y reducen los puntos disponibles; el cuarto error termina la ronda.
4. Las respuestas ignoran mayúsculas, espacios adicionales y tildes.
5. Las categorías son jugador, club, selección, entrenador y estadio, con ocho identidades de cada tipo.
6. Una partida suele durar entre 8 y 12 minutos.
7. Al terminar cada ronda, la tarjeta intenta mostrar desde Wikipedia en inglés una imagen de la persona, el escudo o una foto del estadio. Si la imagen o la red no están disponibles, revela claramente el nombre en la propia tarjeta.

## Ejecutar en Windows con CMD

El repositorio ya incluye el archivo WebAssembly compilado. Para jugar no necesitas instalar Rust, pero debes abrir el sitio desde un servidor HTTP: no funciona correctamente abriendo `index.html` con doble clic.

1. Instala Python si `py --version` no funciona:

```cmd
winget install --id Python.Python.3.13 -e
```

2. Abre una nueva ventana de CMD y entra en la carpeta principal del repositorio:

```cmd
cd /d C:\ruta\a\CalendarioMundial
```

3. Inicia el servidor local:

```cmd
py -m http.server 8000
```

4. Abre esta dirección en el navegador:

```text
http://localhost:8000/QuienSoyFutbolero/
```

Mantén la ventana de CMD abierta mientras juegas. Para detener el servidor, presiona `Ctrl+C`.

### Alternativa con Node.js

Si ya tienes Node.js instalado, puedes usar este comando desde la carpeta principal:

```cmd
npx serve .
```

CMD mostrará la dirección local que debes abrir.

## Modificar y compilar el motor Rust

Esta sección solo es necesaria si cambias `src\lib.rs`. Instala Rust desde CMD:

```cmd
winget install --id Rustlang.Rustup -e
```

Cierra CMD, abre una ventana nueva y ejecuta:

```cmd
rustup default stable
rustup target add wasm32-unknown-unknown
```

Desde la carpeta principal de `CalendarioMundial`, compila y copia el nuevo WebAssembly:

```cmd
cargo build --manifest-path QuienSoyFutbolero\Cargo.toml --target wasm32-unknown-unknown --release
copy /Y QuienSoyFutbolero\target\wasm32-unknown-unknown\release\quien_soy_futbolero.wasm QuienSoyFutbolero\pkg\quien_soy_futbolero.wasm
```

Si `cargo` no se reconoce después de instalar Rust, cierra y vuelve a abrir CMD. También puedes invocarlo directamente con `%USERPROFILE%\.cargo\bin\cargo.exe`.

Para preparar además la versión completa de despliegue en `dist\`, instala las dependencias del portal y ejecuta el build:

```cmd
npm install
npm run build
```

El archivo `adaptador.js` carga WebAssembly, conecta eventos del DOM y solicita a Wikipedia en inglés la imagen del artículo que exporta Rust. Mantiene una caché de imágenes durante la sesión, descarta respuestas tardías al cambiar de ronda y muestra una revelación textual si la red falla. Las preguntas, pistas, artículos, intentos, normalización, puntuación y progreso se resuelven en `src/lib.rs`.

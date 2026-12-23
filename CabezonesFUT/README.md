# CabezonesFUT

Juego de fútbol lateral 1 contra 1. Los futbolistas solo pueden desplazarse, saltar, cabecear y patear. Gana quien marque más goles antes de terminar el tiempo; el empate está permitido.

## Formatos

- `Amistoso`: partido independiente contra la PC o en línea.
- `Eliminatoria`: torneo contra la PC con cuartos de final, semifinal y final. Permite elegir Barcelona, Bayern, PSG, Manchester City, Real Madrid, Liverpool, Arsenal o Atlético.

Los partidos eliminatorios continúan en muerte súbita cuando terminan empatados. Los colores del club local y visitante se aplican a camisetas, aficionados, banderas, pancartas y confeti.

## Controles

- `A`/`D` o flechas: movimiento.
- `W` o flecha arriba: salto.
- `Espacio` o `F`: patada.
- En pantallas táctiles se muestran controles equivalentes debajo de la cancha.

## Duración global

La duración predeterminada es de tres minutos. Puede cambiarse antes de cargar `CabezonesFUT.js`:

```js
window.CABEZONESFUT_DURACION_PARTIDO_SEGUNDOS = 180;
```

`config.js` define `180` únicamente cuando la variable todavía no contiene un número finito.

El tiempo máximo que un balón puede permanecer inmóvil en cualquier parte de la cancha también es global. Su valor predeterminado es de tres segundos:

```js
window.CABEZONESFUT_TIEMPO_BALON_ATASCADO_MS = 3000;
```

Al superar ese tiempo, solo el balón reaparece elevado en el centro y cae como en el saque inicial. El marcador, los jugadores y el cronómetro no se reinician. Permanecer tres segundos sobre cualquiera de las porterías también activa el reinicio, aunque un jugador siga moviendo ligeramente la pelota.

## Arquitectura

- `logic/motor.js`: reglas, estado y física compartida por todos los modos.
- `logic/modo-pc.js`: genera únicamente los controles del rival manejado por la PC.
- `logic/modo-online.js`: adapta entradas y limita la frecuencia de sincronización.
- `logic/servicio-salas.js`: Authentication anónima y Realtime Database de Firebase.
- `logic/CabezonesFUT.js`: interfaz, render Canvas y coordinación de los modos.
- `logic/config.js`: duración global predeterminada del partido.
- `logic/logicEliminatoria.ts`: fuente TypeScript del cuadro, clubes, cruces y avance de rondas.
- `logic/logicEliminatoria.js`: módulo compilado que consume el navegador.

El modo online usa salas `bastaRooms/CF-{CODIGO}`. El anfitrión simula la física y publica el estado aproximadamente quince veces por segundo; el visitante solo envía sus controles. Las transacciones se reservan para crear, unir, iniciar, abandonar y finalizar el partido.

Es un multijugador casual: no utiliza servidor dedicado, Cloud Functions ni medidas competitivas contra trampas. El modo contra la PC funciona sin Firebase.

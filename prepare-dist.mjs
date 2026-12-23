import { cp, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";

const output = "dist";
const staticEntries = [
  "AdivinaJugador",
  "AtacaFutbolero",
  "BastaFutbolero",
  "CabezonesFUT",
  "ChampionsLeague",
  "CruciFUT",
  "Futbol11",
  "GridFut",
  "MundialPredict",
  "Mundo11",
  "ParchisFUT",
  "PenalFUT",
  "Quiniela",
  "QuienSoyFutbolero",
  "RachaGol3D",
  "TatQuiz",
  "favicon.svg",
  "game-theme.css",
  "index.html",
  "portal-theme.js",
  "portal.css",
  "portal.js",
  "site-loader.js",
  "site.css",
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

await Promise.all(
  staticEntries.map((entry) =>
    cp(entry, join(output, entry), { recursive: true }),
  ),
);

console.log(`Sitio estático preparado en ${output}/`);

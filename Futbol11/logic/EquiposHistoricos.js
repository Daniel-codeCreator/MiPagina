const equiposHistoricos = [
  {
    nombre: "Barcelona",
    jugadores: crearPlantilla([
      ["Andoni Zubizarreta", "POR"],
      ["Dani Alves", "LD"],
      ["Carles Puyol", "DFC"],
      ["Ronald Koeman", "DFC"],
      ["Jordi Alba", "LI"],
      ["Sergio Busquets", "MCD"],
      ["Xavi", "MC"],
      ["Andrés Iniesta", "MC"],
      ["Ronaldinho", "EI"],
      ["Lionel Messi", "ED"],
      ["Johan Cruyff", "DC"],
    ]),
  },
  {
    nombre: "Real Madrid",
    jugadores: crearPlantilla([
      ["Iker Casillas", "POR"],
      ["Dani Carvajal", "LD"],
      ["Sergio Ramos", "DFC"],
      ["Fernando Hierro", "DFC"],
      ["Roberto Carlos", "LI"],
      ["Claude Makélélé", "MCD"],
      ["Luka Modrić", "MC"],
      ["Zinedine Zidane", "MC"],
      ["Cristiano Ronaldo", "EI"],
      ["Luís Figo", "ED"],
      ["Alfredo Di Stéfano", "DC"],
    ]),
  },
  {
    nombre: "PSG",
    jugadores: crearPlantilla([
      ["Bernard Lama", "POR"],
      ["Achraf Hakimi", "LD"],
      ["Thiago Silva", "DFC"],
      ["Marquinhos", "DFC"],
      ["Maxwell", "LI"],
      ["Thiago Motta", "MCD"],
      ["Marco Verratti", "MC"],
      ["Raí", "MC"],
      ["Neymar", "EI"],
      ["Ronaldinho", "ED"],
      ["Kylian Mbappé", "DC"],
    ]),
  },
  {
    nombre: "Manchester City",
    jugadores: crearPlantilla([
      ["Ederson", "POR"],
      ["Kyle Walker", "LD"],
      ["Vincent Kompany", "DFC"],
      ["John Stones", "DFC"],
      ["Joško Gvardiol", "LI"],
      ["Rodri", "MCD"],
      ["Kevin De Bruyne", "MC"],
      ["David Silva", "MC"],
      ["Jack Grealish", "EI"],
      ["Riyad Mahrez", "ED"],
      ["Sergio Agüero", "DC"],
    ]),
  },
  {
    nombre: "Bayern Munich",
    jugadores: crearPlantilla([
      ["Manuel Neuer", "POR"],
      ["Philipp Lahm", "LD"],
      ["Franz Beckenbauer", "DFC"],
      ["Hans-Georg Schwarzenbeck", "DFC"],
      ["David Alaba", "LI"],
      ["Lothar Matthäus", "MCD"],
      ["Joshua Kimmich", "MC"],
      ["Thomas Müller", "MC"],
      ["Franck Ribéry", "EI"],
      ["Arjen Robben", "ED"],
      ["Gerd Müller", "DC"],
    ]),
  },
  {
    nombre: "Manchester United",
    jugadores: crearPlantilla([
      ["Peter Schmeichel", "POR"],
      ["Gary Neville", "LD"],
      ["Rio Ferdinand", "DFC"],
      ["Nemanja Vidić", "DFC"],
      ["Patrice Evra", "LI"],
      ["Roy Keane", "MCD"],
      ["Paul Scholes", "MC"],
      ["Eric Cantona", "MC"],
      ["Ryan Giggs", "EI"],
      ["David Beckham", "ED"],
      ["Wayne Rooney", "DC"],
    ]),
  },
  {
    nombre: "Juventus",
    jugadores: crearPlantilla([
      ["Gianluigi Buffon", "POR"],
      ["Gianluca Zambrotta", "LD"],
      ["Gaetano Scirea", "DFC"],
      ["Giorgio Chiellini", "DFC"],
      ["Antonio Cabrini", "LI"],
      ["Andrea Pirlo", "MCD"],
      ["Arturo Vidal", "MC"],
      ["Michel Platini", "MC"],
      ["Pavel Nedvěd", "EI"],
      ["Alessandro Del Piero", "ED"],
      ["David Trezeguet", "DC"],
    ]),
  },
  {
    nombre: "Liverpool",
    jugadores: crearPlantilla([
      ["Ray Clemence", "POR"],
      ["Trent Alexander-Arnold", "LD"],
      ["Virgil van Dijk", "DFC"],
      ["Jamie Carragher", "DFC"],
      ["Andrew Robertson", "LI"],
      ["Xabi Alonso", "MCD"],
      ["Steven Gerrard", "MC"],
      ["Kenny Dalglish", "MC"],
      ["Sadio Mané", "EI"],
      ["Mohamed Salah", "ED"],
      ["Ian Rush", "DC"],
    ]),
  },
  {
    nombre: "Arsenal",
    jugadores: crearPlantilla([
      ["David Seaman", "POR"],
      ["Bacary Sagna", "LD"],
      ["Sol Campbell", "DFC"],
      ["Tony Adams", "DFC"],
      ["Ashley Cole", "LI"],
      ["Patrick Vieira", "MCD"],
      ["Cesc Fàbregas", "MC"],
      ["Dennis Bergkamp", "MC"],
      ["Robert Pirès", "EI"],
      ["Freddie Ljungberg", "ED"],
      ["Thierry Henry", "DC"],
    ]),
  },
  {
    nombre: "Chelsea",
    jugadores: crearPlantilla([
      ["Petr Čech", "POR"],
      ["Branislav Ivanović", "LD"],
      ["John Terry", "DFC"],
      ["Ricardo Carvalho", "DFC"],
      ["Ashley Cole", "LI"],
      ["Claude Makélélé", "MCD"],
      ["Frank Lampard", "MC"],
      ["Gianfranco Zola", "MC"],
      ["Eden Hazard", "EI"],
      ["Arjen Robben", "ED"],
      ["Didier Drogba", "DC"],
    ]),
  },
  {
    nombre: "Inter",
    jugadores: crearPlantilla([
      ["Walter Zenga", "POR"],
      ["Javier Zanetti", "LD"],
      ["Giuseppe Bergomi", "DFC"],
      ["Marco Materazzi", "DFC"],
      ["Giacinto Facchetti", "LI"],
      ["Esteban Cambiasso", "MCD"],
      ["Lothar Matthäus", "MC"],
      ["Wesley Sneijder", "MC"],
      ["Ronaldo", "EI"],
      ["Samuel Eto'o", "ED"],
      ["Diego Milito", "DC"],
    ]),
  },
];

// Leyendas que pertenecen a más de uno de los clubes disponibles en el juego.
const leyendasCompartidas = [
  {
    clubes: ["Real Madrid", "Bayern Munich"],
    nombre: "Toni Kroos",
    posiciones: ["MC", "MCD"],
  },
  {
    clubes: ["Juventus", "Inter"],
    nombre: "Andrea Pirlo",
    posiciones: ["MC", "MCD"],
  },
  {
    clubes: ["Real Madrid", "Juventus"],
    nombre: "Zinedine Zidane",
    posiciones: ["MC", "MCO"],
  },
  {
    clubes: ["Barcelona", "Real Madrid", "Inter"],
    nombre: "Luís Figo",
    posiciones: ["ED", "MCO"],
  },
  {
    clubes: ["Barcelona", "Inter"],
    nombre: "Ronaldo Nazário",
    posiciones: ["DC"],
  },
  {
    clubes: ["Barcelona", "Inter"],
    nombre: "Samuel Eto'o",
    posiciones: ["DC", "ED"],
  },
  {
    clubes: ["Manchester United", "Real Madrid", "PSG"],
    nombre: "David Beckham",
    posiciones: ["ED", "MC"],
  },
  {
    clubes: ["Manchester United", "Real Madrid", "Juventus"],
    nombre: "Cristiano Ronaldo",
    posiciones: ["EI", "DC"],
  },
  {
    clubes: ["Arsenal", "Barcelona"],
    nombre: "Thierry Henry",
    posiciones: ["DC", "EI"],
  },
  {
    clubes: ["Arsenal", "Barcelona", "Chelsea"],
    nombre: "Cesc Fàbregas",
    posiciones: ["MC", "MCO"],
  },
  { clubes: ["Arsenal", "Chelsea"], nombre: "Ashley Cole", posiciones: ["LI"] },
  {
    clubes: ["Chelsea", "Bayern Munich"],
    nombre: "Arjen Robben",
    posiciones: ["ED", "EI"],
  },
  {
    clubes: ["Inter", "PSG"],
    nombre: "Thiago Motta",
    posiciones: ["MCD", "MC"],
  },
  {
    clubes: ["Juventus", "Bayern Munich", "Inter"],
    nombre: "Arturo Vidal",
    posiciones: ["MC", "MCD"],
  },
  {
    clubes: ["Juventus", "Manchester United"],
    nombre: "Paul Pogba",
    posiciones: ["MC", "MCO"],
  },
  {
    clubes: ["Manchester United", "Chelsea", "Inter"],
    nombre: "Romelu Lukaku",
    posiciones: ["DC"],
  },
  {
    clubes: ["Juventus", "Inter", "PSG", "Barcelona"],
    nombre: "Zlatan Ibrahimović",
    posiciones: ["DC"],
  },
];

leyendasCompartidas.forEach((leyenda) => {
  leyenda.clubes.forEach((nombreClub) => {
    const equipo = equiposHistoricos.find(
      (candidato) => candidato.nombre === nombreClub,
    );
    if (
      equipo &&
      !equipo.jugadores.some((jugador) => jugador.nombre === leyenda.nombre)
    ) {
      equipo.jugadores.push({
        nombre: leyenda.nombre,
        posiciones: leyenda.posiciones,
      });
    }
  });
});

equiposHistoricos.forEach((equipo) => {
  equipo.escudo = `https://img.uefa.com/imgml/TP/teams/logos/70x70/${escudosPorEquipo[equipo.nombre]}.png`;
});

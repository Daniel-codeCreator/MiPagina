// Plantillas verificadas para la temporada 2026/27 y datos históricos de UEFA/FIFA.
// Las respuestas se normalizan sin espacios ni tildes para usarlas en el crucigrama.
const jugador = (respuesta, pais, club, posicion) => ({
  respuesta,
  tipo: "Jugador",
  icono: "",
  etiquetaPrincipal: "País",
  pistaPrincipal: pais,
  etiquetaSecundaria: "Club",
  pistaSecundaria: club,
  etiquetaTerciaria: "Posición",
  pistaTerciaria: posicion,
});

// Trivia: solo lleva la pista principal (temporada, año o edición).
// Sin finalista, sede, resultado, segundo lugar ni datos extra.
const trivia = (respuesta, icono, pistaPrincipal) => ({
  respuesta,
  tipo: "Trivia",
  icono,
  etiquetaPrincipal: "Dato",
  pistaPrincipal,
  etiquetaSecundaria: null,
  pistaSecundaria: null,
  etiquetaTerciaria: null,
  pistaTerciaria: null,
});

const PISTAS_CRUCIFUT = [
  // Arsenal - UEFA Champions League 2026/27 squad.
  jugador("SAKA", "Inglaterra", "Arsenal", "DEL"),
  jugador("RICE", "Inglaterra", "Arsenal", "MED"),
  jugador("ODEGAARD", "Noruega", "Arsenal", "MED"),
  jugador("SALIBA", "Francia", "Arsenal", "DEF"),
  jugador("GYOKERES", "Suecia", "Arsenal", "DEL"),

  // Atletico de Madrid - plantilla 2026/27.
  jugador("ALVAREZ", "Argentina", "Atletico de Madrid", "DEL"),
  jugador("OBLAK", "Eslovenia", "Atletico de Madrid", "POR"),
  jugador("LLORENTE", "Espana", "Atletico de Madrid", "MED"),
  jugador("ROMERO", "Argentina", "Atletico de Madrid", "DEF"),

  // Barcelona - plantilla oficial 2026/27.
  jugador("YAMAL", "Espana", "Barcelona", "DEL"),
  jugador("PEDRI", "Espana", "Barcelona", "MED"),
  jugador("RAPHINHA", "Brasil", "Barcelona", "DEL"),
  jugador("GAVI", "Espana", "Barcelona", "MED"),
  jugador("CUBARSI", "Espana", "Barcelona", "DEF"),
  jugador("OLMO", "Espana", "Barcelona", "MED"),
  jugador("RODRI", "Espana", "Barcelona", "MED"),

  // Bayern Munchen - UEFA/Bundesliga 2026/27 squad.
  jugador("KANE", "Inglaterra", "Bayern Munchen", "DEL"),
  jugador("MUSIALA", "Alemania", "Bayern Munchen", "MED"),
  jugador("KIMMICH", "Alemania", "Bayern Munchen", "MED"),
  jugador("DAVIES", "Canada", "Bayern Munchen", "DEF"),
  jugador("OLISE", "Francia", "Bayern Munchen", "DEL"),

  // Chelsea - plantilla 2026/27.
  jugador("PALMER", "Inglaterra", "Chelsea", "MED"),
  jugador("CAICEDO", "Ecuador", "Chelsea", "MED"),
  jugador("ROGERS", "Inglaterra", "Chelsea", "DEL"),
  jugador("JAMES", "Inglaterra", "Chelsea", "DEF"),
  jugador("NETO", "Portugal", "Chelsea", "DEL"),

  // Inter - plantilla oficial/UEFA 2026/27.
  jugador("LAUTARO", "Argentina", "Inter", "DEL"),
  jugador("BASTONI", "Italia", "Inter", "DEF"),
  jugador("BARELLA", "Italia", "Inter", "MED"),
  jugador("THURAM", "Francia", "Inter", "DEL"),
  jugador("CALHANOGLU", "Turquia", "Inter", "MED"),

  // Liverpool - UEFA Champions League 2026/27 squad.
  jugador("BARCOLA", "Francia", "Liverpool", "DEL"),
  jugador("ALISSON", "Brasil", "Liverpool", "POR"),
  jugador("MACALLISTER", "Argentina", "Liverpool", "MED"),
  jugador("JACQUET", "Francia", "Liverpool", "DEF"),
  jugador("WIRTZ", "Alemania", "Liverpool", "MED"),

  // Manchester City - UEFA Champions League 2026/27 squad.
  jugador("HAALAND", "Noruega", "Manchester City", "DEL"),
  jugador("ANDERSON", "Inglaterra", "Manchester City", "MED"),
  jugador("FERNANDEZ", "Argentina", "Manchester City", "MED"),
  jugador("FODEN", "Inglaterra", "Manchester City", "MED"),
  jugador("GVARDIOL", "Croacia", "Manchester City", "DEF"),
  jugador("DOKU", "Belgica", "Manchester City", "DEL"),

  // Paris Saint-Germain - plantilla oficial/UEFA 2026/27.
  jugador("DEMBELE", "Francia", "PSG", "DEL"),
  jugador("MARQUINHOS", "Brasil", "PSG", "DEF"),
  jugador("VITINHA", "Portugal", "PSG", "MED"),
  jugador("HAKIMI", "Marruecos", "PSG", "DEF"),
  jugador("DOUE", "Francia", "PSG", "DEL"),

  // Real Madrid - plantilla oficial 2026/27.
  jugador("MBAPPE", "Francia", "Real Madrid", "DEL"),
  jugador("VINICIUS", "Brasil", "Real Madrid", "DEL"),
  jugador("BELLINGHAM", "Inglaterra", "Real Madrid", "MED"),
  jugador("VALVERDE", "Uruguay", "Real Madrid", "MED"),
  jugador("RODRYGO", "Brasil", "Real Madrid", "DEL"),
  jugador("COURTOIS", "Belgica", "Real Madrid", "POR"),
  jugador("KONATE", "Francia", "Real Madrid", "DEF"),

  // Historia de Champions League.
  trivia("BARCELONA", "🏆", "Campeón de la Champions 2014/15"),
  trivia("LIVERPOOL", "🏆", "Campeón de la Champions 2018/19"),
  trivia("INTER", "🏆", "Campeón de la Champions 2009/10"),
  trivia("AJAX", "🏆", "Campeón de la Champions 1994/95"),
  trivia("JUVENTUS", "🏆", "Campeón de la Champions 1995/96"),
  trivia("HAALAND", "⚽", "Máximo goleador de la Champions 2022/23"),
  trivia("MESSI", "⚽", "Máximo goleador de la Champions 2018/19"),
  trivia("LITMANEN", "⚽", "Máximo goleador de la Champions 1995/96"),
  trivia("WEAH", "⚽", "Máximo goleador de la Champions 1994/95"),

  // Mundiales y Eurocopas.
  trivia("ARGENTINA", "🌍", "Campeón del Mundial 2022"),
  trivia("MBAPPE", "🌍", "Máximo goleador del Mundial 2026"),
  trivia("ESPANA", "🏆", "Campeón de la Euro 2024"),
  trivia("ITALIA", "🏆", "Campeón de la Euro 2020"),
  trivia("PORTUGAL", "🏆", "Campeón de la Euro 2016"),
  trivia("GRECIA", "🏆", "Campeón de la Euro 2004"),
  trivia("RODRI", "⭐", "Mejor jugador de la Euro 2024"),
  trivia("YAMAL", "⭐", "Mejor joven de la Euro 2024"),
  trivia("GRIEZMANN", "⚽", "Máximo goleador de la Euro 2016"),

  // Balón de Oro - solo el año del ganador.
  trivia("RONALDINHO", "🌟", "Ganador del Balón de Oro 2005"),
  trivia("CANNAVARO", "🌟", "Ganador del Balón de Oro 2006"),
  trivia("KAKA", "🌟", "Ganador del Balón de Oro 2007"),
  trivia("MODRIC", "🌟", "Ganador del Balón de Oro 2018"),
  trivia("MESSI", "🌟", "Ganador del Balón de Oro 2019"),
  trivia("MESSI", "🌟", "Ganador del Balón de Oro 2021"),
  trivia("BENZEMA", "🌟", "Ganador del Balón de Oro 2022"),
  trivia("MESSI", "🌟", "Ganador del Balón de Oro 2023"),
  trivia("RODRI", "🌟", "Ganador del Balón de Oro 2024"),
  trivia("DEMBELE", "🌟", "Ganador del Balón de Oro 2025"),
  trivia("KANE", "🌟", "Ganador del Balón de Oro 2026"),

  // Más campeones de Champions y Copa de Europa.
  trivia("PSG", "🏆", "Campeón de la Champions 2024/25"),
  trivia("REALMADRID", "🏆", "Campeón de la Champions 2023/24"),
  trivia("MANCITY", "🏆", "Campeón de la Champions 2022/23"),
  trivia("CHELSEA", "🏆", "Campeón de la Champions 2020/21"),
  trivia("BAYERN", "🏆", "Campeón de la Champions 2019/20"),
  trivia("PORTO", "🏆", "Campeón de la Champions 2003/04"),
  trivia("DORTMUND", "🏆", "Campeón de la Champions 1996/97"),
  trivia("MILAN", "🏆", "Campeón de la Champions 1993/94"),
  trivia("MARSEILLE", "🏆", "Campeón de la Champions 1992/93"),
  trivia("CRVENAZVEZDA", "🏆", "Campeón de la Copa de Europa 1990/91"),
  trivia("PSV", "🏆", "Campeón de la Copa de Europa 1987/88"),
  trivia("STEAUA", "🏆", "Campeón de la Copa de Europa 1985/86"),
  trivia("HAMBURG", "🏆", "Campeón de la Copa de Europa 1982/83"),
  trivia("ASTONVILLA", "🏆", "Campeón de la Copa de Europa 1981/82"),
  trivia("NOTTINGHAM", "🏆", "Campeón de la Copa de Europa 1979/80"),
];
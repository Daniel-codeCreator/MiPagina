// Datos de prueba. Cada club representa una etapa de la carrera del jugador.
const JUGADORES_GRIDFUT = [
  {
    nombre: "Julián Álvarez",
    clubes: ["Manchester City", "Atlético de Madrid", "River Plate"],
    paises: ["Argentina"],
  },
  {
    nombre: "Savinho",
    clubes: ["Manchester City", "Girona"],
    paises: ["Brasil"],
  },
  {
    nombre: "Rayan Cherki",
    clubes: ["Manchester City", "Lyon"],
    paises: ["Francia"],
  },
  {
    nombre: "Leandro Paredes",
    clubes: ["PSG", "Roma", "Boca Juniors"],
    paises: ["Argentina"],
  },
  { nombre: "Marquinhos", clubes: ["PSG", "Roma"], paises: ["Brasil"] },
  {
    nombre: "Ousmane Dembélé",
    clubes: ["PSG", "Barcelona", "Borussia Dortmund"],
    paises: ["Francia"],
  },
  {
    nombre: "Alexis Mac Allister",
    clubes: ["Liverpool", "Brighton", "Boca Juniors"],
    paises: ["Argentina"],
  },
  {
    nombre: "Alisson",
    clubes: ["Liverpool", "Roma", "Internacional"],
    paises: ["Brasil"],
  },
  {
    nombre: "Ibrahima Konaté",
    clubes: ["Liverpool", "RB Leipzig"],
    paises: ["Francia"],
  },
  {
    nombre: "Dani Carvajal",
    clubes: ["Real Madrid", "Bayer Leverkusen"],
    paises: ["España"],
  },
  {
    nombre: "Jude Bellingham",
    clubes: ["Real Madrid", "Borussia Dortmund"],
    paises: ["Inglaterra"],
  },
  {
    nombre: "Antonio Rüdiger",
    clubes: ["Real Madrid", "Chelsea", "Roma"],
    paises: ["Alemania"],
  },
  { nombre: "Pedri", clubes: ["Barcelona", "Las Palmas"], paises: ["España"] },
  {
    nombre: "Marcus Rashford",
    clubes: ["Barcelona", "Manchester United", "Aston Villa"],
    paises: ["Inglaterra"],
  },
  {
    nombre: "Marc-André ter Stegen",
    clubes: ["Barcelona", "Borussia Mönchengladbach"],
    paises: ["Alemania"],
  },
  {
    nombre: "Bryan Zaragoza",
    clubes: ["Bayern München", "Granada", "Osasuna"],
    paises: ["España"],
  },
  {
    nombre: "Harry Kane",
    clubes: ["Bayern München", "Tottenham"],
    paises: ["Inglaterra"],
  },
  {
    nombre: "Joshua Kimmich",
    clubes: ["Bayern München", "RB Leipzig"],
    paises: ["Alemania"],
  },
  {
    nombre: "Ángel Di María",
    clubes: ["Juventus", "PSG", "Real Madrid", "Benfica"],
    paises: ["Argentina"],
  },
  {
    nombre: "Neymar",
    clubes: ["PSG", "Barcelona", "Santos"],
    paises: ["Brasil"],
  },
  {
    nombre: "Lionel Messi",
    clubes: ["Barcelona", "PSG", "Inter Miami"],
    paises: ["Argentina"],
  },
  {
    nombre: "Lautaro Martínez",
    clubes: ["Inter", "Racing Club"],
    paises: ["Argentina"],
  },
  { nombre: "Carlos Augusto", clubes: ["Inter", "Monza"], paises: ["Brasil"] },
  {
    nombre: "Marcus Thuram",
    clubes: ["Inter", "Borussia Mönchengladbach"],
    paises: ["Francia"],
  },
  {
    nombre: "Nicolás González",
    clubes: ["Juventus", "Fiorentina"],
    paises: ["Argentina"],
  },
  { nombre: "Bremer", clubes: ["Juventus", "Torino"], paises: ["Brasil"] },
  {
    nombre: "Adrien Rabiot",
    clubes: ["Juventus", "PSG", "Marseille"],
    paises: ["Francia"],
  },
  {
    nombre: "Enzo Fernández",
    clubes: ["Chelsea", "Benfica", "River Plate"],
    paises: ["Argentina"],
  },
  { nombre: "Estêvão", clubes: ["Chelsea", "Palmeiras"], paises: ["Brasil"] },
  {
    nombre: "Christopher Nkunku",
    clubes: ["Chelsea", "PSG", "RB Leipzig"],
    paises: ["Francia"],
  },
  { nombre: "Koke", clubes: ["Atlético de Madrid"], paises: ["España"] },
  {
    nombre: "Conor Gallagher",
    clubes: ["Atlético de Madrid", "Chelsea"],
    paises: ["Inglaterra"],
  },
  {
    nombre: "Bernd Schuster",
    clubes: ["Atlético de Madrid", "Barcelona", "Real Madrid"],
    paises: ["Alemania"],
  },
  {
    nombre: "Mikel Merino",
    clubes: ["Arsenal", "Real Sociedad", "Newcastle"],
    paises: ["España"],
  },
  {
    nombre: "Declan Rice",
    clubes: ["Arsenal", "West Ham"],
    paises: ["Inglaterra"],
  },
  {
    nombre: "Kai Havertz",
    clubes: ["Arsenal", "Chelsea", "Bayer Leverkusen"],
    paises: ["Alemania"],
  },
  {
    nombre: "Javi Martínez",
    clubes: ["Borussia Dortmund", "Bayern München", "Athletic Club"],
    paises: ["España"],
  },
  {
    nombre: "Jamie Gittens",
    clubes: ["Borussia Dortmund", "Chelsea"],
    paises: ["Inglaterra"],
  },
  {
    nombre: "Julian Brandt",
    clubes: ["Borussia Dortmund", "Bayer Leverkusen"],
    paises: ["Alemania"],
  },
  {
    nombre: "Sandro Tonali",
    clubes: ["Milan", "Newcastle"],
    paises: ["Italia"],
  },
  { nombre: "Rafael Leão", clubes: ["Milan", "Lille"], paises: ["Portugal"] },
  {
    nombre: "Tijjani Reijnders",
    clubes: ["Milan", "AZ Alkmaar"],
    paises: ["Países Bajos"],
  },
  {
    nombre: "Lorenzo Pellegrini",
    clubes: ["Roma", "Sassuolo"],
    paises: ["Italia"],
  },
  {
    nombre: "Rui Patrício",
    clubes: ["Roma", "Wolverhampton", "Sporting CP"],
    paises: ["Portugal"],
  },
  {
    nombre: "Justin Kluivert",
    clubes: ["Roma", "Bournemouth", "Ajax"],
    paises: ["Países Bajos"],
  },
  {
    nombre: "Giovanni Di Lorenzo",
    clubes: ["Napoli", "Empoli"],
    paises: ["Italia"],
  },
  { nombre: "Mario Rui", clubes: ["Napoli", "Roma"], paises: ["Portugal"] },
  {
    nombre: "David Neres",
    clubes: ["Napoli", "Ajax", "Benfica"],
    paises: ["Países Bajos"],
  },
  {
    nombre: "Alejandro Garnacho",
    clubes: ["Manchester United", "Atlético de Madrid"],
    paises: ["Argentina"],
  },
  {
    nombre: "Casemiro",
    clubes: ["Manchester United", "Real Madrid", "São Paulo"],
    paises: ["Brasil"],
  },
  {
    nombre: "Raphaël Varane",
    clubes: ["Manchester United", "Real Madrid", "Lens"],
    paises: ["Francia"],
  },
  {
    nombre: "Cristian Romero",
    clubes: ["Tottenham", "Atalanta", "Genoa"],
    paises: ["Argentina"],
  },
  {
    nombre: "Richarlison",
    clubes: ["Tottenham", "Everton", "Watford"],
    paises: ["Brasil"],
  },
  {
    nombre: "Hugo Lloris",
    clubes: ["Tottenham", "Lyon", "Nice"],
    paises: ["Francia"],
  },
  {
    nombre: "Emiliano Martínez",
    clubes: ["Aston Villa", "Arsenal"],
    paises: ["Argentina"],
  },
  {
    nombre: "Douglas Luiz",
    clubes: ["Aston Villa", "Manchester City", "Juventus"],
    paises: ["Brasil"],
  },
  {
    nombre: "Lucas Digne",
    clubes: ["Aston Villa", "Barcelona", "Everton"],
    paises: ["Francia"],
  },
  {
    nombre: "Sergio Agüero",
    clubes: ["Manchester City", "Atlético de Madrid", "Barcelona"],
    paises: ["Argentina"],
  },
  {
    nombre: "Fernandinho",
    clubes: ["Manchester City", "Shakhtar Donetsk"],
    paises: ["Brasil"],
  },
  {
    nombre: "Bacary Sagna",
    clubes: ["Manchester City", "Arsenal"],
    paises: ["Francia"],
  },
  {
    nombre: "Marcelo",
    clubes: ["Real Madrid", "Fluminense"],
    paises: ["Brasil"],
  },
  {
    nombre: "Karim Benzema",
    clubes: ["Real Madrid", "Lyon"],
    paises: ["Francia"],
  },
  {
    nombre: "Martín Demichelis",
    clubes: ["Bayern München", "Manchester City"],
    paises: ["Argentina"],
  },
  {
    nombre: "Lúcio",
    clubes: ["Bayern München", "Inter", "Bayer Leverkusen"],
    paises: ["Brasil"],
  },
  {
    nombre: "Benjamin Pavard",
    clubes: ["Bayern München", "Inter", "Stuttgart"],
    paises: ["Francia"],
  },
  {
    nombre: "Javier Mascherano",
    clubes: ["Liverpool", "Barcelona", "West Ham"],
    paises: ["Argentina"],
  },
  {
    nombre: "Fabinho",
    clubes: ["Liverpool", "Real Madrid", "Monaco"],
    paises: ["Brasil"],
  },
  {
    nombre: "Djibril Cissé",
    clubes: ["Liverpool", "Auxerre", "Lazio"],
    paises: ["Francia"],
  },
  {
    nombre: "Rúben Dias",
    clubes: ["Manchester City", "Benfica"],
    paises: ["Portugal"],
  },
  {
    nombre: "Bernardo Silva",
    clubes: ["Manchester City", "Monaco", "Benfica"],
    paises: ["Portugal"],
  },
  {
    nombre: "Rodri",
    clubes: ["Manchester City", "Atlético de Madrid", "Villarreal"],
    paises: ["España"],
  },
  { nombre: "Phil Foden", clubes: ["Manchester City"], paises: ["Inglaterra"] },
  // Jugadores actuales adicionales, agrupados por sus clubes principales.
  {
    nombre: "Hakan Çalhanoğlu",
    clubes: ["Inter", "Milan", "Bayer Leverkusen"],
    paises: ["Turquía"],
  },
  {
    nombre: "Alessandro Bastoni",
    clubes: ["Inter", "Parma"],
    paises: ["Italia"],
  },
  {
    nombre: "Dušan Vlahović",
    clubes: ["Juventus", "Fiorentina"],
    paises: ["Serbia"],
  },
  {
    nombre: "Kenan Yıldız",
    clubes: ["Juventus", "Bayern München"],
    paises: ["Turquía"],
  },
  {
    nombre: "Cole Palmer",
    clubes: ["Chelsea", "Manchester City"],
    paises: ["Inglaterra"],
  },
  {
    nombre: "Moisés Caicedo",
    clubes: ["Chelsea", "Brighton"],
    paises: ["Ecuador"],
  },
  {
    nombre: "Antoine Griezmann",
    clubes: ["Atlético de Madrid", "Barcelona", "Real Sociedad"],
    paises: ["Francia"],
  },
  {
    nombre: "Alexander Sørloth",
    clubes: ["Atlético de Madrid", "Real Sociedad", "Villarreal"],
    paises: ["Noruega"],
  },
  { nombre: "Bukayo Saka", clubes: ["Arsenal"], paises: ["Inglaterra"] },
  {
    nombre: "Gabriel Martinelli",
    clubes: ["Arsenal", "Ituano"],
    paises: ["Brasil"],
  },
  {
    nombre: "Serhou Guirassy",
    clubes: ["Borussia Dortmund", "Stuttgart", "Rennes"],
    paises: ["Guinea"],
  },
  {
    nombre: "Karim Adeyemi",
    clubes: ["Borussia Dortmund", "Salzburg"],
    paises: ["Alemania"],
  },
  {
    nombre: "Mike Maignan",
    clubes: ["Milan", "Lille", "PSG"],
    paises: ["Francia"],
  },
  {
    nombre: "Christian Pulisic",
    clubes: ["Milan", "Chelsea", "Borussia Dortmund"],
    paises: ["Estados Unidos"],
  },
  {
    nombre: "Paulo Dybala",
    clubes: ["Roma", "Juventus", "Palermo"],
    paises: ["Argentina"],
  },
  {
    nombre: "Evan Ndicka",
    clubes: ["Roma", "Eintracht Frankfurt", "Auxerre"],
    paises: ["Costa de Marfil"],
  },
  {
    nombre: "Romelu Lukaku",
    clubes: ["Napoli", "Inter", "Chelsea", "Everton"],
    paises: ["Bélgica"],
  },
  {
    nombre: "Scott McTominay",
    clubes: ["Napoli", "Manchester United"],
    paises: ["Escocia"],
  },
  {
    nombre: "Federico Valverde",
    clubes: ["Real Madrid", "Deportivo La Coruña"],
    paises: ["Uruguay"],
  },
  {
    nombre: "Raphinha",
    clubes: ["Barcelona", "Leeds United", "Rennes"],
    paises: ["Brasil"],
  },
];

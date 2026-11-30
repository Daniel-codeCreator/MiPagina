(function () {
  "use strict";

  /* ================= CATEGORY CONFIG ================= */
  const CATEGORIES = {
    sports: { emoji: "⚽", label: "Deportes", color: "var(--c-sports)" },
    culture: {
      emoji: "🌎",
      label: "Cultura General",
      color: "var(--c-culture)",
    },
    entertainment: {
      emoji: "🎬",
      label: "Entretenimiento",
      color: "var(--c-entertainment)",
    },
    tech: { emoji: "🧠", label: "Tecnología", color: "var(--c-tech)" },
    logic: {
      emoji: "🧩",
      label: "Lógica y Acertijos",
      color: "var(--c-logic)",
    },
  };
  const CAT_KEYS = Object.keys(CATEGORIES);

  const TIERS = [
    { key: "facil", label: "Fácil", points: 10 },
    { key: "medio", label: "Medio", points: 20 },
    { key: "dificil", label: "Difícil", points: 30 },
    { key: "experto", label: "Experto", points: 40 },
  ];
  function tierForIndex(i) {
    return Math.min(Math.floor(i / 3), 3);
  }
  function poolDiffForTier(tierIdx) {
    return tierIdx === 3 ? "dificil" : TIERS[tierIdx].key;
  }

  const PLAYER_COLORS = [
    "#00d4ff",
    "#ff2ea6",
    "#3dff8a",
    "#ffcb2e",
    "#b24bff",
    "#ff7a3d",
  ];

  /* ================= QUESTION BANK ================= */
  // q: pregunta, o: 4 opciones, a: índice de la correcta
  const QUESTIONS = {
    sports: {
      facil: [
        {
          q: "¿Cuántos jugadores tiene un equipo de fútbol en el campo, incluyendo al portero?",
          o: ["9", "10", "11", "12"],
          a: 2,
        },
        {
          q: "¿En qué deporte se anota un 'home run'?",
          o: ["Béisbol", "Baloncesto", "Tenis", "Rugby"],
          a: 0,
        },
        {
          q: "¿Cada cuántos años se celebran los Juegos Olímpicos de verano?",
          o: ["2", "3", "4", "5"],
          a: 2,
        },
        {
          q: "¿Qué país ha ganado más Copas del Mundo de fútbol?",
          o: ["Alemania", "Argentina", "Brasil", "Italia"],
          a: 2,
        },
        {
          q: "¿Cuántos puntos vale una canasta normal en baloncesto?",
          o: ["1", "2", "3", "4"],
          a: 1,
        },
        {
          q: "¿En qué deporte se usa el término 'knockout'?",
          o: ["Boxeo", "Golf", "Natación", "Ciclismo"],
          a: 0,
        },
        {
          q: "¿Cuántos sets gana un hombre para vencer en un Grand Slam de tenis?",
          o: ["2", "3", "4", "5"],
          a: 1,
        },
        {
          q: "¿Qué deporte se juega en el torneo de Wimbledon?",
          o: ["Golf", "Tenis", "Críquet", "Rugby"],
          a: 1,
        },
      ],
      medio: [
        {
          q: "¿Qué selección ganó el Mundial de fútbol de Qatar 2022?",
          o: ["Francia", "Brasil", "Argentina", "Croacia"],
          a: 2,
        },
        {
          q: "¿Cuántos anillos tiene el símbolo olímpico?",
          o: ["4", "5", "6", "7"],
          a: 1,
        },
        {
          q: "¿En qué ciudad se jugó la final del Mundial de México 1986?",
          o: ["Buenos Aires", "Ciudad de México", "Río de Janeiro", "Madrid"],
          a: 1,
        },
        {
          q: "¿Cuál es la distancia oficial de un maratón?",
          o: ["40 km", "42.195 km", "45 km", "50 km"],
          a: 1,
        },
        {
          q: "¿En qué país se inventó oficialmente el baloncesto?",
          o: ["Canadá", "Estados Unidos", "Inglaterra", "Francia"],
          a: 1,
        },
        {
          q: "¿Qué ciclista ganó 7 Tours de Francia consecutivos (título luego retirado)?",
          o: [
            "Lance Armstrong",
            "Miguel Induráin",
            "Eddy Merckx",
            "Chris Froome",
          ],
          a: 0,
        },
        {
          q: "¿Qué país organiza la Fórmula 1 llamada 'Gran Premio de Mónaco'?",
          o: ["Francia", "Italia", "Mónaco", "España"],
          a: 2,
        },
        {
          q: "¿Cuántos jugadores forman un equipo de voleibol en cancha?",
          o: ["5", "6", "7", "8"],
          a: 1,
        },
      ],
      dificil: [
        {
          q: "¿Quién es el máximo goleador histórico de la Champions League?",
          o: ["Messi", "Cristiano Ronaldo", "Lewandowski", "Raúl"],
          a: 1,
        },
        {
          q: "¿En qué año se celebró el primer Mundial de fútbol?",
          o: ["1928", "1930", "1934", "1938"],
          a: 1,
        },
        {
          q: "¿Quién tiene más títulos de Grand Slam individuales masculinos?",
          o: ["Federer", "Nadal", "Djokovic", "Sampras"],
          a: 2,
        },
        {
          q: "¿Qué país ganó dos Copas del Mundo consecutivas en 1934 y 1938?",
          o: ["Brasil", "Italia", "Uruguay", "Alemania"],
          a: 1,
        },
        {
          q: "¿En qué deporte compitió Jesse Owens en los Juegos Olímpicos de 1936?",
          o: ["Natación", "Atletismo", "Boxeo", "Ciclismo"],
          a: 1,
        },
        {
          q: "¿Qué país organizó los primeros Juegos Olímpicos modernos en 1896?",
          o: ["Francia", "Grecia", "Reino Unido", "Italia"],
          a: 1,
        },
        {
          q: "¿Cuántos torneos de Grand Slam existen en el calendario anual de tenis?",
          o: ["3", "4", "5", "6"],
          a: 1,
        },
        {
          q: "¿Qué boxeador es conocido por la frase 'Flota como mariposa, pica como abeja'?",
          o: [
            "Mike Tyson",
            "Muhammad Ali",
            "George Foreman",
            "Sugar Ray Robinson",
          ],
          a: 1,
        },
      ],
    },
    culture: {
      facil: [
        {
          q: "¿Cuál es el planeta más cercano al Sol?",
          o: ["Venus", "Mercurio", "Marte", "Tierra"],
          a: 1,
        },
        {
          q: "¿Cuál es el océano más grande del mundo?",
          o: ["Atlántico", "Índico", "Pacífico", "Ártico"],
          a: 2,
        },
        {
          q: "¿En qué continente está Egipto?",
          o: ["Asia", "África", "Europa", "Oceanía"],
          a: 1,
        },
        {
          q: "¿Cuál es la capital de Francia?",
          o: ["Londres", "Madrid", "París", "Roma"],
          a: 2,
        },
        {
          q: "¿Cuántos días tiene un año bisiesto?",
          o: ["364", "365", "366", "367"],
          a: 2,
        },
        {
          q: "¿Cuál es la lengua materna más hablada del mundo?",
          o: ["Inglés", "Español", "Chino mandarín", "Hindi"],
          a: 2,
        },
        {
          q: "¿Cuál es el desierto cálido más grande del mundo?",
          o: ["Gobi", "Sahara", "Kalahari", "Atacama"],
          a: 1,
        },
        {
          q: "¿Cuál es el metal más abundante en la corteza terrestre?",
          o: ["Hierro", "Aluminio", "Cobre", "Oro"],
          a: 1,
        },
      ],
      medio: [
        {
          q: "¿En qué año cayó el Muro de Berlín?",
          o: ["1987", "1989", "1991", "1993"],
          a: 1,
        },
        {
          q: "¿Cuál es la moneda oficial de Japón?",
          o: ["Yuan", "Won", "Yen", "Ringgit"],
          a: 2,
        },
        {
          q: "¿Quién pintó la Mona Lisa?",
          o: ["Miguel Ángel", "Rafael", "Leonardo da Vinci", "Donatello"],
          a: 2,
        },
        {
          q: "¿Cuál es el país más poblado del mundo actualmente?",
          o: ["China", "India", "Estados Unidos", "Indonesia"],
          a: 1,
        },
        {
          q: "¿Qué gas es el más abundante en la atmósfera terrestre?",
          o: ["Oxígeno", "Nitrógeno", "Dióxido de carbono", "Hidrógeno"],
          a: 1,
        },
        {
          q: "¿En qué país se encuentra Machu Picchu?",
          o: ["Bolivia", "Ecuador", "Perú", "Chile"],
          a: 2,
        },
        {
          q: "¿Cuál es el órgano más grande del cuerpo humano?",
          o: ["Hígado", "Piel", "Pulmones", "Corazón"],
          a: 1,
        },
        {
          q: "¿Qué escritor colombiano escribió 'Cien años de soledad'?",
          o: [
            "Mario Vargas Llosa",
            "Gabriel García Márquez",
            "Pablo Neruda",
            "Jorge Luis Borges",
          ],
          a: 1,
        },
      ],
      dificil: [
        {
          q: "¿Cuál es la capital de Kazajistán?",
          o: ["Almaty", "Astaná", "Bishkek", "Taskent"],
          a: 1,
        },
        {
          q: "¿En qué año se firmó el Tratado de Versalles?",
          o: ["1917", "1918", "1919", "1920"],
          a: 2,
        },
        {
          q: "¿Qué elemento químico tiene el símbolo 'Fe'?",
          o: ["Flúor", "Hierro", "Francio", "Fermio"],
          a: 1,
        },
        {
          q: "¿Qué filósofo escribió 'Así habló Zaratustra'?",
          o: ["Kant", "Nietzsche", "Hegel", "Schopenhauer"],
          a: 1,
        },
        {
          q: "¿Qué país tiene más husos horarios en el mundo (por sus territorios)?",
          o: ["Rusia", "Estados Unidos", "Francia", "China"],
          a: 2,
        },
        {
          q: "¿Qué imperio construyó Machu Picchu?",
          o: ["Maya", "Azteca", "Inca", "Olmeca"],
          a: 2,
        },
        {
          q: "¿En qué año llegó el ser humano a la Luna por primera vez?",
          o: ["1965", "1967", "1969", "1971"],
          a: 2,
        },
        {
          q: "¿Cuál es la cordillera más larga del mundo?",
          o: ["Himalaya", "Rocosas", "Andes", "Alpes"],
          a: 2,
        },
      ],
    },
    entertainment: {
      facil: [
        {
          q: "¿Quién interpreta a Jack Sparrow en 'Piratas del Caribe'?",
          o: ["Johnny Depp", "Brad Pitt", "Orlando Bloom", "Tom Cruise"],
          a: 0,
        },
        {
          q: "¿Qué estudio de animación creó 'Toy Story'?",
          o: ["DreamWorks", "Pixar", "Disney Animation", "Illumination"],
          a: 1,
        },
        {
          q: "¿Cómo se llama el protagonista de 'Harry Potter'?",
          o: [
            "Ron Weasley",
            "Harry Potter",
            "Neville Longbottom",
            "Draco Malfoy",
          ],
          a: 1,
        },
        {
          q: "¿Qué superhéroe es conocido como 'El Hombre de Acero'?",
          o: ["Batman", "Superman", "Flash", "Thor"],
          a: 1,
        },
        {
          q: "¿En qué serie aparece el personaje 'Walter White'?",
          o: ["Breaking Bad", "The Wire", "Dexter", "Ozark"],
          a: 0,
        },
        {
          q: "¿Qué banda cantó 'Bohemian Rhapsody'?",
          o: ["The Beatles", "Queen", "Pink Floyd", "Led Zeppelin"],
          a: 1,
        },
        {
          q: "¿Cómo se llama el ratón más famoso de Disney?",
          o: ["Mickey Mouse", "Jerry", "Speedy Gonzales", "Mighty Mouse"],
          a: 0,
        },
        {
          q: "¿Qué película trata sobre un barco que choca con un iceberg?",
          o: ["Titanic", "El Náufrago", "Poseidón", "Life of Pi"],
          a: 0,
        },
      ],
      medio: [
        {
          q: "¿Quién dirigió la trilogía original de 'El Señor de los Anillos'?",
          o: [
            "Peter Jackson",
            "James Cameron",
            "Steven Spielberg",
            "George Lucas",
          ],
          a: 0,
        },
        {
          q: "¿Qué serie está ambientada en el continente ficticio de Westeros?",
          o: ["Vikings", "Game of Thrones", "The Witcher", "Rome"],
          a: 1,
        },
        {
          q: "¿Quién compuso la banda sonora original de 'Star Wars'?",
          o: ["Hans Zimmer", "John Williams", "Danny Elfman", "Alan Silvestri"],
          a: 1,
        },
        {
          q: "¿En qué año se estrenó la primera película de 'Matrix'?",
          o: ["1997", "1999", "2001", "2003"],
          a: 1,
        },
        {
          q: "¿Qué actor interpretó al Joker en 'The Dark Knight' (2008)?",
          o: [
            "Jack Nicholson",
            "Heath Ledger",
            "Joaquin Phoenix",
            "Jared Leto",
          ],
          a: 1,
        },
        {
          q: "¿Qué videojuego es considerado pionero del género battle royale?",
          o: ["Fortnite", "PUBG", "Minecraft", "Apex Legends"],
          a: 1,
        },
        {
          q: "¿Qué cantante es conocida como 'La Reina del Pop'?",
          o: ["Madonna", "Beyoncé", "Lady Gaga", "Rihanna"],
          a: 0,
        },
        {
          q: "¿En qué ciudad se entrega anualmente el premio Óscar?",
          o: ["Nueva York", "Los Ángeles", "Las Vegas", "Chicago"],
          a: 1,
        },
      ],
      dificil: [
        {
          q: "¿Quién escribió la novela en la que se basa 'Blade Runner'?",
          o: [
            "Isaac Asimov",
            "Philip K. Dick",
            "Arthur C. Clarke",
            "Ray Bradbury",
          ],
          a: 1,
        },
        {
          q: "¿Qué película ganó el Óscar a Mejor Película en la ceremonia de 2020?",
          o: ["1917", "Joker", "Parásitos", "Once Upon a Time in Hollywood"],
          a: 2,
        },
        {
          q: "¿Quién compuso la ópera 'La Flauta Mágica'?",
          o: ["Beethoven", "Mozart", "Bach", "Verdi"],
          a: 1,
        },
        {
          q: "¿Qué actor ha interpretado más veces a James Bond en el cine?",
          o: ["Sean Connery", "Roger Moore", "Daniel Craig", "Pierce Brosnan"],
          a: 1,
        },
        {
          q: "¿En qué año se fundó Netflix?",
          o: ["1995", "1997", "2000", "2003"],
          a: 1,
        },
        {
          q: "¿Qué director es célebre por el suspenso y la película 'Psicosis'?",
          o: [
            "Alfred Hitchcock",
            "Stanley Kubrick",
            "Orson Welles",
            "Billy Wilder",
          ],
          a: 0,
        },
        {
          q: "¿Qué película ganó el primer Óscar a Mejor Película Animada en 2001?",
          o: ["Shrek", "Toy Story", "Buscando a Nemo", "Up"],
          a: 0,
        },
        {
          q: "¿Quién interpretó a Vito Corleone en 'El Padrino'?",
          o: ["Al Pacino", "Marlon Brando", "Robert De Niro", "James Caan"],
          a: 1,
        },
      ],
    },
    tech: {
      facil: [
        {
          q: "¿Qué significan las siglas 'www'?",
          o: [
            "World Wide Web",
            "Web Wide World",
            "World Web Wide",
            "Wide World Web",
          ],
          a: 0,
        },
        {
          q: "¿Qué empresa creó el iPhone?",
          o: ["Samsung", "Apple", "Google", "Microsoft"],
          a: 1,
        },
        {
          q: "¿Qué significa 'PC'?",
          o: [
            "Programa de Computación",
            "Computadora Personal",
            "Procesador Central",
            "Puerto de Conexión",
          ],
          a: 1,
        },
        {
          q: "¿Cuál es el sistema operativo móvil de Google?",
          o: ["iOS", "Android", "Windows Phone", "Symbian"],
          a: 1,
        },
        {
          q: "¿Qué red social usaba originalmente un pajarito azul como logo?",
          o: ["Facebook", "Instagram", "Twitter", "LinkedIn"],
          a: 2,
        },
        {
          q: "¿Qué dispositivo usas para 'hacer clic' en una computadora?",
          o: ["Teclado", "Mouse", "Monitor", "Impresora"],
          a: 1,
        },
        {
          q: "¿Qué significa la sigla 'USB'?",
          o: [
            "Universal Serial Bus",
            "United System Board",
            "Unit Storage Base",
            "Universal System Backup",
          ],
          a: 0,
        },
        {
          q: "¿Qué navegador web desarrolla Google?",
          o: ["Firefox", "Chrome", "Safari", "Edge"],
          a: 1,
        },
      ],
      medio: [
        {
          q: "¿Qué significan las siglas 'IA'?",
          o: [
            "Internet Avanzado",
            "Inteligencia Artificial",
            "Interfaz Automática",
            "Información Analítica",
          ],
          a: 1,
        },
        {
          q: "¿Qué lenguaje de programación usa una serpiente como símbolo?",
          o: ["Java", "Python", "Ruby", "C++"],
          a: 1,
        },
        {
          q: "¿Qué empresa fabrica los procesadores 'Ryzen'?",
          o: ["Intel", "AMD", "Nvidia", "Qualcomm"],
          a: 1,
        },
        {
          q: "¿Qué significa 'RAM'?",
          o: [
            "Random Access Memory",
            "Read Access Memory",
            "Rapid Access Module",
            "Random Application Memory",
          ],
          a: 0,
        },
        {
          q: "¿Quién cofundó Microsoft?",
          o: ["Steve Jobs", "Bill Gates", "Mark Zuckerberg", "Elon Musk"],
          a: 1,
        },
        {
          q: "¿Qué red social fundó Mark Zuckerberg en 2004?",
          o: ["Facebook", "Instagram", "Twitter", "Snapchat"],
          a: 0,
        },
        {
          q: "¿Qué compañía creó el asistente de voz 'Siri'?",
          o: ["Google", "Apple", "Amazon", "Microsoft"],
          a: 1,
        },
        {
          q: "¿Qué significa 'URL'?",
          o: [
            "Universal Resource Link",
            "Uniform Resource Locator",
            "United Reference List",
            "Unified Route Link",
          ],
          a: 1,
        },
      ],
      dificil: [
        {
          q: "¿A quién se le atribuye la creación del núcleo Linux?",
          o: [
            "Linus Torvalds",
            "Richard Stallman",
            "Dennis Ritchie",
            "Ken Thompson",
          ],
          a: 0,
        },
        {
          q: "¿Qué significan las siglas 'HTTP'?",
          o: [
            "Hyper Text Transfer Protocol",
            "High Transfer Text Protocol",
            "Hyperlink Text Transport Protocol",
            "Home Tool Transfer Protocol",
          ],
          a: 0,
        },
        {
          q: "¿En qué año se fundó Google?",
          o: ["1995", "1996", "1998", "2000"],
          a: 2,
        },
        {
          q: "¿Qué lenguaje se usa principalmente para el desarrollo web del lado del cliente?",
          o: ["Python", "JavaScript", "C#", "Swift"],
          a: 1,
        },
        {
          q: "¿Qué empresa desarrolló el modelo de lenguaje GPT?",
          o: ["Google", "OpenAI", "Meta", "Anthropic"],
          a: 1,
        },
        {
          q: "¿Qué significan las siglas 'SQL'?",
          o: [
            "Structured Query Language",
            "Simple Query List",
            "System Query Language",
            "Structured Question Language",
          ],
          a: 0,
        },
        {
          q: "¿Qué protocolo asegura las conexiones web (el candado del navegador)?",
          o: ["FTP", "HTTPS", "SMTP", "POP3"],
          a: 1,
        },
        {
          q: "¿Qué navegador gráfico popularizó la web en los años 90?",
          o: ["Internet Explorer", "Netscape Navigator", "Mosaic", "Opera"],
          a: 1,
        },
      ],
    },
    logic: {
      facil: [
        {
          q: "Si tienes 3 manzanas y te comes 1, ¿cuántas te quedan?",
          o: ["1", "2", "3", "4"],
          a: 1,
        },
        {
          q: "¿Qué número sigue en la secuencia 2, 4, 6, 8, ___?",
          o: ["9", "10", "11", "12"],
          a: 1,
        },
        {
          q: "¿Cuántos lados tiene un triángulo?",
          o: ["2", "3", "4", "5"],
          a: 1,
        },
        {
          q: "Si hoy es lunes, ¿qué día será pasado mañana?",
          o: ["Martes", "Miércoles", "Jueves", "Viernes"],
          a: 1,
        },
        {
          q: "¿Qué pesa más: un kilo de plumas o un kilo de piedras?",
          o: ["Las plumas", "Las piedras", "Pesan igual", "Depende del lugar"],
          a: 2,
        },
        {
          q: "¿Cuántos meses del año tienen 28 días?",
          o: ["Solo febrero", "6 meses", "Los 12 meses", "Ninguno"],
          a: 2,
        },
        {
          q: "Completa la serie: A, C, E, G, ___",
          o: ["H", "I", "J", "F"],
          a: 1,
        },
        {
          q: "¿Qué número falta en la serie 1, 1, 2, 3, 5, __?",
          o: ["6", "7", "8", "9"],
          a: 2,
        },
      ],
      medio: [
        {
          q: "Un huevo hierve en 3 minutos. ¿Cuánto tardan 3 huevos hirviendo a la vez?",
          o: ["3 minutos", "6 minutos", "9 minutos", "12 minutos"],
          a: 0,
        },
        {
          q: "Un tren viaja a 60 km/h. ¿Cuánto tarda en recorrer 180 km?",
          o: ["2 horas", "3 horas", "4 horas", "5 horas"],
          a: 1,
        },
        {
          q: "¿Qué número continúa la secuencia 3, 6, 12, 24, ___?",
          o: ["36", "42", "48", "54"],
          a: 2,
        },
        {
          q: "Tienes 2 monedas que suman 30 centavos y una no es de 5. ¿Cuáles son?",
          o: ["15 y 15", "25 y 5", "20 y 10", "10 y 20"],
          a: 1,
        },
        {
          q: "Si 5 máquinas hacen 5 piezas en 5 minutos, ¿cuánto tardan 100 máquinas en hacer 100 piezas?",
          o: ["5 minutos", "20 minutos", "100 minutos", "50 minutos"],
          a: 0,
        },
        {
          q: "Sigue el patrón: círculo, cuadrado, círculo, cuadrado, ___",
          o: ["Círculo", "Cuadrado", "Triángulo", "Rombo"],
          a: 0,
        },
        {
          q: "Un padre tiene 4 hijas y cada hija tiene un hermano. ¿Cuántos hijos tiene el padre en total?",
          o: ["4", "5", "8", "9"],
          a: 1,
        },
        {
          q: "¿Qué número sigue: 1, 4, 9, 16, __?",
          o: ["20", "22", "25", "30"],
          a: 2,
        },
      ],
      dificil: [
        {
          q: "3 interruptores afuera controlan 3 bombillas dentro de un cuarto y solo puedes entrar una vez. ¿Cuántos interruptores debes encender antes de entrar para identificar las 3?",
          o: ["1", "2", "3", "No es posible"],
          a: 1,
        },
        {
          q: "¿Qué pesa más: 2 kg de algodón o 1 kg de hierro?",
          o: ["2 kg de algodón", "1 kg de hierro", "Pesan igual", "Depende"],
          a: 0,
        },
        {
          q: "Un avión se estrella exactamente en la frontera entre dos países. ¿Dónde se entierra a los sobrevivientes?",
          o: [
            "En el país A",
            "En el país B",
            "En ambos países",
            "No se entierra a los sobrevivientes",
          ],
          a: 3,
        },
        {
          q: "Un granjero tiene 17 ovejas y todas menos 9 mueren. ¿Cuántas le quedan?",
          o: ["8", "9", "17", "0"],
          a: 1,
        },
        {
          q: "¿Qué número sigue en la serie de primos 2, 3, 5, 7, 11, __?",
          o: ["12", "13", "14", "15"],
          a: 1,
        },
        {
          q: "En una carrera adelantas al que va en segundo lugar. ¿En qué posición quedas tú?",
          o: ["Primero", "Segundo", "Tercero", "Depende"],
          a: 1,
        },
        {
          q: "Un triángulo se divide en 4 triángulos iguales usando los puntos medios de sus lados. ¿Cuántos triángulos hay en total en la figura?",
          o: ["4", "5", "6", "8"],
          a: 1,
        },
        {
          q: "Compras algo en $10, lo vendes en $20, lo recompras en $30 y lo vendes en $40. ¿Cuál es tu ganancia total?",
          o: ["$10", "$20", "$30", "$40"],
          a: 1,
        },
      ],
    },
  };

  let state = {
    players: [],
    currentPlayerIndex: 0,
    currentQuestionIndex: 0,
    usedQuestions: {},
    timerInterval: null,
    answered: false,
    currentQ: null,
  };

  const screens = {
    setup: document.getElementById("screen-setup"),
    transition: document.getElementById("screen-transition"),
    quiz: document.getElementById("screen-quiz"),
    result: document.getElementById("screen-result"),
    final: document.getElementById("screen-final"),
  };
  function showScreen(name) {
    Object.values(screens).forEach((s) => s.classList.remove("active"));
    screens[name].classList.add("active");
  }

  let playerCount = 1;
  const playersCountEl = document.getElementById("playersCount");
  const nameListEl = document.getElementById("nameList");
  const catPreviewEl = document.getElementById("catPreview");

  function renderCatPreview() {
    catPreviewEl.innerHTML = CAT_KEYS.map((k) => {
      const c = CATEGORIES[k];
      return `<div class="cat-chip"><span class="sw" style="background:${c.color}"></span>${c.emoji} ${c.label}</div>`;
    }).join("");
  }

  function renderNameInputs() {
    nameListEl.innerHTML = "";
    for (let i = 0; i < playerCount; i++) {
      const color = PLAYER_COLORS[i % PLAYER_COLORS.length];
      const row = document.createElement("div");
      row.className = "name-row";
      row.innerHTML = `<span class="name-dot" style="background:${color}; color:${color}"></span>
        <input type="text" maxlength="16" placeholder="Jugador ${i + 1}" data-idx="${i}">`;
      nameListEl.appendChild(row);
    }
  }

  document.getElementById("playersMinus").addEventListener("click", () => {
    if (playerCount > 1) {
      playerCount--;
      playersCountEl.textContent = playerCount;
      renderNameInputs();
    }
  });
  document.getElementById("playersPlus").addEventListener("click", () => {
    if (playerCount < 6) {
      playerCount++;
      playersCountEl.textContent = playerCount;
      renderNameInputs();
    }
  });

  document.getElementById("btnStart").addEventListener("click", () => {
    const inputs = nameListEl.querySelectorAll("input");
    const players = [];
    inputs.forEach((inp, i) => {
      const name = inp.value.trim() || `Jugador ${i + 1}`;
      players.push({
        name,
        color: PLAYER_COLORS[i % PLAYER_COLORS.length],
        score: 0,
        results: [],
      });
    });
    state.players = players;
    state.currentPlayerIndex = 0;
    state.usedQuestions = {};
    startPlayerRound();
  });

  renderCatPreview();
  renderNameInputs();

  /* ================= TRANSITION ================= */
  function startPlayerRound() {
    state.currentQuestionIndex = 0;
    const player = state.players[state.currentPlayerIndex];
    state.usedQuestions[state.currentPlayerIndex] =
      state.usedQuestions[state.currentPlayerIndex] || new Set();

    if (state.players.length > 1) {
      document.getElementById("turnName").textContent = player.name;
      document.getElementById("turnName").style.color = player.color;
      showScreen("transition");
    } else {
      beginQuiz();
    }
  }
  document.getElementById("btnReady").addEventListener("click", beginQuiz);

  function beginQuiz() {
    buildDots();
    showScreen("quiz");
    loadQuestion();
  }

  /* ================= QUIZ SCREEN ================= */
  const dotsEl = document.getElementById("dots");
  const quizPlayerEl = document.getElementById("quizPlayer");
  const quizScoreEl = document.getElementById("quizScore");
  const catBadgeEl = document.getElementById("catBadge");
  const catLabelEl = document.getElementById("catLabel");
  const diffBadgeEl = document.getElementById("diffBadge");
  const questionTextEl = document.getElementById("questionText");
  const timerFg = document.getElementById("timerFg");
  const timerNum = document.getElementById("timerNum");
  const answerBtns = Array.from(document.querySelectorAll(".answer-btn"));

  const R = 27;
  const CIRC = 2 * Math.PI * R;
  timerFg.style.strokeDasharray = CIRC;

  function buildDots() {
    dotsEl.innerHTML = "";
    for (let i = 0; i < 10; i++) {
      const d = document.createElement("div");
      d.className = "dot";
      d.dataset.i = i;
      dotsEl.appendChild(d);
    }
  }
  function updateDots() {
    const dots = dotsEl.querySelectorAll(".dot");
    dots.forEach((d, i) => {
      d.classList.toggle("current", i === state.currentQuestionIndex);
    });
  }

  function pickQuestion() {
    const tierIdx = tierForIndex(state.currentQuestionIndex);
    const poolDiff = poolDiffForTier(tierIdx);
    const used = state.usedQuestions[state.currentPlayerIndex];
    const shuffledCats = [...CAT_KEYS].sort(() => Math.random() - 0.5);

    for (const cat of shuffledCats) {
      const pool = QUESTIONS[cat][poolDiff];
      const availableIdx = pool
        .map((_, idx) => idx)
        .filter((idx) => !used.has(cat + "-" + poolDiff + "-" + idx));
      if (availableIdx.length) {
        const idx =
          availableIdx[Math.floor(Math.random() * availableIdx.length)];
        used.add(cat + "-" + poolDiff + "-" + idx);
        return { cat, tierIdx, poolDiff, data: pool[idx] };
      }
    }
    // fallback (no debería ocurrir con el banco actual)
    const cat = shuffledCats[0];
    const pool = QUESTIONS[cat][poolDiff];
    const idx = Math.floor(Math.random() * pool.length);
    return { cat, tierIdx, poolDiff, data: pool[idx] };
  }

  function typeWriter(el, text, speed) {
    return new Promise((resolve) => {
      el.textContent = "";
      let i = 0;
      const iv = setInterval(() => {
        el.textContent += text[i];
        i++;
        if (i >= text.length) {
          clearInterval(iv);
          resolve();
        }
      }, speed);
    });
  }

  async function loadQuestion() {
    state.answered = false;
    updateDots();

    const player = state.players[state.currentPlayerIndex];
    quizPlayerEl.textContent = player.name;
    quizPlayerEl.style.color = player.color;
    quizScoreEl.querySelector ? null : null;
    document.getElementById("quizScore").innerHTML =
      "Puntos: <b>" + player.score + "</b>";

    const picked = pickQuestion();
    state.currentQ = picked;
    const cat = CATEGORIES[picked.cat];
    const tier = TIERS[picked.tierIdx];

    catBadgeEl.style.borderColor = cat.color;
    catBadgeEl.style.color = cat.color;
    catBadgeEl.querySelector(".emoji").textContent = cat.emoji;
    catLabelEl.textContent = cat.label;
    diffBadgeEl.textContent = tier.label + " · +" + tier.points;

    // reset answers
    answerBtns.forEach((btn) => {
      btn.style.visibility = "hidden";
      btn.disabled = true;
      btn.classList.remove("correct", "wrong");
      btn.querySelector(".answer-text").textContent = "";
    });

    // reset timer visuals
    timerFg.style.transition = "none";
    timerFg.style.strokeDashoffset = 0;
    timerFg.style.stroke = cat.color;
    timerNum.textContent = "10"; //segundos dados

    // type question
    await typeWriter(questionTextEl, picked.data.q, 22);

    // reveal & type answers
    for (let i = 0; i < 4; i++) {
      answerBtns[i].style.visibility = "visible";
      await typeWriter(
        answerBtns[i].querySelector(".answer-text"),
        picked.data.o[i],
        14,
      );
    }
    answerBtns.forEach((btn) => (btn.disabled = false));

    startTimer(cat.color);
  }

  function startTimer(color) {
    let count = 10; //segundos dados
    timerNum.textContent = count;
    timerFg.style.transition = "none";
    timerFg.style.strokeDashoffset = 0;
    // forzar reflow para reiniciar la transición
    void timerFg.getBoundingClientRect();
    timerFg.style.transition = "stroke-dashoffset 10s linear";
    timerFg.style.strokeDashoffset = CIRC;

    state.timerInterval = setInterval(() => {
      count--;
      timerNum.textContent = Math.max(count, 0);
      if (count <= 0) {
        clearInterval(state.timerInterval);
        handleTimeout();
      }
    }, 1000);
  }
  function stopTimer() {
    clearInterval(state.timerInterval);
    timerFg.style.transition = "none";
  }

  function markDot(correct) {
    const dot = dotsEl.querySelector(
      '.dot[data-i="' + state.currentQuestionIndex + '"]',
    );
    if (dot) {
      dot.classList.remove("current");
      dot.classList.add(correct ? "correct" : "wrong");
    }
  }

  answerBtns.forEach((btn) => {
    btn.addEventListener("click", (event) => {
      if (state.answered) return;
      event.currentTarget.blur();
      state.answered = true;
      stopTimer();
      const chosen = parseInt(btn.dataset.i, 10);
      resolveAnswer(chosen);
    });
  });

  function resolveAnswer(chosenIdx) {
    const q = state.currentQ;
    const correctIdx = q.data.a;
    const player = state.players[state.currentPlayerIndex];
    answerBtns.forEach((b) => (b.disabled = true));
    answerBtns[correctIdx].classList.add("correct");

    const isCorrect = chosenIdx === correctIdx;
    if (chosenIdx !== null && chosenIdx !== correctIdx) {
      answerBtns[chosenIdx].classList.add("wrong");
    }
    if (isCorrect) {
      const pts = TIERS[q.tierIdx].points;
      player.score += pts;
      document.getElementById("quizScore").innerHTML =
        "Puntos: <b>" + player.score + "</b>";
    }
    markDot(isCorrect);
    player.results.push({ correct: isCorrect, cat: q.cat });

    setTimeout(nextQuestion, 1400);
  }

  function handleTimeout() {
    if (state.answered) return;
    state.answered = true;
    resolveAnswer(null);
  }

  function nextQuestion() {
    state.currentQuestionIndex++;
    if (state.currentQuestionIndex >= 10) {
      finishPlayerRound();
    } else {
      loadQuestion();
    }
  }

  /* ================= RESULT / FINAL ================= */
  function finishPlayerRound() {
    const player = state.players[state.currentPlayerIndex];
    document.getElementById("resultName").textContent = player.name;
    document.getElementById("resultName").style.color = player.color;
    document.getElementById("resultScore").textContent = player.score;
    document.getElementById("resultScore").style.color = player.color;
    showScreen("result");
  }

  document.getElementById("btnContinue").addEventListener("click", () => {
    if (state.currentPlayerIndex < state.players.length - 1) {
      state.currentPlayerIndex++;
      startPlayerRound();
    } else {
      showFinalResults();
    }
  });

  function showFinalResults() {
    const sorted = [...state.players].sort((a, b) => b.score - a.score);
    const topScore = sorted[0].score;
    const lb = document.getElementById("leaderboard");
    lb.textContent = "";
    sorted.forEach((p, i) => {
      const isWinner = p.score === topScore;
      const row = document.createElement("div");
      row.className = `lb-row ${isWinner ? "winner" : ""}`;
      const rank = document.createElement("div");
      rank.className = "lb-rank";
      rank.textContent = i + 1;
      const name = document.createElement("div");
      name.className = "lb-name";
      name.style.color = p.color;
      name.textContent = p.name;
      const score = document.createElement("div");
      score.className = "lb-score";
      score.textContent = p.score;
      row.append(rank, name);
      if (isWinner && state.players.length > 1) {
        const trophy = document.createElement("span");
        trophy.className = "lb-trophy";
        trophy.textContent = "🏆";
        row.appendChild(trophy);
      }
      row.appendChild(score);
      lb.appendChild(row);
    });
    showScreen("final");
  }

  document.getElementById("btnReplay").addEventListener("click", () => {
    state = {
      players: [],
      currentPlayerIndex: 0,
      currentQuestionIndex: 0,
      usedQuestions: {},
      timerInterval: null,
      answered: false,
      currentQ: null,
    };
    playerCount = 1;
    playersCountEl.textContent = "1";
    renderNameInputs();
    showScreen("setup");
  });
})();

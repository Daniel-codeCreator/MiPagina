use std::sync::Mutex;

const TOTAL_RONDAS: usize = 10;
const TOTAL_PREGUNTAS: usize = 40;
const MAX_RESPUESTA: usize = 128;
const VALORES_PISTA: [u32; 4] = [1000, 750, 500, 300];

struct Pregunta {
    categoria: &'static str,
    respuesta: &'static str,
    insignia: &'static str,
    articulo: &'static str,
    pistas: [&'static str; 4],
    aliases: &'static [&'static str],
}

const PREGUNTAS: [Pregunta; TOTAL_PREGUNTAS] = [
    Pregunta {
        categoria: "JUGADOR",
        respuesta: "Lionel Messi",
        insignia: "10",
        articulo: "Lionel_Messi",
        pistas: [
            "Debute profesionalmente en Espana y soy zurdo.",
            "Gane varias veces el Balon de Oro.",
            "Fui campeon del mundo en Catar 2022.",
            "La mayor parte de mi carrera fue en el FC Barcelona.",
        ],
        aliases: &["lionel messi", "messi", "lionel andres messi"],
    },
    Pregunta {
        categoria: "CLUB",
        respuesta: "Real Madrid",
        insignia: "RM",
        articulo: "Real_Madrid_CF",
        pistas: [
            "Mi uniforme principal es blanco.",
            "Juego como local en el estadio Santiago Bernabeu.",
            "Soy el club con mas Copas de Europa.",
            "Mi escudo lleva una corona real.",
        ],
        aliases: &["real madrid", "madrid", "real madrid cf"],
    },
    Pregunta {
        categoria: "SELECCION",
        respuesta: "Argentina",
        insignia: "ARG",
        articulo: "Argentina_national_football_team",
        pistas: [
            "Mi camiseta tiene franjas verticales.",
            "Soy una seleccion de Sudamerica.",
            "Gane mi tercera Copa del Mundo en 2022.",
            "Me conocen como la Albiceleste.",
        ],
        aliases: &["argentina", "seleccion argentina", "la argentina"],
    },
    Pregunta {
        categoria: "ENTRENADOR",
        respuesta: "Pep Guardiola",
        insignia: "DT",
        articulo: "Pep_Guardiola",
        pistas: [
            "Antes de entrenar fui mediocampista.",
            "Dirigi al Barcelona, Bayern Munich y Manchester City.",
            "Mis equipos son reconocidos por dominar la posesion.",
            "Mi nombre es Josep, pero todos usan mi apodo.",
        ],
        aliases: &["pep guardiola", "guardiola", "josep guardiola", "josep guardiola i sala"],
    },
    Pregunta {
        categoria: "ESTADIO",
        respuesta: "Maracana",
        insignia: "RIO",
        articulo: "Maracan\u{00e3}_Stadium",
        pistas: [
            "Fui construido para el Mundial de 1950.",
            "Estoy ubicado en Rio de Janeiro.",
            "He recibido dos finales de la Copa del Mundo.",
            "Mi nombre popular comienza con la letra M.",
        ],
        aliases: &["maracana", "estadio maracana", "maracana stadium"],
    },
    Pregunta {
        categoria: "JUGADOR",
        respuesta: "Cristiano Ronaldo",
        insignia: "CR7",
        articulo: "Cristiano_Ronaldo",
        pistas: [
            "Debute como profesional en Portugal.",
            "Gane ligas en Inglaterra, Espana e Italia.",
            "Soy el maximo goleador historico de la seleccion portuguesa.",
            "Mi celebracion y el numero 7 son reconocidos en todo el mundo.",
        ],
        aliases: &["cristiano ronaldo", "cristiano", "ronaldo", "cr7"],
    },
    Pregunta {
        categoria: "JUGADOR",
        respuesta: "Marta",
        insignia: "10",
        articulo: "Marta_(footballer)",
        pistas: [
            "Naci en Dois Riachos y comence mi carrera profesional en Brasil.",
            "Jugue en clubes de Brasil, Suecia y Estados Unidos.",
            "Dispute seis ediciones de la Copa del Mundo femenina.",
            "Soy conocida como la Reina del futbol brasileno.",
        ],
        aliases: &["marta", "marta vieira", "marta vieira da silva"],
    },
    Pregunta {
        categoria: "JUGADOR",
        respuesta: "Diego Maradona",
        insignia: "10",
        articulo: "Diego_Maradona",
        pistas: [
            "Debute en primera division antes de cumplir 16 anos.",
            "Fui idolo en Argentinos Juniors, Boca Juniors y Napoli.",
            "Marque dos goles historicos ante Inglaterra en 1986.",
            "Capitanee a Argentina hacia el titulo mundial en Mexico.",
        ],
        aliases: &["diego maradona", "maradona", "diego armando maradona", "pelusa"],
    },
    Pregunta {
        categoria: "CLUB",
        respuesta: "FC Barcelona",
        insignia: "FCB",
        articulo: "FC_Barcelona",
        pistas: [
            "Fui fundado en 1899 por un grupo encabezado por Joan Gamper.",
            "Mis colores tradicionales son azul y grana.",
            "Mi lema afirma que soy mas que un club.",
            "Lionel Messi es el maximo goleador de mi historia.",
        ],
        aliases: &["fc barcelona", "barcelona", "futbol club barcelona", "barca"],
    },
    Pregunta {
        categoria: "CLUB",
        respuesta: "Boca Juniors",
        insignia: "CABJ",
        articulo: "Boca_Juniors",
        pistas: [
            "Fui fundado en 1905 en un barrio porteno.",
            "Mis colores se inspiraron en la bandera de un barco sueco.",
            "Mi estadio es conocido popularmente como La Bombonera.",
            "Mi clasico rival es River Plate.",
        ],
        aliases: &["boca juniors", "boca", "club atletico boca juniors", "cabj"],
    },
    Pregunta {
        categoria: "CLUB",
        respuesta: "Manchester United",
        insignia: "MU",
        articulo: "Manchester_United_F.C.",
        pistas: [
            "Mi nombre original fue Newton Heath.",
            "Juego como local en Old Trafford.",
            "Alex Ferguson dirigio mi era mas exitosa.",
            "Me conocen como los Red Devils.",
        ],
        aliases: &["manchester united", "man united", "united", "manchester utd"],
    },
    Pregunta {
        categoria: "SELECCION",
        respuesta: "Brasil",
        insignia: "BRA",
        articulo: "Brazil_national_football_team",
        pistas: [
            "Soy la unica seleccion que participo en todas las Copas del Mundo masculinas.",
            "Mi camiseta principal es amarilla con detalles verdes.",
            "Pele gano tres Mundiales conmigo.",
            "Soy la seleccion masculina con mas titulos mundiales.",
        ],
        aliases: &["brasil", "seleccion de brasil", "seleccion brasilena", "canarinha"],
    },
    Pregunta {
        categoria: "SELECCION",
        respuesta: "Espana",
        insignia: "ESP",
        articulo: "Spain_national_football_team",
        pistas: [
            "Gane dos Eurocopas consecutivas a ambos lados de mi mayor titulo.",
            "Mi estilo de posesion fue conocido como tiki-taka.",
            "Andres Iniesta marco el gol mas importante de mi historia.",
            "Fui campeona del mundo en Sudafrica 2010.",
        ],
        aliases: &["espana", "seleccion espanola", "la roja"],
    },
    Pregunta {
        categoria: "SELECCION",
        respuesta: "Francia",
        insignia: "FRA",
        articulo: "France_national_football_team",
        pistas: [
            "Organice y gane una Copa del Mundo a finales del siglo XX.",
            "Mi emblema deportivo es un gallo.",
            "Zinedine Zidane lidero mi primer titulo mundial.",
            "Me conocen como Les Bleus.",
        ],
        aliases: &["francia", "seleccion de francia", "seleccion francesa", "les bleus"],
    },
    Pregunta {
        categoria: "ENTRENADOR",
        respuesta: "Alex Ferguson",
        insignia: "SAF",
        articulo: "Sir_Alex_Ferguson",
        pistas: [
            "Antes de dirigir fui delantero en el futbol escoces.",
            "Con Aberdeen rompi el dominio de los dos grandes de Escocia.",
            "Gane dos veces la Liga de Campeones con el mismo club ingles.",
            "Dirigi al Manchester United durante mas de 26 anos.",
        ],
        aliases: &["alex ferguson", "ferguson", "sir alex ferguson", "alexander ferguson"],
    },
    Pregunta {
        categoria: "ENTRENADOR",
        respuesta: "Carlo Ancelotti",
        insignia: "CA",
        articulo: "Carlo_Ancelotti",
        pistas: [
            "Como jugador fui mediocampista y gane dos Copas de Europa.",
            "He dirigido en las cinco grandes ligas europeas.",
            "Soy conocido por levantar una ceja durante los partidos.",
            "Gane la Liga de Campeones como tecnico con Milan y Real Madrid.",
        ],
        aliases: &["carlo ancelotti", "ancelotti", "carletto"],
    },
    Pregunta {
        categoria: "ENTRENADOR",
        respuesta: "Jose Mourinho",
        insignia: "JM",
        articulo: "Jos\u{00e9}_Mourinho",
        pistas: [
            "Trabaje como interprete antes de convertirme en entrenador principal.",
            "Gane la Liga de Campeones con clubes de Portugal e Italia.",
            "Dirigi al Chelsea, Inter, Real Madrid y Manchester United.",
            "Me presente ante la prensa inglesa como The Special One.",
        ],
        aliases: &["jose mourinho", "mourinho", "jose mario mourinho", "the special one"],
    },
    Pregunta {
        categoria: "ESTADIO",
        respuesta: "Wembley",
        insignia: "LON",
        articulo: "Wembley_Stadium",
        pistas: [
            "Mi version actual abrio sus puertas en 2007.",
            "Un gran arco se eleva sobre mi techo.",
            "Recibo habitualmente las finales del futbol ingles.",
            "Estoy ubicado en Londres y soy la casa de la seleccion de Inglaterra.",
        ],
        aliases: &["wembley", "estadio de wembley", "wembley stadium"],
    },
    Pregunta {
        categoria: "ESTADIO",
        respuesta: "Camp Nou",
        insignia: "BCN",
        articulo: "Camp_Nou",
        pistas: [
            "Fui inaugurado en 1957.",
            "Estoy ubicado en la ciudad de Barcelona.",
            "Soy el estadio de un club azulgrana.",
            "Mi nombre tradicional significa campo nuevo en catalan.",
        ],
        aliases: &["camp nou", "spotify camp nou", "nou camp"],
    },
    Pregunta {
        categoria: "ESTADIO",
        respuesta: "Estadio Azteca",
        insignia: "CDMX",
        articulo: "Estadio_Azteca",
        pistas: [
            "Fui inaugurado en 1966.",
            "Pele y Maradona levantaron la Copa del Mundo en mi cancha.",
            "Estoy ubicado en la Ciudad de Mexico.",
            "Mi nombre recuerda a una antigua civilizacion mesoamericana.",
        ],
        aliases: &["estadio azteca", "azteca", "el azteca"],
    },
    Pregunta {
        categoria: "JUGADOR",
        respuesta: "Pele",
        insignia: "10",
        articulo: "Pel\u{00e9}",
        pistas: [
            "Debute como profesional con apenas 15 anos.",
            "Desarrolle casi toda mi carrera de clubes en Santos.",
            "Soy el unico futbolista que gano tres Copas del Mundo.",
            "Me apodaron O Rei y fui la gran figura de Brasil en 1958.",
        ],
        aliases: &["pele", "edson arantes do nascimento", "o rei"],
    },
    Pregunta {
        categoria: "JUGADOR",
        respuesta: "Johan Cruyff",
        insignia: "14",
        articulo: "Johan_Cruyff",
        pistas: [
            "Fui una figura central del futbol total en la decada de 1970.",
            "Gane tres veces el Balon de Oro.",
            "Brille como jugador y entrenador en Ajax y Barcelona.",
            "El giro que lleva mi apellido es una de mis jugadas mas famosas.",
        ],
        aliases: &["johan cruyff", "cruyff", "johan crijff", "hendrik johannes cruyff"],
    },
    Pregunta {
        categoria: "JUGADOR",
        respuesta: "Zinedine Zidane",
        insignia: "Z10",
        articulo: "Zinedine_Zidane",
        pistas: [
            "Naci en Marsella y jugue como mediocampista ofensivo.",
            "Pase por Cannes, Bordeaux, Juventus y Real Madrid.",
            "Marque dos goles de cabeza en la final del Mundial de 1998.",
            "Mi apodo es Zizou y gane el Balon de Oro en 1998.",
        ],
        aliases: &["zinedine zidane", "zidane", "zizou", "zinedine yazid zidane"],
    },
    Pregunta {
        categoria: "JUGADOR",
        respuesta: "Mia Hamm",
        insignia: "USA",
        articulo: "Mia_Hamm",
        pistas: [
            "Fui delantera internacional durante 17 anos.",
            "Gane dos medallas de oro olimpicas.",
            "Fui campeona mundial con Estados Unidos en 1991 y 1999.",
            "Marque 158 goles con la seleccion de Estados Unidos.",
        ],
        aliases: &["mia hamm", "hamm", "mariel margaret hamm"],
    },
    Pregunta {
        categoria: "CLUB",
        respuesta: "AC Milan",
        insignia: "ACM",
        articulo: "AC_Milan",
        pistas: [
            "Fui fundado en 1899 por expatriados ingleses.",
            "Mis colores rojo y negro originaron el apodo Rossoneri.",
            "Comparto el estadio San Siro con mi rival ciudadano.",
            "Paolo Maldini desarrollo toda su carrera profesional conmigo.",
        ],
        aliases: &["ac milan", "milan", "associazione calcio milan", "rossoneri"],
    },
    Pregunta {
        categoria: "CLUB",
        respuesta: "Bayern Munich",
        insignia: "FCB",
        articulo: "FC_Bayern_Munich",
        pistas: [
            "Fui fundado en 1900 en una ciudad de Baviera.",
            "Juego como local en el Allianz Arena.",
            "Franz Beckenbauer fue una de mis grandes leyendas.",
            "Soy el club con mas titulos de la Bundesliga alemana.",
        ],
        aliases: &["bayern munich", "bayern de munich", "fc bayern munich", "fc bayern munchen", "bayern"],
    },
    Pregunta {
        categoria: "CLUB",
        respuesta: "Liverpool",
        insignia: "LFC",
        articulo: "Liverpool_F.C.",
        pistas: [
            "Fui fundado en 1892 tras una disputa por un estadio.",
            "Mi casa es Anfield y mi color tradicional es el rojo.",
            "Una cancion titulada You'll Never Walk Alone es mi himno.",
            "Mi escudo incluye el Liver bird y mi gran rival local es Everton.",
        ],
        aliases: &["liverpool", "liverpool fc", "liverpool football club", "the reds"],
    },
    Pregunta {
        categoria: "CLUB",
        respuesta: "River Plate",
        insignia: "CARP",
        articulo: "Club_Atl\u{00e9}tico_River_Plate",
        pistas: [
            "Fui fundado en 1901 en el barrio porteno de La Boca.",
            "Mi camiseta blanca lleva una banda diagonal roja.",
            "Juego como local en el estadio Monumental de Buenos Aires.",
            "Disputo el Superclasico argentino contra Boca Juniors.",
        ],
        aliases: &["river plate", "river", "club atletico river plate", "carp", "los millonarios"],
    },
    Pregunta {
        categoria: "SELECCION",
        respuesta: "Alemania",
        insignia: "GER",
        articulo: "Germany_national_football_team",
        pistas: [
            "Dispute mi primer partido internacional en 1908.",
            "Franz Beckenbauer fue campeon mundial conmigo como jugador y entrenador.",
            "Gane mi cuarto Mundial en Brasil 2014.",
            "Mi camiseta principal tradicional es blanca y mi federacion es la DFB.",
        ],
        aliases: &["alemania", "seleccion alemana", "seleccion de alemania", "germany", "die mannschaft"],
    },
    Pregunta {
        categoria: "SELECCION",
        respuesta: "Italia",
        insignia: "ITA",
        articulo: "Italy_national_football_team",
        pistas: [
            "Gane dos Copas del Mundo consecutivas antes de la Segunda Guerra Mundial.",
            "Mi estilo historico suele asociarse con una defensa organizada.",
            "Fui campeona mundial por cuarta vez en Alemania 2006.",
            "Me conocen como la Azzurra por el color azul de mi camiseta.",
        ],
        aliases: &["italia", "seleccion italiana", "seleccion de italia", "azzurra", "gli azzurri"],
    },
    Pregunta {
        categoria: "SELECCION",
        respuesta: "Uruguay",
        insignia: "URU",
        articulo: "Uruguay_national_football_team",
        pistas: [
            "Gane el torneo olimpico de futbol en 1924 y 1928.",
            "Organice y gane la primera Copa del Mundo en 1930.",
            "Protagonice el Maracanazo en 1950.",
            "Me conocen como la Celeste y mi escudo luce cuatro estrellas.",
        ],
        aliases: &["uruguay", "seleccion uruguaya", "seleccion de uruguay", "la celeste"],
    },
    Pregunta {
        categoria: "SELECCION",
        respuesta: "Inglaterra",
        insignia: "ENG",
        articulo: "England_national_football_team",
        pistas: [
            "Dispute en 1872 el primer partido internacional oficial.",
            "Mi emblema muestra tres leones.",
            "Gane mi unico Mundial como anfitriona en 1966.",
            "Juego habitualmente como local en Wembley.",
        ],
        aliases: &["inglaterra", "seleccion inglesa", "seleccion de inglaterra", "england", "three lions"],
    },
    Pregunta {
        categoria: "ENTRENADOR",
        respuesta: "Rinus Michels",
        insignia: "RM",
        articulo: "Rinus_Michels",
        pistas: [
            "Desarrolle toda mi carrera como jugador en Ajax.",
            "Fui elegido entrenador del siglo por la FIFA en 1999.",
            "Dirigi a Paises Bajos al titulo de la Eurocopa 1988.",
            "Se me considera el padre del futbol total.",
        ],
        aliases: &["rinus michels", "michels", "marinus jacobus hendricus michels"],
    },
    Pregunta {
        categoria: "ENTRENADOR",
        respuesta: "Vicente del Bosque",
        insignia: "VDB",
        articulo: "Vicente_del_Bosque",
        pistas: [
            "Como jugador fui mediocampista y represente a Espana.",
            "Gane dos Ligas de Campeones como tecnico del Real Madrid.",
            "Dirigi a Espana en sus titulos del Mundial 2010 y la Eurocopa 2012.",
            "Mi apellido coincide con un lugar poblado de arboles.",
        ],
        aliases: &["vicente del bosque", "del bosque", "vicente del bosque gonzalez"],
    },
    Pregunta {
        categoria: "ENTRENADOR",
        respuesta: "Arsene Wenger",
        insignia: "AW",
        articulo: "Ars\u{00e8}ne_Wenger",
        pistas: [
            "Naci en Alsacia y comence a entrenar en Francia.",
            "Gane una liga japonesa con Nagoya Grampus Eight.",
            "Dirigi al Arsenal durante 22 anos.",
            "Mi equipo ingles termino invicto la Premier League 2003-04.",
        ],
        aliases: &["arsene wenger", "wenger", "arsene charles ernest wenger", "the professor"],
    },
    Pregunta {
        categoria: "ENTRENADOR",
        respuesta: "Marcelo Bielsa",
        insignia: "MB",
        articulo: "Marcelo_Bielsa",
        pistas: [
            "Mi carrera como defensor termino a una edad temprana.",
            "Dirigi a las selecciones de Argentina y Chile.",
            "Lleve al Leeds United de regreso a la Premier League en 2020.",
            "Soy un entrenador argentino conocido como el Loco.",
        ],
        aliases: &["marcelo bielsa", "bielsa", "marcelo alberto bielsa", "el loco bielsa"],
    },
    Pregunta {
        categoria: "ESTADIO",
        respuesta: "Santiago Bernabeu",
        insignia: "MAD",
        articulo: "Santiago_Bernab\u{00e9}u_Stadium",
        pistas: [
            "Fui inaugurado en 1947.",
            "Estoy situado en el paseo de la Castellana de Madrid.",
            "He albergado finales de la Copa de Europa y del Mundial.",
            "Soy la casa del Real Madrid y llevo el nombre de uno de sus presidentes.",
        ],
        aliases: &["santiago bernabeu", "estadio santiago bernabeu", "bernabeu"],
    },
    Pregunta {
        categoria: "ESTADIO",
        respuesta: "Old Trafford",
        insignia: "MCR",
        articulo: "Old_Trafford",
        pistas: [
            "Fui inaugurado en 1910.",
            "Sufri graves danos durante la Segunda Guerra Mundial.",
            "Me apodan el Teatro de los Suenos.",
            "Soy la casa del Manchester United.",
        ],
        aliases: &["old trafford", "estadio old trafford", "theatre of dreams", "teatro de los suenos"],
    },
    Pregunta {
        categoria: "ESTADIO",
        respuesta: "La Bombonera",
        insignia: "BUE",
        articulo: "La_Bombonera",
        pistas: [
            "Fui inaugurada en 1940.",
            "Mi nombre oficial honra a Alberto J. Armando.",
            "Tengo tres tribunas curvas y un lateral casi vertical.",
            "Estoy en el barrio de La Boca y soy la casa de Boca Juniors.",
        ],
        aliases: &["la bombonera", "bombonera", "estadio alberto j armando", "estadio alberto jose armando"],
    },
    Pregunta {
        categoria: "ESTADIO",
        respuesta: "San Siro",
        insignia: "MIL",
        articulo: "San_Siro",
        pistas: [
            "Fui inaugurado en 1926.",
            "Mi nombre oficial homenajea a Giuseppe Meazza.",
            "Mis torres cilindricas y rampas helicoidales son muy reconocibles.",
            "Estoy en Milan y me comparten AC Milan e Inter.",
        ],
        aliases: &["san siro", "estadio san siro", "giuseppe meazza", "stadio giuseppe meazza"],
    },
];

struct EstadoJuego {
    orden: [usize; TOTAL_PREGUNTAS],
    actual: usize,
    pista: usize,
    intentos: u32,
    puntos: u32,
    estado_ronda: u32,
}

impl EstadoJuego {
    const fn nuevo() -> Self {
        Self {
            orden: [
                0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
                10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
                20, 21, 22, 23, 24, 25, 26, 27, 28, 29,
                30, 31, 32, 33, 34, 35, 36, 37, 38, 39,
            ],
            actual: 0,
            pista: 0,
            intentos: 0,
            puntos: 0,
            estado_ronda: 0,
        }
    }

    fn pregunta(&self) -> &'static Pregunta {
        &PREGUNTAS[self.orden[self.actual.min(TOTAL_RONDAS - 1)]]
    }
}

static ESTADO: Mutex<EstadoJuego> = Mutex::new(EstadoJuego::nuevo());
static mut RESPUESTA: [u8; MAX_RESPUESTA] = [0; MAX_RESPUESTA];

fn siguiente_azar(semilla: &mut u32) -> u32 {
    *semilla ^= *semilla << 13;
    *semilla ^= *semilla >> 17;
    *semilla ^= *semilla << 5;
    *semilla
}

fn normalizar(texto: &str) -> String {
    texto
        .trim()
        .to_lowercase()
        .chars()
        .map(|caracter| match caracter {
            'á' | 'à' | 'ä' | 'â' => 'a',
            'é' | 'è' | 'ë' | 'ê' => 'e',
            'í' | 'ì' | 'ï' | 'î' => 'i',
            'ó' | 'ò' | 'ö' | 'ô' => 'o',
            'ú' | 'ù' | 'ü' | 'û' => 'u',
            'ñ' => 'n',
            otro => otro,
        })
        .filter(|caracter| caracter.is_alphanumeric() || caracter.is_whitespace())
        .collect::<String>()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

#[no_mangle]
pub extern "C" fn reiniciar_juego(mut semilla: u32) {
    if semilla == 0 {
        semilla = 0x6d2b79f5;
    }
    let mut estado = ESTADO.lock().unwrap();
    *estado = EstadoJuego::nuevo();
    for indice in (1..TOTAL_PREGUNTAS).rev() {
        let destino = (siguiente_azar(&mut semilla) as usize) % (indice + 1);
        estado.orden.swap(indice, destino);
    }
}

#[no_mangle]
pub extern "C" fn total_preguntas() -> u32 {
    TOTAL_RONDAS as u32
}

#[no_mangle]
pub extern "C" fn numero_pregunta() -> u32 {
    ESTADO.lock().unwrap().actual as u32 + 1
}

#[no_mangle]
pub extern "C" fn numero_pista() -> u32 {
    ESTADO.lock().unwrap().pista as u32 + 1
}

#[no_mangle]
pub extern "C" fn puntos_totales() -> u32 {
    ESTADO.lock().unwrap().puntos
}

#[no_mangle]
pub extern "C" fn puntos_disponibles() -> u32 {
    let estado = ESTADO.lock().unwrap();
    VALORES_PISTA[estado.pista]
}

#[no_mangle]
pub extern "C" fn intentos_restantes() -> u32 {
    4_u32.saturating_sub(ESTADO.lock().unwrap().intentos)
}

#[no_mangle]
pub extern "C" fn estado_ronda() -> u32 {
    ESTADO.lock().unwrap().estado_ronda
}

#[no_mangle]
pub extern "C" fn solicitar_pista() -> u32 {
    let mut estado = ESTADO.lock().unwrap();
    if estado.estado_ronda == 0 && estado.pista < 3 {
        estado.pista += 1;
    }
    estado.pista as u32 + 1
}

#[no_mangle]
pub extern "C" fn respuesta_buffer() -> *mut u8 {
    std::ptr::addr_of_mut!(RESPUESTA) as *mut u8
}

#[no_mangle]
pub extern "C" fn comprobar_respuesta(longitud: u32) -> u32 {
    let longitud_segura = (longitud as usize).min(MAX_RESPUESTA);
    let bytes = unsafe { std::slice::from_raw_parts(std::ptr::addr_of!(RESPUESTA) as *const u8, longitud_segura) };
    let texto = std::str::from_utf8(bytes).unwrap_or("");
    let respuesta = normalizar(texto);
    let mut estado = ESTADO.lock().unwrap();
    if estado.estado_ronda != 0 {
        return estado.estado_ronda;
    }
    let acertada = estado
        .pregunta()
        .aliases
        .iter()
        .any(|alias| normalizar(alias) == respuesta);
    if acertada {
        estado.puntos += VALORES_PISTA[estado.pista];
        estado.estado_ronda = 1;
    } else {
        estado.intentos += 1;
        if estado.intentos >= 4 {
            estado.estado_ronda = 2;
        } else if estado.pista < 3 {
            estado.pista += 1;
        }
    }
    estado.estado_ronda
}

#[no_mangle]
pub extern "C" fn siguiente_pregunta() -> u32 {
    let mut estado = ESTADO.lock().unwrap();
    if estado.estado_ronda == 0 {
        return 1;
    }
    if estado.actual + 1 >= TOTAL_RONDAS {
        estado.estado_ronda = 3;
        return 0;
    }
    estado.actual += 1;
    estado.pista = 0;
    estado.intentos = 0;
    estado.estado_ronda = 0;
    1
}

fn texto_actual(tipo: u32, estado: &EstadoJuego) -> &'static str {
    let pregunta = estado.pregunta();
    match tipo {
        0 => pregunta.categoria,
        1 => pregunta.pistas[estado.pista],
        2 => pregunta.respuesta,
        3 => pregunta.insignia,
        4 => pregunta.articulo,
        _ => "",
    }
}

#[no_mangle]
pub extern "C" fn texto_puntero(tipo: u32) -> *const u8 {
    let estado = ESTADO.lock().unwrap();
    texto_actual(tipo, &estado).as_ptr()
}

#[no_mangle]
pub extern "C" fn texto_longitud(tipo: u32) -> u32 {
    let estado = ESTADO.lock().unwrap();
    texto_actual(tipo, &estado).len() as u32
}

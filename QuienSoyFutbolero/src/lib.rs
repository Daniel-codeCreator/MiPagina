use std::sync::Mutex;

const TOTAL_RONDAS: usize = 5;
const TOTAL_PREGUNTAS: usize = 20;
const MAX_RESPUESTA: usize = 128;
const VALORES_PISTA: [u32; 4] = [1000, 750, 500, 300];

struct Pregunta {
    categoria: &'static str,
    respuesta: &'static str,
    insignia: &'static str,
    pistas: [&'static str; 4],
    aliases: &'static [&'static str],
}

const PREGUNTAS: [Pregunta; TOTAL_PREGUNTAS] = [
    Pregunta {
        categoria: "JUGADOR",
        respuesta: "Lionel Messi",
        insignia: "10",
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
        pistas: [
            "Fui inaugurado en 1966.",
            "Pele y Maradona levantaron la Copa del Mundo en mi cancha.",
            "Estoy ubicado en la Ciudad de Mexico.",
            "Mi nombre recuerda a una antigua civilizacion mesoamericana.",
        ],
        aliases: &["estadio azteca", "azteca", "el azteca"],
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
    3_u32.saturating_sub(ESTADO.lock().unwrap().intentos)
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
        if estado.intentos >= 3 {
            estado.estado_ronda = 2;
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

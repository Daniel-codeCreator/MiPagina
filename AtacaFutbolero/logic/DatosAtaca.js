const ATACA_DATA_FILES = [
  "data/questions/laliga.json",
  "data/questions/premier-league.json",
  "data/questions/serie-a.json",
  "data/questions/bundesliga.json",
  "data/questions/ligue-1.json",
  "data/questions/liga-nacional-guatemala.json",
];

async function fetchAtacaJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`No se pudo cargar ${path}`);
  return response.json();
}

async function cargarDatosAtaca() {
  const [base, ...questionBanks] = await Promise.all([
    fetchAtacaJson("data/clubs.json"),
    ...ATACA_DATA_FILES.map(fetchAtacaJson),
  ]);
  const questionsByClub = Object.assign(
    {},
    ...questionBanks.map((bank) => bank.questions),
  );
  const countries = base.countries.map((country) => ({
    ...country,
    clubs: country.clubs.map((club) => ({
      ...club,
      questions: questionsByClub[club.id] || [],
    })),
  }));
  const invalidClub = countries
    .flatMap((country) => country.clubs)
    .find((club) => club.questions.length < base.questionsPerClub);
  if (invalidClub)
    throw new Error(`Faltan preguntas para ${invalidClub.name}`);
  return { ...base, countries };
}

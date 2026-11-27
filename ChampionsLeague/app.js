const KEY = 'champions_quiniela_2026_27_uefa_v1';
const matches = UEFA_CHAMPIONS_DATA.matches.map((match, id) => ({
  id,
  ...match,
  homeScore: match.score?.home ?? null,
  awayScore: match.score?.away ?? null
}));
const savedState = JSON.parse(localStorage.getItem(KEY) || 'null');
let state = { simulated: {}, winners: {}, ...(savedState || {}) };
let activeSimulationMatchday = null;

const save = () => localStorage.setItem(KEY, JSON.stringify(state));
const esc = value => String(value || '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const matchScore = match => match.status === 'FINISHED'
  ? { home: match.homeScore, away: match.awayScore, official: true }
  : state.simulated[match.id] ? { ...state.simulated[match.id], official: false } : null;

function renderMatches() {
  const matchdays = [...new Set(matches.map(match => match.matchday))];
  document.getElementById('matchdays').innerHTML = matchdays.map(matchday => {
    const games = matches.filter(match => match.matchday === matchday);
    return `<h3 class="day-title">Jornada ${matchday}</h3><div class="matches">${games.map(match => {
      const score = matchScore(match);
      const result = score
        ? `<div class="locked">${score.official ? 'Resultado oficial' : 'Simulacion guardada'}: ${score.home} - ${score.away}</div>`
        : `<div class="result-entry"><span>Simular:</span><input type="number" min="0" max="20" data-score="${match.id}-home"><b>-</b><input type="number" min="0" max="20" data-score="${match.id}-away"><button class="save-result" data-save="${match.id}">Guardar</button></div>`;
      return `<article class="match ${score ? 'done' : ''} ${activeSimulationMatchday === matchday ? 'ai-active' : ''}"><div class="meta"><span>${match.date}</span><span>${score?.official ? 'OFICIAL' : 'POR JUGAR'}</span></div><div class="teams"><span>${esc(match.home)}</span><strong>${score ? score.home : '-'}</strong><span>${esc(match.away)} ${score ? score.away : ''}</span></div>${result}</article>`;
    }).join('')}</div>`;
  }).join('');
}

function renderAIProgress() {
  const target = document.getElementById('aiProgress');
  if (!activeSimulationMatchday) { target.innerHTML = ''; return; }
  const leaders = table().slice(0, 8);
  target.innerHTML = `<div class="ai-progress"><strong>IA simulando jornada ${activeSimulationMatchday}</strong><div class="ai-top">${leaders.map((team, index) => `<span>${index + 1}. ${esc(team.team)} <b>${team.pts}</b></span>`).join('')}</div></div>`;
}

function table() {
  const teams = Object.fromEntries(UEFA_CHAMPIONS_DATA.standings.map(item => [item.name, { team: item.name, pts: 0, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, df: 0 }]));
  matches.forEach(match => {
    const score = matchScore(match);
    if (!score) return;
    const home = teams[match.home];
    const away = teams[match.away];
    home.pj++; away.pj++; home.gf += score.home; home.gc += score.away; away.gf += score.away; away.gc += score.home;
    if (score.home > score.away) { home.pg++; home.pts += 3; away.pp++; }
    else if (score.away > score.home) { away.pg++; away.pts += 3; home.pp++; }
    else { home.pe++; away.pe++; home.pts++; away.pts++; }
  });
  return Object.values(teams).map(item => ({ ...item, df: item.gf - item.gc })).sort((a, b) => b.pts - a.pts || b.df - a.df || b.gf - a.gf || a.team.localeCompare(b.team));
}

function renderTable() {
  document.getElementById('standingsBody').innerHTML = table().map((team, index) => `<tr><td>${index + 1}</td><td>${esc(team.team)}</td><td>${team.pts}</td><td>${team.pj}</td><td>${team.pg}</td><td>${team.pe}</td><td>${team.pp}</td><td>${team.gf}</td><td>${team.gc}</td><td>${team.df}</td></tr>`).join('');
}

function winner(id) { return state.winners[id] || ''; }
function tie(id, label, home, away) {
  return `<article class="tie"><label>${label}</label><div>${esc(home || 'Por definir')} vs ${esc(away || 'Por definir')}</div><select data-winner="${id}"><option value="">Elige quien avanza</option>${[home, away].filter(Boolean).map(team => `<option ${winner(id) === team ? 'selected' : ''}>${esc(team)}</option>`).join('')}</select></article>`;
}
function renderKnockout() {
  const standings = table();
  const team = position => standings[position - 1]?.team || '';
  document.getElementById('directSlots').innerHTML = Array.from({ length: 8 }, (_, index) => `<div class="slot">${index + 1}. ${esc(team(index + 1))}</div>`).join('');
  document.getElementById('playoffSlots').innerHTML = Array.from({ length: 16 }, (_, index) => `<div class="slot">${index + 9}. ${esc(team(index + 9))}</div>`).join('');
  const playoffPairs = [[9, 24], [10, 23], [11, 22], [12, 21], [13, 20], [14, 19], [15, 18], [16, 17]];
  const playoff = playoffPairs.map((pair, index) => tie(`po${index}`, `PLAYOFF ${index + 1} · IDA/VUELTA`, team(pair[0]), team(pair[1])));
  const round16 = Array.from({ length: 8 }, (_, index) => tie(`r${index}`, `OCTAVOS ${index + 1} · IDA/VUELTA`, team(index + 1), winner(`po${7 - index}`)));
  const quarters = Array.from({ length: 4 }, (_, index) => tie(`q${index}`, `CUARTOS ${index + 1} · IDA/VUELTA`, winner(`r${index * 2}`), winner(`r${index * 2 + 1}`)));
  const semis = Array.from({ length: 2 }, (_, index) => tie(`s${index}`, `SEMIFINAL ${index + 1} · IDA/VUELTA`, winner(`q${index * 2}`), winner(`q${index * 2 + 1}`)));
  document.getElementById('bracket').innerHTML = `<div class="round"><h3>Playoff</h3><div class="ties">${playoff.join('')}</div></div><div class="round"><h3>Octavos</h3><div class="ties">${round16.join('')}</div></div><div class="round"><h3>Cuartos</h3><div class="ties">${quarters.join('')}</div></div><div class="round"><h3>Semifinales</h3><div class="ties">${semis.join('')}</div></div><div class="round"><h3>Final</h3><div class="ties">${tie('f', 'FINAL · PARTIDO UNICO', winner('s0'), winner('s1'))}</div></div>${winner('f') ? `<div class="champion">CAMPEON: <b>${esc(winner('f'))}</b></div>` : ''}`;
}

function poisson(mean) {
  let goals = 0;
  let probability = Math.exp(-mean);
  let cumulative = probability;
  const roll = Math.random();
  while (roll > cumulative && goals < 6) {
    goals++;
    probability *= mean / goals;
    cumulative += probability;
  }
  return goals;
}

function pickWinner(home, away, ranking) {
  const homeRank = ranking.get(home) || 36;
  const awayRank = ranking.get(away) || 36;
  const homeChance = Math.max(.35, Math.min(.75, .55 + (awayRank - homeRank) / 90));
  return Math.random() < homeChance ? home : away;
}

const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
function activateTab(id) {
  document.querySelectorAll('.tab,.tab-panel').forEach(element => element.classList.remove('active'));
  document.querySelector(`[data-tab="${id}"]`).classList.add('active');
  document.getElementById(id).classList.add('active');
}
async function simulateWithAI() {
  if (!confirm('La IA reemplazara las simulaciones guardadas y completara todas las eliminatorias. Continuar?')) return;
  state.simulated = {};
  state.winners = {};
  const initialRanking = new Map(table().map((team, index) => [team.team, index + 1]));
  document.getElementById('simulateAI').disabled = true;
  activateTab('matches');
  const matchdays = [...new Set(matches.filter(match => match.status !== 'FINISHED').map(match => match.matchday))];
  for (const matchday of matchdays) {
    activeSimulationMatchday = matchday;
    matches.filter(match => match.matchday === matchday && match.status !== 'FINISHED').forEach(match => {
      const homeRank = initialRanking.get(match.home) || 24;
      const awayRank = initialRanking.get(match.away) || 24;
      const homeMean = Math.max(.45, Math.min(2.8, 1.35 + (awayRank - homeRank) / 28));
      const awayMean = Math.max(.35, Math.min(2.4, .95 + (homeRank - awayRank) / 34));
      state.simulated[match.id] = { home: poisson(homeMean), away: poisson(awayMean) };
    });
    render();
    await wait(1500);
  }
  activeSimulationMatchday = null;
  const projected = table();
  const ranking = new Map(projected.map((team, index) => [team.team, index + 1]));
  const team = position => projected[position - 1]?.team || '';
  const playoffPairs = [[9, 24], [10, 23], [11, 22], [12, 21], [13, 20], [14, 19], [15, 18], [16, 17]];
  render();
  activateTab('standings');
  await wait(8000);
  activateTab('knockout');
  playoffPairs.forEach((pair, index) => { state.winners[`po${index}`] = pickWinner(team(pair[0]), team(pair[1]), ranking); });
  render(); await wait(3000);
  Array.from({ length: 8 }, (_, index) => { state.winners[`r${index}`] = pickWinner(team(index + 1), state.winners[`po${7 - index}`], ranking); });
  render(); await wait(3000);
  Array.from({ length: 4 }, (_, index) => { state.winners[`q${index}`] = pickWinner(state.winners[`r${index * 2}`], state.winners[`r${index * 2 + 1}`], ranking); });
  render(); await wait(3000);
  Array.from({ length: 2 }, (_, index) => { state.winners[`s${index}`] = pickWinner(state.winners[`q${index * 2}`], state.winners[`q${index * 2 + 1}`], ranking); });
  render(); await wait(3000);
  state.winners.f = pickWinner(state.winners.s0, state.winners.s1, ranking);
  save();
  render();
  document.getElementById('simulateAI').disabled = false;
}

function render() { renderMatches(); renderTable(); renderKnockout(); renderAIProgress(); }
document.addEventListener('click', event => {
  const id = event.target.dataset.save;
  if (id === undefined) return;
  const home = document.querySelector(`[data-score="${id}-home"]`).value;
  const away = document.querySelector(`[data-score="${id}-away"]`).value;
  if (home === '' || away === '') { alert('Ingresa ambos marcadores.'); return; }
  state.simulated[id] = { home: Number(home), away: Number(away) }; save(); render();
});
document.addEventListener('change', event => { if (event.target.dataset.winner) { state.winners[event.target.dataset.winner] = event.target.value; save(); render(); } });
document.querySelectorAll('.tab').forEach(button => button.addEventListener('click', () => activateTab(button.dataset.tab)));
document.getElementById('simulateAI').addEventListener('click', simulateWithAI);
document.getElementById('reset').addEventListener('click', () => { if (confirm('Borrar todas las simulaciones?')) { localStorage.removeItem(KEY); state = { simulated: {}, winners: {} }; render(); } });
render();

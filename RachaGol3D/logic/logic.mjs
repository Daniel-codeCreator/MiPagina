export const TARGET_STREAK = 4;

export function createMatch(playerNames = ["Jugador 1", "Jugador 2"]) {
  return {
    players: playerNames.map((name, index) => ({
      name: String(name).trim() || `Jugador ${index + 1}`,
      goals: 0,
      streak: 0,
    })),
    possession: 0,
    winner: null,
    locked: false,
  };
}

export function answerQuestion(state, correct) {
  if (state.winner !== null || state.locked) return { state, event: "ignored" };

  const next = structuredClone(state);
  const attacker = next.players[next.possession];

  if (!correct) {
    next.players.forEach((player) => { player.streak = 0; });
    next.possession = 1 - next.possession;
    return { state: next, event: "save" };
  }

  attacker.streak += 1;
  if (attacker.streak < TARGET_STREAK) {
    return { state: next, event: "progress" };
  }

  attacker.goals += 1;
  next.players.forEach((player) => { player.streak = 0; });
  next.possession = 1 - next.possession;
  return { state: next, event: "goal" };
}

export function createQuestionDeck(length, random = Math.random) {
  if (!Number.isInteger(length) || length < 1) return [];
  const deck = Array.from({ length }, (_, index) => index);
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [deck[index], deck[swapIndex]] = [deck[swapIndex], deck[index]];
  }
  return deck;
}

export function drawQuestion(deck, length, random = Math.random) {
  const nextDeck = deck.length ? [...deck] : createQuestionDeck(length, random);
  return { index: nextDeck.pop(), deck: nextDeck };
}

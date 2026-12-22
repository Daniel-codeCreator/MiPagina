import assert from "node:assert/strict";
import test from "node:test";
import {
  answerQuestion,
  createMatch,
  createQuestionDeck,
  drawQuestion,
} from "./logic/logic.mjs";

test("la racha avanza de uno a cuatro y el cuarto acierto es gol", () => {
  let state = createMatch(["Ana", "Luis"]);
  for (let expected = 1; expected <= 3; expected += 1) {
    const result = answerQuestion(state, true);
    state = result.state;
    assert.equal(result.event, "progress");
    assert.equal(state.players[0].streak, expected);
  }
  const result = answerQuestion(state, true);
  assert.equal(result.event, "goal");
  assert.equal(result.state.players[0].goals, 1);
  assert.equal(result.state.players[0].streak, 0);
  assert.equal(result.state.possession, 1);
});

test("un fallo borra las rachas y cambia la posesión", () => {
  let state = answerQuestion(createMatch(), true).state;
  const result = answerQuestion(state, false);
  assert.equal(result.event, "save");
  assert.equal(result.state.possession, 1);
  assert.deepEqual(result.state.players.map((player) => player.streak), [0, 0]);
});

test("los goles se siguen acumulando hasta que termine el tiempo", () => {
  let state = createMatch();
  for (let goal = 1; goal <= 3; goal += 1) {
    state.possession = 0;
    for (let answer = 0; answer < 4; answer += 1) {
      const result = answerQuestion(state, true);
      state = result.state;
      if (answer === 3) assert.equal(result.event, "goal");
    }
  }
  assert.equal(state.players[0].goals, 3);
  assert.equal(state.winner, null);
});

test("el mazo no repite preguntas antes de agotarse", () => {
  let deck = createQuestionDeck(40, () => 0.42);
  const seen = new Set();
  for (let count = 0; count < 40; count += 1) {
    const draw = drawQuestion(deck, 40, () => 0.42);
    deck = draw.deck;
    assert.equal(seen.has(draw.index), false);
    seen.add(draw.index);
  }
  assert.equal(seen.size, 40);
  assert.equal(drawQuestion(deck, 40, () => 0.42).deck.length, 39);
});

import test from "node:test";
import assert from "node:assert/strict";

import { LEVELS, PRACTICE_LEVEL } from "../src/data.js";
import { createSession, handleKeyPress, summarizeSession, tickSession } from "../src/game.js";

function withMockedNow(nowValue, callback) {
  const originalPerformance = globalThis.performance;
  const mockedPerformance = {
    now: () => nowValue,
  };

  Object.defineProperty(globalThis, "performance", {
    configurable: true,
    value: mockedPerformance,
  });

  try {
    callback();
  } finally {
    Object.defineProperty(globalThis, "performance", {
      configurable: true,
      value: originalPerformance,
    });
  }
}

test("handleKeyPress records correct hits, combo, and feedback", () => {
  const level = {
    ...LEVELS[0],
    allowedLetters: ["A"],
  };
  const session = {
    ...createSession(level, 120, {}),
    status: "playing",
    currentLetter: "A",
    combo: 0,
    maxCombo: 0,
    hits: 0,
    mistakes: 0,
    stars: 0,
    score: 0,
    totalReactionMs: 0,
    avgReactionMs: 0,
    letterShownAt: 400,
    eventLog: [],
  };

  withMockedNow(700, () => {
    const nextSession = handleKeyPress(session, level, {}, "a");

    assert.equal(nextSession.hits, 1);
    assert.equal(nextSession.mistakes, 0);
    assert.equal(nextSession.combo, 1);
    assert.equal(nextSession.maxCombo, 1);
    assert.equal(nextSession.stars, 1);
    assert.equal(nextSession.score, 108);
    assert.equal(nextSession.avgReactionMs, 300);
    assert.equal(nextSession.lastFeedback.type, "correct");
    assert.equal(nextSession.lastFeedback.pressedKey, "A");
    assert.equal(nextSession.eventLog.length, 1);
    assert.equal(nextSession.eventLog[0].targetLetter, "A");
    assert.equal(nextSession.eventLog[0].reactionMs, 300);
  });
});

test("handleKeyPress resets combo and keeps current letter on mistakes", () => {
  const level = {
    ...LEVELS[0],
    allowedLetters: ["A"],
  };
  const session = {
    ...createSession(level, 120, {}),
    status: "playing",
    currentLetter: "A",
    combo: 4,
    maxCombo: 4,
    hits: 4,
    mistakes: 0,
    stars: 4,
    score: 440,
    totalReactionMs: 1200,
    avgReactionMs: 300,
    letterShownAt: 100,
    eventLog: [],
  };

  withMockedNow(450, () => {
    const nextSession = handleKeyPress(session, level, {}, "b");

    assert.equal(nextSession.hits, 4);
    assert.equal(nextSession.mistakes, 1);
    assert.equal(nextSession.combo, 0);
    assert.equal(nextSession.maxCombo, 4);
    assert.equal(nextSession.currentLetter, "A");
    assert.equal(nextSession.stars, 4);
    assert.equal(nextSession.score, 440);
    assert.equal(nextSession.lastFeedback.type, "wrong");
    assert.equal(nextSession.lastFeedback.pressedKey, "B");
  });
});

test("tickSession finishes the session when time expires", () => {
  const session = {
    status: "playing",
    durationSec: 120,
    startTime: 500,
    timeLeft: 120,
  };

  const nextSession = tickSession(session, 120500);
  assert.equal(nextSession.status, "finished");
  assert.equal(nextSession.timeLeft, 0);
});

test("summarizeSession awards three stars for strong level performance", () => {
  const level = LEVELS[0];
  const session = {
    score: 2600,
    stars: 12,
    hits: level.targetCount,
    mistakes: 2,
    avgReactionMs: 900,
    maxCombo: 7,
    eventLog: [],
  };

  const result = summarizeSession(session, level);

  assert.equal(result.stars, 3);
  assert.equal(result.recommendedMode, "next");
  assert.equal(result.accuracy, level.targetCount / (level.targetCount + 2));
});

test("summarizeSession uses levels recommendation after practice mode", () => {
  const session = {
    score: 300,
    stars: 3,
    hits: 8,
    mistakes: 0,
    avgReactionMs: 500,
    maxCombo: 5,
    eventLog: [],
  };

  const result = summarizeSession(session, PRACTICE_LEVEL);

  assert.equal(result.stars, 0);
  assert.equal(result.recommendedMode, "levels");
});

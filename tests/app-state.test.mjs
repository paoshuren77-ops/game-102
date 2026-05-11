import test from "node:test";
import assert from "node:assert/strict";

import { createAppState, refreshProgress, totalStars, updateAfterResult } from "../src/app-state.js";

function createLocalStorageMock(initialValue = null) {
  const store = new Map();
  if (initialValue !== null) {
    store.set("letter-expedition-save-v1", initialValue);
  }

  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

function withMockedLocalStorage(localStorageMock, callback) {
  const originalLocalStorage = globalThis.localStorage;

  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: localStorageMock,
  });

  try {
    callback();
  } finally {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: originalLocalStorage,
    });
  }
}

test("createAppState loads default progress from storage", () => {
  withMockedLocalStorage(createLocalStorageMock(), () => {
    const state = createAppState();

    assert.deepEqual(state.progress.unlockedLevels, ["level-1"]);
    assert.equal(state.progress.settings.durationSec, 120);
    assert.equal(state.session, null);
    assert.equal(state.resultSnapshot, null);
  });
});

test("refreshProgress reloads the latest persisted progress", () => {
  const storage = createLocalStorageMock(
    JSON.stringify({
      unlockedLevels: ["level-1"],
      bestStarsByLevel: {},
      bestAccuracyByLevel: {},
      bestReactionByLevel: {},
      dailyRewardClaimedAt: "",
      badges: [],
      trickyLetters: {},
      settings: { muted: false, durationSec: 180 },
    }),
  );

  withMockedLocalStorage(storage, () => {
    const state = createAppState();
    storage.setItem(
      "letter-expedition-save-v1",
      JSON.stringify({
        ...state.progress,
        settings: { ...state.progress.settings, durationSec: 300 },
      }),
    );

    refreshProgress(state);
    assert.equal(state.progress.settings.durationSec, 300);
  });
});

test("updateAfterResult persists best scores, tricky letters, unlocks, and daily reward", () => {
  withMockedLocalStorage(createLocalStorageMock(), () => {
    const state = createAppState();
    const result = {
      levelId: "level-1",
      levelName: "认识字母 1",
      score: 1800,
      stars: 2,
      adventureStars: 7,
      hits: 16,
      mistakes: 2,
      accuracy: 16 / 18,
      avgReactionMs: 820,
      maxCombo: 6,
      eventLog: [
        { targetLetter: "A", isCorrect: false },
        { targetLetter: "A", isCorrect: false },
        { targetLetter: "B", isCorrect: false },
        { targetLetter: "A", isCorrect: true },
      ],
      recommendedMode: "next",
    };

    updateAfterResult(state, result);

    assert.equal(state.progress.bestStarsByLevel["level-1"], 2);
    assert.equal(state.progress.bestAccuracyByLevel["level-1"], 16 / 18);
    assert.equal(state.progress.bestReactionByLevel["level-1"], 820);
    assert.deepEqual(state.progress.unlockedLevels, ["level-1", "level-2"]);
    assert.equal(state.progress.trickyLetters.A, 1);
    assert.equal(state.progress.trickyLetters.B, 1);
    assert.equal(state.progress.badges.length, 1);
    assert.equal(state.resultSnapshot.reward.claimed, true);
    assert.equal(state.resultSnapshot.reward.badge, "太阳贴纸");
    assert.equal(totalStars(state.progress), 2);

    const persisted = JSON.parse(localStorage.getItem("letter-expedition-save-v1"));
    assert.equal(persisted.bestStarsByLevel["level-1"], 2);
    assert.deepEqual(persisted.unlockedLevels, ["level-1", "level-2"]);
  });
});

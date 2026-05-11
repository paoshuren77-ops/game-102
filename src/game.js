import { LEVELS, PRACTICE_LEVEL } from "./data.js";

function sample(array) {
  return array[Math.floor(Math.random() * array.length)];
}

function weightedLetterPool(level, trickyLetters) {
  const pool = [...level.allowedLetters];
  const sortedTricky = Object.entries(trickyLetters)
    .filter(([letter]) => level.allowedLetters.includes(letter))
    .sort((left, right) => right[1] - left[1])
    .slice(0, 4);

  for (const [letter, misses] of sortedTricky) {
    const bonus = Math.min(3, misses);
    for (let index = 0; index < bonus; index += 1) {
      pool.push(letter);
    }
  }

  return pool;
}

function nextLetter(previousLetter, level, trickyLetters) {
  const pool = weightedLetterPool(level, trickyLetters);
  let letter = sample(pool);
  let guard = 0;

  while (pool.length > 1 && letter === previousLetter && guard < 6) {
    letter = sample(pool);
    guard += 1;
  }

  return letter;
}

function calculateStars(result, level) {
  if (level.id === PRACTICE_LEVEL.id) {
    return 0;
  }

  const hitGoal = result.hits >= level.targetCount;
  const accuracyGoal = result.accuracy >= level.minAccuracy;
  if (!hitGoal || !accuracyGoal) {
    return 1;
  }
  if (result.accuracy >= level.minAccuracy + 0.08 && result.avgReactionMs <= 1150) {
    return 3;
  }
  return 2;
}

export function getLevelById(levelId) {
  return [...LEVELS, PRACTICE_LEVEL].find((level) => level.id === levelId) || LEVELS[0];
}

export function createSession(level, durationSec, trickyLetters) {
  const firstLetter = nextLetter("", level, trickyLetters);

  return {
    status: "ready",
    levelId: level.id,
    timeLeft: durationSec,
    durationSec,
    score: 0,
    stars: 0,
    combo: 0,
    maxCombo: 0,
    currentLetter: firstLetter,
    queue: [],
    mistakes: 0,
    hits: 0,
    avgReactionMs: 0,
    totalReactionMs: 0,
    boostUntil: 0,
    startTime: 0,
    letterShownAt: 0,
    lastFeedback: { type: "idle", pressedKey: "" },
    eventLog: [],
  };
}

export function startSession(session) {
  const now = performance.now();
  return {
    ...session,
    status: "playing",
    startTime: now,
    letterShownAt: now,
  };
}

export function tickSession(session, now) {
  if (session.status !== "playing") {
    return session;
  }

  const elapsedSeconds = Math.floor((now - session.startTime) / 1000);
  const timeLeft = Math.max(0, session.durationSec - elapsedSeconds);
  if (timeLeft === session.timeLeft) {
    return session;
  }

  if (timeLeft === 0) {
    return {
      ...session,
      status: "finished",
      timeLeft,
    };
  }

  return {
    ...session,
    timeLeft,
  };
}

export function handleKeyPress(session, level, trickyLetters, key) {
  if (session.status !== "playing") {
    return session;
  }

  if (!/^[a-z]$/i.test(key)) {
    return session;
  }

  const pressedKey = key.toUpperCase();
  const now = performance.now();
  const reactionMs = Math.max(150, Math.round(now - session.letterShownAt));
  const isCorrect = pressedKey === session.currentLetter;
  const boostActive = session.boostUntil > now;
  const nextCombo = isCorrect ? session.combo + 1 : 0;
  const earnedStars = isCorrect ? (boostActive ? 2 : 1) : 0;
  const hits = session.hits + (isCorrect ? 1 : 0);
  const mistakes = session.mistakes + (isCorrect ? 0 : 1);
  const totalReactionMs = session.totalReactionMs + (isCorrect ? reactionMs : 0);
  const avgReactionMs = hits === 0 ? 0 : Math.round(totalReactionMs / hits);
  const boostUntil = isCorrect && nextCombo > 0 && nextCombo % 6 === 0 ? now + 4500 : session.boostUntil;
  const nextLetterValue = isCorrect ? nextLetter(session.currentLetter, level, trickyLetters) : session.currentLetter;

  return {
    ...session,
    combo: nextCombo,
    maxCombo: Math.max(session.maxCombo, nextCombo),
    hits,
    mistakes,
    stars: session.stars + earnedStars,
    score: session.score + (isCorrect ? 100 + nextCombo * 8 : 0),
    avgReactionMs,
    totalReactionMs,
    currentLetter: nextLetterValue,
    letterShownAt: now,
    boostUntil,
    lastFeedback: {
      type: isCorrect ? "correct" : "wrong",
      pressedKey,
    },
    eventLog: [
      ...session.eventLog,
      {
        targetLetter: session.currentLetter,
        pressedKey,
        isCorrect,
        reactionMs,
        timestamp: Date.now(),
      },
    ],
  };
}

export function summarizeSession(session, level) {
  const totalInputs = session.hits + session.mistakes;
  const accuracy = totalInputs === 0 ? 0 : session.hits / totalInputs;
  const result = {
    levelId: level.id,
    levelName: level.name,
    score: session.score,
    stars: calculateStars(
      {
        hits: session.hits,
        accuracy,
        avgReactionMs: session.avgReactionMs || 0,
      },
      level,
    ),
    adventureStars: session.stars,
    hits: session.hits,
    mistakes: session.mistakes,
    accuracy,
    avgReactionMs: session.avgReactionMs || 0,
    maxCombo: session.maxCombo,
    eventLog: session.eventLog,
    recommendedMode:
      accuracy < Math.max(0.75, level.minAccuracy)
        ? "practice"
        : level.id === PRACTICE_LEVEL.id
          ? "levels"
          : "next",
  };

  return result;
}

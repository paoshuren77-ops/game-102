import { LEVELS } from "./data.js";
import { loadProgress, updateProgress } from "./storage.js";

const DAILY_BADGES = ["太阳贴纸", "指南针贴纸", "小火箭贴纸", "探险勋章"];

export function createAppState() {
  return {
    progress: loadProgress(),
    session: null,
    resultSnapshot: null,
    timerId: 0,
  };
}

export function refreshProgress(state) {
  state.progress = loadProgress();
  return state.progress;
}

export function totalStars(progress) {
  return Object.values(progress.bestStarsByLevel).reduce((sum, stars) => sum + stars, 0);
}

export function levelUnlocked(progress, level) {
  return progress.unlockedLevels.includes(level.id);
}

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

function maybeClaimDailyReward(state) {
  if (state.progress.dailyRewardClaimedAt === todayStamp()) {
    return { claimed: false, badge: "" };
  }

  const badge = DAILY_BADGES[state.progress.badges.length % DAILY_BADGES.length];
  state.progress = updateProgress((current) => ({
    ...current,
    dailyRewardClaimedAt: todayStamp(),
    badges: [...current.badges, badge],
  }));
  return { claimed: true, badge };
}

export function updateAfterResult(state, result) {
  const reward = maybeClaimDailyReward(state);
  state.progress = updateProgress((current) => {
    const bestStars = Math.max(current.bestStarsByLevel[result.levelId] || 0, result.stars);
    const bestAccuracy = Math.max(current.bestAccuracyByLevel[result.levelId] || 0, result.accuracy);
    const currentBestReaction = current.bestReactionByLevel[result.levelId] || Number.POSITIVE_INFINITY;
    const bestReaction =
      result.avgReactionMs === 0 ? currentBestReaction : Math.min(currentBestReaction, result.avgReactionMs);
    const trickyLetters = { ...current.trickyLetters };

    for (const event of result.eventLog) {
      if (!event.isCorrect) {
        trickyLetters[event.targetLetter] = Math.min((trickyLetters[event.targetLetter] || 0) + 1, 6);
      } else if (trickyLetters[event.targetLetter]) {
        trickyLetters[event.targetLetter] = Math.max(0, trickyLetters[event.targetLetter] - 1);
      }
    }

    const nextUnlocked = [...current.unlockedLevels];
    const currentIndex = LEVELS.findIndex((level) => level.id === result.levelId);
    const nextLevel = LEVELS[currentIndex + 1];
    if (nextLevel && result.stars >= 2 && !nextUnlocked.includes(nextLevel.id)) {
      nextUnlocked.push(nextLevel.id);
    }

    return {
      ...current,
      unlockedLevels: nextUnlocked,
      bestStarsByLevel: {
        ...current.bestStarsByLevel,
        [result.levelId]: bestStars,
      },
      bestAccuracyByLevel: {
        ...current.bestAccuracyByLevel,
        [result.levelId]: bestAccuracy,
      },
      bestReactionByLevel: {
        ...current.bestReactionByLevel,
        [result.levelId]: Number.isFinite(bestReaction) ? bestReaction : 0,
      },
      trickyLetters,
    };
  });

  state.resultSnapshot = { ...result, reward };
}

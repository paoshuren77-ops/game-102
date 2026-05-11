const STORAGE_KEY = "letter-expedition-save-v1";

const defaultProgress = () => ({
  unlockedLevels: ["level-1"],
  bestStarsByLevel: {},
  bestAccuracyByLevel: {},
  bestReactionByLevel: {},
  dailyRewardClaimedAt: "",
  badges: [],
  trickyLetters: {},
  settings: {
    muted: false,
    durationSec: 120,
  },
});

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return defaultProgress();
    }

    const parsed = JSON.parse(raw);
    const merged = {
      ...defaultProgress(),
      ...parsed,
      settings: {
        ...defaultProgress().settings,
        ...(parsed.settings || {}),
      },
    };

    if (!Array.isArray(merged.unlockedLevels)) {
      merged.unlockedLevels = ["level-1"];
    }

    return merged;
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

export function updateProgress(mutator) {
  const next = mutator(loadProgress());
  saveProgress(next);
  return next;
}

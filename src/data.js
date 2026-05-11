export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export const KEYBOARD_ROWS = [
  "QWERTYUIOP".split(""),
  "ASDFGHJKL".split(""),
  "ZXCVBNM".split(""),
];

const SIMILAR_GROUPS = [
  ["B", "V"],
  ["M", "N"],
  ["P", "Q"],
  ["I", "L"],
  ["U", "Y"],
  ["E", "R"],
  ["C", "G"],
  ["O", "Q"],
  ["T", "F"],
];

function assistLetters(index) {
  if (index === 0) {
    return LETTERS.slice(0, 9);
  }
  if (index === 1) {
    return LETTERS.slice(9, 18);
  }
  if (index === 2) {
    return LETTERS.slice(18);
  }
  if (index <= 5) {
    return LETTERS;
  }
  return SIMILAR_GROUPS[(index - 6) % SIMILAR_GROUPS.length];
}

const levelTemplates = [
  { band: "认识字母", icon: "🌤", targetCount: 16, minAccuracy: 0.72, spawnSpeed: 1, assistLevel: 3 },
  { band: "认识字母", icon: "🧭", targetCount: 18, minAccuracy: 0.76, spawnSpeed: 1.05, assistLevel: 2 },
  { band: "认识字母", icon: "🏕", targetCount: 20, minAccuracy: 0.8, spawnSpeed: 1.1, assistLevel: 2 },
  { band: "连续找键", icon: "⚡", targetCount: 24, minAccuracy: 0.82, spawnSpeed: 1.15, assistLevel: 2 },
  { band: "连续找键", icon: "🛡", targetCount: 28, minAccuracy: 0.84, spawnSpeed: 1.2, assistLevel: 1 },
  { band: "连续找键", icon: "🚀", targetCount: 30, minAccuracy: 0.86, spawnSpeed: 1.24, assistLevel: 1 },
  { band: "干扰挑战", icon: "🌪", targetCount: 32, minAccuracy: 0.86, spawnSpeed: 1.3, assistLevel: 1 },
  { band: "干扰挑战", icon: "🔥", targetCount: 36, minAccuracy: 0.88, spawnSpeed: 1.35, assistLevel: 0 },
  { band: "干扰挑战", icon: "👑", targetCount: 40, minAccuracy: 0.9, spawnSpeed: 1.4, assistLevel: 0 },
];

export const LEVELS = levelTemplates.map((template, index) => ({
  id: `level-${index + 1}`,
  order: index + 1,
  name: `${template.band} ${index + 1}`,
  durationSec: 120,
  targetCount: template.targetCount,
  minAccuracy: template.minAccuracy,
  spawnSpeed: template.spawnSpeed,
  allowedLetters: assistLetters(index),
  assistLevel: template.assistLevel,
  band: template.band,
  icon: template.icon,
  starsToUnlockNext: index === 0 ? 0 : index * 2,
}));

export const PRACTICE_LEVEL = {
  id: "practice",
  order: 0,
  name: "自由练习",
  durationSec: 120,
  targetCount: 999,
  minAccuracy: 0,
  spawnSpeed: 1,
  allowedLetters: LETTERS,
  assistLevel: 3,
  band: "自由练习",
  icon: "🎈",
  starsToUnlockNext: 0,
};

export const SESSION_OPTIONS = [
  { label: "2 分钟", value: 120 },
  { label: "3 分钟", value: 180 },
  { label: "5 分钟", value: 300 },
];

import { KEYBOARD_ROWS, LEVELS, PRACTICE_LEVEL, SESSION_OPTIONS } from "./data.js";
import { totalStars } from "./app-state.js";

function formatPercent(value) {
  return `${Math.round(value * 100)}%`;
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

function keyboardMarkup(activeLetter, feedbackType, assistLevel) {
  return KEYBOARD_ROWS.map(
    (row) => `
      <div class="keyboard-row">
        ${row
          .map((key) => {
            const isActive = key === activeLetter;
            const classes = [
              "keycap",
              isActive ? "is-active" : "",
              feedbackType === "wrong" && isActive ? "is-hint" : "",
              assistLevel === 0 && !isActive ? "is-dimmed" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return `<span class="${classes}">${key}</span>`;
          })
          .join("")}
      </div>
    `,
  ).join("");
}

function levelCard(level, progress, isUnlocked) {
  const bestStars = progress.bestStarsByLevel[level.id] || 0;
  const accuracy = progress.bestAccuracyByLevel[level.id] || 0;

  return `
    <article class="level-card ${isUnlocked ? "" : "is-locked"}">
      <div class="level-card__top">
        <div>
          <p class="eyebrow">${level.band}</p>
          <h3>${level.icon} ${level.name}</h3>
        </div>
        <div class="stars-chip">${"★".repeat(bestStars)}${"☆".repeat(3 - bestStars)}</div>
      </div>
      <p class="level-meta">目标 ${level.targetCount} 次正确输入 · 最低准确率 ${formatPercent(level.minAccuracy)}</p>
      <p class="level-meta">推荐帮助等级 ${level.assistLevel + 1} · 练习字母 ${level.allowedLetters.join(" ")}</p>
      <div class="level-card__footer">
        <span>${accuracy ? `历史最佳 ${formatPercent(accuracy)}` : "还没有闯关记录"}</span>
        <button class="button ${isUnlocked ? "" : "button--ghost"}" data-action="play-level" data-level-id="${level.id}" ${isUnlocked ? "" : "disabled"}>
          ${isUnlocked ? "开始闯关" : "尚未解锁"}
        </button>
      </div>
    </article>
  `;
}

export function renderHomeScreen(progress) {
  const durationOptions = SESSION_OPTIONS.map(
    (option) => `
      <button class="pill ${progress.settings.durationSec === option.value ? "is-selected" : ""}" data-action="set-duration" data-duration="${option.value}">
        ${option.label}
      </button>
    `,
  ).join("");

  return `
    <section class="hero">
      <div class="hero__copy">
        <p class="eyebrow">字母探险队</p>
        <h1>把找字母键，变成一场会发光的冒险。</h1>
        <p class="hero__lede">
          面向儿童初学者的键盘练习游戏。看见字母、找到按键、拿到星星，再一步步解锁新的探险关卡。
        </p>
        <div class="hero__actions">
          <button class="button" data-action="go-levels">开始探险</button>
          <button class="button button--secondary" data-action="play-practice">自由练习</button>
        </div>
        <div class="settings-panel">
          <span>单局时长</span>
          <div class="pill-row">${durationOptions}</div>
        </div>
      </div>
      <div class="hero__scene">
        <div class="hero-card">
          <div class="hero-card__status">
            <span>今日进度</span>
            <strong>${totalStars(progress)} 颗闯关星星</strong>
          </div>
          <div class="trail">
            <span class="trail__step is-active">营地</span>
            <span class="trail__step ${progress.unlockedLevels.includes("level-4") ? "is-active" : ""}">峡谷</span>
            <span class="trail__step ${progress.unlockedLevels.includes("level-7") ? "is-active" : ""}">风暴区</span>
            <span class="trail__step ${progress.unlockedLevels.includes("level-9") ? "is-active" : ""}">王冠峰</span>
          </div>
          <div class="letter-stage">
            <div class="letter-stage__monster">☁</div>
            <div class="letter-stage__letter">A</div>
            <div class="letter-stage__hero">🦊</div>
          </div>
          <p class="hero-card__note">按对字母，角色就会继续前进；连击越高，星星越多。</p>
        </div>
      </div>
    </section>
    <section class="dashboard">
      <div class="stat-card">
        <span>已解锁关卡</span>
        <strong>${progress.unlockedLevels.length} / ${LEVELS.length}</strong>
      </div>
      <div class="stat-card">
        <span>每日宝箱</span>
        <strong>${progress.dailyRewardClaimedAt === todayStamp() ? "已领取" : "待领取"}</strong>
      </div>
      <div class="stat-card">
        <span>收藏贴纸</span>
        <strong>${progress.badges.length} 枚</strong>
      </div>
    </section>
  `;
}

export function renderLevelsScreen(progress, isLevelUnlocked) {
  return `
    <section class="page-head">
      <div>
        <p class="eyebrow">关卡选择</p>
        <h2>从营地出发，逐步解锁 9 个探险任务。</h2>
      </div>
      <button class="button button--secondary" data-action="back-home">返回首页</button>
    </section>
    <section class="practice-banner">
      <div>
        <strong>自由练习</strong>
        <p>如果上一关准确率偏低，先来一局轻松练习会更合适。</p>
      </div>
      <button class="button" data-action="play-practice">开始练习</button>
    </section>
    <section class="level-grid">
      ${LEVELS.map((level) => levelCard(level, progress, isLevelUnlocked(level))).join("")}
    </section>
  `;
}

export function renderPlayScreen(progress, session, level) {
  const progressRatio =
    level.id === PRACTICE_LEVEL.id ? Math.min(1, session.hits / 30) : Math.min(1, session.hits / level.targetCount);
  const boostActive = session.boostUntil > performance.now();
  const feedbackType = session.lastFeedback.type;

  return `
    <section class="game-layout">
      <aside class="hud-panel">
        <p class="eyebrow">${level.band}</p>
        <h2>${level.icon} ${level.name}</h2>
        <div class="hud-grid">
          <div class="hud-chip"><span>剩余时间</span><strong>${formatTime(session.timeLeft)}</strong></div>
          <div class="hud-chip"><span>探险星星</span><strong>${session.stars}</strong></div>
          <div class="hud-chip"><span>当前连击</span><strong>${session.combo}</strong></div>
          <div class="hud-chip"><span>准确率</span><strong>${formatPercent(session.hits + session.mistakes === 0 ? 0 : session.hits / (session.hits + session.mistakes))}</strong></div>
        </div>
        <div class="adventure-meter">
          <div class="adventure-meter__fill" style="width:${Math.round(progressRatio * 100)}%"></div>
          <span>${level.id === "practice" ? "练习进度" : `目标 ${session.hits}/${level.targetCount}`}</span>
        </div>
        <div class="feedback-card ${feedbackType === "correct" ? "is-correct" : feedbackType === "wrong" ? "is-wrong" : ""}">
          <span>${feedbackType === "correct" ? "命中成功" : feedbackType === "wrong" ? "这次没有击中" : "准备出发"}</span>
          <strong>${feedbackType === "wrong" ? `你按了 ${session.lastFeedback.pressedKey}` : boostActive ? "加速冒险中" : "继续保持"}</strong>
        </div>
        <div class="toggle-row">
          <button class="button button--ghost" data-action="toggle-mute">${progress.settings.muted ? "开启音效" : "静音"}</button>
          <button class="button button--ghost" data-action="quit-game">结束本局</button>
        </div>
      </aside>
      <main class="play-surface">
        <div class="adventure-scene ${feedbackType === "correct" ? "scene-correct" : feedbackType === "wrong" ? "scene-wrong" : ""}">
          <div class="sky-orb"></div>
          <div class="progress-track">
            <span class="hero-token" style="left:${Math.max(8, progressRatio * 100)}%">🦊</span>
            <span class="enemy-token">${feedbackType === "wrong" ? "😵" : "🪨"}</span>
          </div>
          <div class="letter-prompt ${boostActive ? "is-boosting" : ""}">
            <span class="letter-prompt__label">现在请按</span>
            <strong>${session.currentLetter}</strong>
            <span class="letter-prompt__hint">找到实体键盘上的同一个字母</span>
          </div>
        </div>
        <section class="keyboard-panel">
          <div class="keyboard-panel__head">
            <div>
              <h3>键盘指引</h3>
              <p>${level.assistLevel === 0 ? "只高亮目标键，挑战更专注。" : "目标字母会高亮，帮助建立键位记忆。"}</p>
            </div>
            <span class="assist-badge">帮助等级 ${level.assistLevel + 1}</span>
          </div>
          <div class="keyboard">
            ${keyboardMarkup(session.currentLetter, feedbackType, level.assistLevel)}
          </div>
        </section>
      </main>
    </section>
  `;
}

export function renderResultScreen(resultSnapshot) {
  const result = resultSnapshot;
  const nextLevelIndex = LEVELS.findIndex((level) => level.id === result.levelId) + 1;
  const nextLevel = LEVELS[nextLevelIndex];
  const recommendation =
    result.recommendedMode === "practice"
      ? "这次准确率还可以再稳一点，下一局更推荐先去自由练习。"
      : nextLevel
        ? `太好了，下一站可以挑战 ${nextLevel.name}。`
        : "你已经打通全部关卡，可以继续刷新自己的最佳成绩。";

  return `
    <section class="result-shell">
      <div class="result-card">
        <p class="eyebrow">本局总结</p>
        <h2>${result.levelName}</h2>
        <div class="result-stars">${"★".repeat(result.stars)}${"☆".repeat(3 - result.stars)}</div>
        <p class="result-recommendation">${recommendation}</p>
        <div class="result-grid">
          <div><span>正确次数</span><strong>${result.hits}</strong></div>
          <div><span>准确率</span><strong>${formatPercent(result.accuracy)}</strong></div>
          <div><span>平均反应</span><strong>${result.avgReactionMs || 0} ms</strong></div>
          <div><span>最高连击</span><strong>${result.maxCombo}</strong></div>
        </div>
        <div class="reward-banner ${result.reward.claimed ? "is-open" : ""}">
          <strong>${result.reward.claimed ? `今日宝箱已打开：${result.reward.badge}` : "今日宝箱已领取，明天再来吧"}</strong>
          <span>${result.reward.claimed ? "这是一枚只用于收藏展示的探险贴纸。" : "持续练习会让收藏墙越来越丰富。"}</span>
        </div>
        <div class="result-actions">
          <button class="button" data-action="${result.recommendedMode === "practice" ? "play-practice" : "go-levels"}">
            ${result.recommendedMode === "practice" ? "去自由练习" : "继续探险"}
          </button>
          <button class="button button--secondary" data-action="replay-level" data-level-id="${result.levelId}">再来一局</button>
          <button class="button button--ghost" data-action="back-home">返回首页</button>
        </div>
      </div>
    </section>
  `;
}

export function renderAppFrame(content, progress) {
  return `
    <div class="shell">
      <header class="topbar">
        <button class="brand" data-action="back-home">字母探险队</button>
        <div class="topbar__stats">
          <span>总星星 ${totalStars(progress)}</span>
          <span>贴纸 ${progress.badges.length}</span>
        </div>
      </header>
      ${content}
    </div>
  `;
}

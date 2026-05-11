import { PRACTICE_LEVEL } from "./data.js";
import { createSession, getLevelById, handleKeyPress, startSession, summarizeSession, tickSession } from "./game.js";
import { saveProgress, updateProgress } from "./storage.js";
import { playTone } from "./audio.js";
import { createAppState, levelUnlocked, refreshProgress, updateAfterResult } from "./app-state.js";
import { renderAppFrame, renderHomeScreen, renderLevelsScreen, renderPlayScreen, renderResultScreen } from "./views.js";

const ROUTES = ["/", "/levels", "/result"];

export function initApp(app) {
  const state = createAppState();

  function currentPath() {
    return location.pathname;
  }

  function clearTimer() {
    if (state.timerId) {
      window.clearInterval(state.timerId);
      state.timerId = 0;
    }
  }

  function stopGame() {
    clearTimer();
    state.session = null;
  }

  function navigate(path, stateSnapshot = {}) {
    history.pushState(stateSnapshot, "", path);
    render();
  }

  function isLevelUnlocked(level) {
    return levelUnlocked(state.progress, level);
  }

  function startGame(levelId) {
    const level = getLevelById(levelId);
    if (level.id !== PRACTICE_LEVEL.id && !isLevelUnlocked(level)) {
      navigate("/levels");
      return;
    }

    state.session = startSession(createSession(level, state.progress.settings.durationSec, state.progress.trickyLetters));
    clearTimer();
    state.timerId = window.setInterval(() => {
      const nextSession = tickSession(state.session, performance.now());
      const changed = nextSession !== state.session;
      state.session = nextSession;
      if (state.session?.status === "finished") {
        const finishedLevel = getLevelById(state.session.levelId);
        const result = summarizeSession(state.session, finishedLevel);
        updateAfterResult(state, result);
        clearTimer();
        navigate("/result");
        return;
      }
      if (changed) {
        render();
      }
    }, 250);

    navigate(`/play/${levelId}`);
  }

  function render() {
    refreshProgress(state);
    const path = currentPath();
    let content = "";

    if (path === "/") {
      stopGame();
      content = renderHomeScreen(state.progress);
    } else if (path === "/levels") {
      stopGame();
      content = renderLevelsScreen(state.progress, isLevelUnlocked);
    } else if (path.startsWith("/play/")) {
      const levelId = path.split("/play/")[1];
      const level = getLevelById(levelId);
      if (level.id !== PRACTICE_LEVEL.id && !isLevelUnlocked(level)) {
        navigate("/levels");
        return;
      }
      if (!state.session || state.session.levelId !== levelId) {
        startGame(levelId);
        return;
      }
      content = renderPlayScreen(state.progress, state.session, level);
    } else if (path === "/result") {
      stopGame();
      if (!state.resultSnapshot) {
        navigate("/");
        return;
      }
      content = renderResultScreen(state.resultSnapshot);
    } else if (!ROUTES.includes(path)) {
      history.replaceState({}, "", "/");
      content = renderHomeScreen(state.progress);
    }

    app.innerHTML = renderAppFrame(content, state.progress);
  }

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target) {
      return;
    }

    const action = target.dataset.action;
    if (action === "go-levels") {
      navigate("/levels");
    } else if (action === "back-home") {
      navigate("/");
    } else if (action === "play-practice") {
      startGame("practice");
    } else if (action === "play-level") {
      startGame(target.dataset.levelId);
    } else if (action === "replay-level") {
      startGame(target.dataset.levelId);
    } else if (action === "toggle-mute") {
      state.progress = updateProgress((current) => ({
        ...current,
        settings: {
          ...current.settings,
          muted: !current.settings.muted,
        },
      }));
      render();
    } else if (action === "quit-game") {
      const result = summarizeSession(state.session, getLevelById(state.session.levelId));
      updateAfterResult(state, result);
      navigate("/result");
    } else if (action === "set-duration") {
      state.progress = updateProgress((current) => ({
        ...current,
        settings: {
          ...current.settings,
          durationSec: Number(target.dataset.duration),
        },
      }));
      render();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!state.session || state.session.status !== "playing") {
      return;
    }

    if (event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    if (!/^[a-z]$/i.test(event.key)) {
      return;
    }

    event.preventDefault();
    const level = getLevelById(state.session.levelId);
    const nextSession = handleKeyPress(state.session, level, state.progress.trickyLetters, event.key);
    if (nextSession !== state.session) {
      playTone(nextSession.lastFeedback.type, state.progress.settings.muted);
    }
    state.session = nextSession;
    render();
  });

  window.addEventListener("popstate", render);

  saveProgress(state.progress);
  render();
}

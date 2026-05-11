export function playTone(type, muted) {
  if (muted) {
    return;
  }

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    return;
  }

  if (!window.__letterExpeditionAudio) {
    window.__letterExpeditionAudio = new AudioContextClass();
  }

  const audioContext = window.__letterExpeditionAudio;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = type === "correct" ? "triangle" : "square";
  oscillator.frequency.value = type === "correct" ? 540 : 220;
  gain.gain.value = 0.0001;
  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  const startAt = audioContext.currentTime;
  oscillator.start(startAt);
  gain.gain.exponentialRampToValueAtTime(0.18, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + (type === "correct" ? 0.16 : 0.12));
  oscillator.stop(startAt + (type === "correct" ? 0.18 : 0.14));
}

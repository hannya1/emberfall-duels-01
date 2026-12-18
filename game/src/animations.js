// Table feel: floating damage numbers, rising embers on the title and win
// screens, and small WebAudio notes for plays, hits and the win flourish.
// Everything is generated — no asset files, no network.

let audio = null;

function tone(freq, seconds, type = 'triangle', gain = 0.06, when = 0) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const start = audio.currentTime + when;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp).connect(audio.destination);
    osc.start(start);
    osc.stop(start + seconds);
  } catch { /* sound is decoration; silence is fine */ }
}

/** Short named sound effects for table events. */
export function playSound(name) {
  if (name === 'play') { tone(392, 0.12); tone(587, 0.16, 'triangle', 0.05, 0.06); }
  else if (name === 'hit') { tone(147, 0.18, 'sawtooth', 0.05); tone(98, 0.22, 'square', 0.03, 0.03); }
  else if (name === 'kindle') { tone(659, 0.12); tone(880, 0.18, 'triangle', 0.06, 0.07); tone(1318, 0.24, 'sine', 0.05, 0.14); }
  else if (name === 'burn') { tone(220, 0.2, 'sawtooth', 0.04); tone(330, 0.16, 'triangle', 0.04, 0.08); }
  else if (name === 'win') { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.07, i * 0.13)); }
  else if (name === 'lose') { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, 'sine', 0.06, i * 0.16)); }
  else if (name === 'deal') { tone(740, 0.05, 'sine', 0.025); }
}

/** A damage/heal number that floats up from a card or hero element. */
export function floatNumber(anchorEl, text, colour) {
  if (!anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float-num';
  el.textContent = text;
  el.style.color = colour;
  el.style.left = `${rect.left + rect.width / 2 - 18}px`;
  el.style.top = `${rect.top + 6}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

/** Shake an element that just took a hit. */
export function shake(el) {
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth; // restart the CSS animation
  el.classList.add('shake');
}

/** Rising ember particles behind a screen (title, win). */
export function emberField(container, count = 42) {
  for (let i = 0; i < count; i += 1) {
    const ember = document.createElement('div');
    ember.className = 'ember';
    const size = 3 + Math.random() * 7;
    ember.style.width = `${size}px`;
    ember.style.height = `${size}px`;
    ember.style.left = `${Math.random() * 100}%`;
    ember.style.bottom = `${Math.random() * 18}%`;
    ember.style.animationDuration = `${3.2 + Math.random() * 4.5}s`;
    ember.style.animationDelay = `${Math.random() * 4}s`;
    container.appendChild(ember);
  }
}

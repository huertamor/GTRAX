// GTRAX — Cipher Keypad Entry Gate (v3.0-beta.10 / ARC-091)
// Client-side deterrent ONLY — NOT server-side security.
// Rotate PASSCODE_SHA256 before sharing publicly:
//   printf '%s' 'YOUR_4_DIGIT_PIN' | shasum -a 256 | awk '{print $1}'

const PASSCODE_SHA256 = '5bedd317328c9ed79ecd3aecee74d37f97813cb4ce61ef3402eb388fb369fa86'; // Temporary 4-digit pilot placeholder — rotate before sharing
const SESSION_KEY = 'gtrax_pilot_unlocked_v1';
const PIN_LENGTH = 4;
const CYCLE_MS = 3000;

const SYMBOL_POOL = [
  '◈', '◇', '△', '▽', '⊗', '⊕', '⬡', '⬢', '⌖', '⌘',
  'Ψ', 'Φ', 'Λ', 'Δ', 'Ω', 'Ξ', 'Σ', 'Θ', 'Π', 'Γ',
  '◬', '◰', '◱', '⧗'
];

let _pin = '';
let _checking = false;
let _bound = false;
let _submitTimer = null;
let _cycleTimer = null;

function pickRandomSymbol() {
  return SYMBOL_POOL[Math.floor(Math.random() * SYMBOL_POOL.length)];
}

function shuffledTen() {
  const copy = SYMBOL_POOL.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, 10);
}

function applyCycleSymbols(animate = false) {
  const keys = document.querySelectorAll('#gt-passcode-gate .gt-key[data-digit]');
  if (!keys.length) return;
  const syms = shuffledTen();
  keys.forEach((btn, idx) => {
    const span = btn.querySelector('.gt-key-glyph');
    if (!span) return;
    if (animate) {
      span.classList.add('is-swapping');
      setTimeout(() => {
        span.textContent = syms[idx];
        span.classList.remove('is-swapping');
      }, 90);
    } else {
      span.textContent = syms[idx];
    }
  });
}

function startCycle() {
  stopCycle();
  applyCycleSymbols(false);
  _cycleTimer = setInterval(() => applyCycleSymbols(true), CYCLE_MS);
}

function stopCycle() {
  if (_cycleTimer) {
    clearInterval(_cycleTimer);
    _cycleTimer = null;
  }
}

function setDisplayGlyph(char = '') {
  const slot = document.getElementById('gt-cipher-display');
  if (!slot) return;
  slot.classList.remove('gt-glyph-pop');
  slot.textContent = char;
  if (char) {
    void slot.offsetWidth;
    slot.classList.add('gt-glyph-pop');
  }
}

async function sha256Hex(text) {
  const enc = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function isUnlocked() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1';
  } catch (_) {
    return false;
  }
}

function setUnlocked(val) {
  try {
    if (val) sessionStorage.setItem(SESSION_KEY, '1');
    else sessionStorage.removeItem(SESSION_KEY);
  } catch (_) {}
}

function unlockUI() {
  if (_submitTimer) { clearTimeout(_submitTimer); _submitTimer = null; }
  stopCycle();
  document.documentElement.classList.remove('gt-locked');
  document.body.classList.remove('gt-locked');
  const gate = document.getElementById('gt-passcode-gate');
  if (gate) gate.classList.add('hidden');
  _pin = '';
  setDisplayGlyph('');
  setTimeout(() => window.dispatchEvent(new Event('resize')), 80);
}

export function lockGate() {
  if (_submitTimer) { clearTimeout(_submitTimer); _submitTimer = null; }
  setUnlocked(false);
  _pin = '';
  document.documentElement.classList.add('gt-locked');
  document.body.classList.add('gt-locked');
  const gate = ensureGate();
  gate.classList.remove('hidden');
  setDisplayGlyph('');
  startCycle();
}

async function submitPin() {
  if (_checking || _pin.length < PIN_LENGTH) return;
  _checking = true;
  try {
    const hash = await sha256Hex(_pin);
    if (hash === PASSCODE_SHA256) {
      setUnlocked(true);
      unlockUI();
    } else {
      const card = document.getElementById('gt-gate-card');
      if (card) {
        card.classList.remove('gt-gate-shake');
        void card.offsetWidth;
        card.classList.add('gt-gate-shake');
      }
      _pin = '';
      setDisplayGlyph('');
    }
  } catch (_) {
    _pin = '';
    setDisplayGlyph('');
  } finally {
    _checking = false;
  }
}

function pushDigit(d) {
  if (_checking || _pin.length >= PIN_LENGTH) return;
  _pin += d;
  setDisplayGlyph(pickRandomSymbol());
  if (_pin.length === PIN_LENGTH) {
    if (_submitTimer) clearTimeout(_submitTimer);
    _submitTimer = setTimeout(() => {
      _submitTimer = null;
      submitPin();
    }, 120);
  }
}

function backspacePin() {
  if (_checking || !_pin.length) return;
  if (_submitTimer) { clearTimeout(_submitTimer); _submitTimer = null; }
  _pin = _pin.slice(0, -1);
  setDisplayGlyph(_pin.length ? pickRandomSymbol() : '');
}

function clearPin() {
  if (_checking) return;
  if (_submitTimer) { clearTimeout(_submitTimer); _submitTimer = null; }
  _pin = '';
  setDisplayGlyph('');
}

function ensureGate() {
  let gate = document.getElementById('gt-passcode-gate');
  if (gate) return gate;
  gate = document.createElement('div');
  gate.id = 'gt-passcode-gate';
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.innerHTML = `
    <div id="gt-gate-card" class="gt-gate-card">
      <div id="gt-cipher-display" class="gt-cipher-display" aria-hidden="true"></div>
      <div class="gt-keypad" role="group">
        <button type="button" class="gt-key" data-digit="1" aria-label="1"><span class="gt-key-glyph"></span></button>
        <button type="button" class="gt-key" data-digit="2" aria-label="2"><span class="gt-key-glyph"></span></button>
        <button type="button" class="gt-key" data-digit="3" aria-label="3"><span class="gt-key-glyph"></span></button>
        <button type="button" class="gt-key" data-digit="4" aria-label="4"><span class="gt-key-glyph"></span></button>
        <button type="button" class="gt-key" data-digit="5" aria-label="5"><span class="gt-key-glyph"></span></button>
        <button type="button" class="gt-key" data-digit="6" aria-label="6"><span class="gt-key-glyph"></span></button>
        <button type="button" class="gt-key" data-digit="7" aria-label="7"><span class="gt-key-glyph"></span></button>
        <button type="button" class="gt-key" data-digit="8" aria-label="8"><span class="gt-key-glyph"></span></button>
        <button type="button" class="gt-key" data-digit="9" aria-label="9"><span class="gt-key-glyph"></span></button>
        <button type="button" class="gt-key gt-key-action" data-action="clr" aria-label="clear">&#8634;</button>
        <button type="button" class="gt-key" data-digit="0" aria-label="0"><span class="gt-key-glyph"></span></button>
        <button type="button" class="gt-key gt-key-action" data-action="back" aria-label="back">&#9003;</button>
      </div>
    </div>
  `;
  document.body.appendChild(gate);

  gate.querySelectorAll('[data-digit]').forEach(btn => {
    btn.addEventListener('click', () => pushDigit(btn.dataset.digit));
  });
  gate.querySelector('[data-action="clr"]')?.addEventListener('click', clearPin);
  gate.querySelector('[data-action="back"]')?.addEventListener('click', backspacePin);
  return gate;
}

export function initPasscodeGate() {
  if (_bound) return;
  _bound = true;

  document.getElementById('btn-footer-lock')?.addEventListener('click', lockGate);

  if (isUnlocked()) {
    unlockUI();
  } else {
    lockGate();
  }

  document.addEventListener('keydown', e => {
    if (!document.documentElement.classList.contains('gt-locked')) return;
    if (e.key >= '0' && e.key <= '9') {
      e.preventDefault();
      pushDigit(e.key);
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      backspacePin();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      clearPin();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      submitPin();
    }
  });
}

window.__gtraxLockGate = lockGate;
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPasscodeGate);
} else {
  initPasscodeGate();
}

// GTRAX — Pilot Keypad Entry Passcode Gate (v3.0-beta.9 / ARC-090)
// Client-side deterrent ONLY — NOT server-side security.
// Static HTML/JSON on GitHub Pages remains publicly readable to anyone inspecting network/source.
// Rotate PASSCODE_SHA256 before sharing publicly:
//   printf '%s' 'YOUR_4_DIGIT_PIN' | shasum -a 256 | awk '{print $1}'

const PASSCODE_SHA256 = '5bedd317328c9ed79ecd3aecee74d37f97813cb4ce61ef3402eb388fb369fa86'; // Temporary 4-digit pilot placeholder — rotate before sharing
const SESSION_KEY = 'gtrax_pilot_unlocked_v1';
const PIN_LENGTH = 4;

let _pin = '';
let _checking = false;
let _bound = false;
let _submitTimer = null;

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

function updateDots(statusText = '', isError = false) {
  const slots = document.querySelectorAll('#gt-passcode-gate .gt-pin-slot');
  slots.forEach((slot, idx) => {
    slot.classList.toggle('filled', idx < _pin.length);
  });
  const statusEl = document.getElementById('gt-gate-status');
  if (statusEl) {
    statusEl.textContent = statusText;
    statusEl.classList.toggle('is-error', isError);
  }
}

function unlockUI() {
  if (_submitTimer) { clearTimeout(_submitTimer); _submitTimer = null; }
  document.documentElement.classList.remove('gt-locked');
  document.body.classList.remove('gt-locked');
  const gate = document.getElementById('gt-passcode-gate');
  if (gate) gate.classList.add('hidden');
  _pin = '';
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
  updateDots('Enter 4-digit passcode', false);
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
      updateDots('Incorrect passcode', true);
      setTimeout(() => {
        _pin = '';
        updateDots('Enter 4-digit passcode', false);
      }, 500);
    }
  } catch (_) {
    updateDots('Verification unavailable in this browser', true);
  } finally {
    _checking = false;
  }
}

function pushDigit(d) {
  if (_checking || _pin.length >= PIN_LENGTH) return;
  _pin += d;
  updateDots(_pin.length === PIN_LENGTH ? 'Verifying…' : 'Enter 4-digit passcode', false);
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
  updateDots('Enter 4-digit passcode', false);
}

function clearPin() {
  if (_checking) return;
  if (_submitTimer) { clearTimeout(_submitTimer); _submitTimer = null; }
  _pin = '';
  updateDots('Cleared — enter 4-digit passcode', false);
}

function ensureGate() {
  let gate = document.getElementById('gt-passcode-gate');
  if (gate) return gate;
  gate = document.createElement('div');
  gate.id = 'gt-passcode-gate';
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.setAttribute('aria-label', 'GTRAX Access Gate');
  gate.innerHTML = `
    <div id="gt-gate-card" class="gt-gate-card">
      <div class="gt-gate-header">
        <div class="gt-gate-kicker">GTRAX // ACCESS GATE</div>
        <div class="gt-gate-sub">Pilot access lock &mdash; client-side deterrent only</div>
      </div>

      <div class="gt-pin-row" aria-label="Passcode progress">
        <span class="gt-pin-slot"></span>
        <span class="gt-pin-slot"></span>
        <span class="gt-pin-slot"></span>
        <span class="gt-pin-slot"></span>
      </div>

      <div id="gt-gate-status" class="gt-gate-status" aria-live="polite">Enter 4-digit passcode</div>

      <div class="gt-keypad" role="group" aria-label="Numeric keypad">
        <button type="button" class="gt-key" data-digit="1">1</button>
        <button type="button" class="gt-key" data-digit="2">2</button>
        <button type="button" class="gt-key" data-digit="3">3</button>
        <button type="button" class="gt-key" data-digit="4">4</button>
        <button type="button" class="gt-key" data-digit="5">5</button>
        <button type="button" class="gt-key" data-digit="6">6</button>
        <button type="button" class="gt-key" data-digit="7">7</button>
        <button type="button" class="gt-key" data-digit="8">8</button>
        <button type="button" class="gt-key" data-digit="9">9</button>
        <button type="button" class="gt-key gt-key-action" data-action="clr" aria-label="Clear passcode">CLR</button>
        <button type="button" class="gt-key" data-digit="0">0</button>
        <button type="button" class="gt-key gt-key-action" data-action="back" aria-label="Delete last digit">&#9003;</button>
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

/**
 * SecureVault application controller.
 * Handles state, routing, views and every user interaction.
 * All cryptography lives in js/crypto.js and vault logic in js/vault.js.
 */
import * as C from './crypto.js';
import * as V from './vault.js';

const APP_VERSION = '1.1.0';

/* ------------------------------------------------------------------ */
/* Icons (inline SVG, stroke = currentColor)                           */
/* ------------------------------------------------------------------ */

const ICONS = {
  dashboard:
    '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M10.9 12.1L19.5 3.5M17 6l2.5 2.5M14 9l2.5 2.5"/>',
  star: '<path d="M12 3.2l2.7 5.5 6 .9-4.35 4.25 1.03 6L12 17.7l-5.38 2.9 1.03-6L3.3 9.6l6-.9L12 3.2z"/>',
  folder:
    '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.6l2 2.2h7.4A2.5 2.5 0 0 1 21 9.7v7.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-10z"/>',
  sparkles:
    '<path d="M11 3.5l1.7 4.4 4.4 1.7-4.4 1.7L11 15.7 9.3 11.3 4.9 9.6l4.4-1.7L11 3.5z"/><path d="M18.5 14.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z"/>',
  shield:
    '<path d="M12 3l7.5 2.8v5.5c0 4.6-3.1 8.2-7.5 9.7-4.4-1.5-7.5-5.1-7.5-9.7V5.8L12 3z"/>',
  'shield-check':
    '<path d="M12 3l7.5 2.8v5.5c0 4.6-3.1 8.2-7.5 9.7-4.4-1.5-7.5-5.1-7.5-9.7V5.8L12 3z"/><path d="M8.8 11.9l2.2 2.2 4.3-4.6"/>',
  'shield-alert':
    '<path d="M12 3l7.5 2.8v5.5c0 4.6-3.1 8.2-7.5 9.7-4.4-1.5-7.5-5.1-7.5-9.7V5.8L12 3z"/><path d="M12 8v4.5M12 15.6h.01"/>',
  note: '<path d="M6 3h8l5 5v13H6V3z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.08a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.08a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9.2a3 3 0 0 1 5.8.9c0 2-3 2.4-3 4"/><path d="M12 17h.01"/>',
  lock: '<rect x="4" y="10.5" width="16" height="10.5" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off':
    '<path d="M3 3l18 18"/><path d="M10.6 5.7A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.2 4.1M6.4 6.7C3.8 8.4 2.5 12 2.5 12S6 18.5 12 18.5c1.4 0 2.7-.35 3.9-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V5.5A2 2 0 0 0 13.5 3.5h-8A2 2 0 0 0 3.5 5.5v8a2 2 0 0 0 2 2h3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4l10.6-10.6a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.6 6.4l3 3"/>',
  trash:
    '<path d="M4 7h16M9.5 7V4h5v3M6.5 7l.9 13h9.2l.9-13"/><path d="M10 11v6M14 11v6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5z"/>',
  refresh:
    '<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',
  upload: '<path d="M12 16V5M7 9l5-5 5 5M4 20h16"/>',
  alert: '<path d="M12 3.5l9.3 16.5H2.7L12 3.5z"/><path d="M12 9.5v4.5M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.2 2"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  'chevron-right': '<path d="M9 6l6 6-6 6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 6.5"/>',
};

function icon(name, extraClass = '') {
  return `<svg class="icon ${extraClass}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
}

/* ------------------------------------------------------------------ */
/* State and small helpers                                             */
/* ------------------------------------------------------------------ */

const NAV_ITEMS = [
  { route: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { route: 'passwords', label: 'All Passwords', icon: 'key', badge: 'passwords' },
  { route: 'favorites', label: 'Favourites', icon: 'star', badge: 'favorites' },
  { route: 'categories', label: 'Categories', icon: 'folder' },
  { route: 'generator', label: 'Password Generator', icon: 'sparkles' },
  { route: 'security', label: 'Security Check', icon: 'shield-check', badge: 'security' },
  { route: 'notes', label: 'Secure Notes', icon: 'note', badge: 'notes' },
  { route: 'settings', label: 'Settings', icon: 'settings' },
  { route: 'help', label: 'Help & Support', icon: 'help' },
];

const state = {
  key: null,
  data: null,
  blob: null,
  settings: { ...V.DEFAULT_SETTINGS },
  route: 'dashboard',
  vaultFilter: { query: '', category: 'All' },
  notesFilter: { query: '', category: 'All' },
  generator: { ...C.DEFAULT_GENERATOR_OPTIONS, count: 3, results: [], error: '' },
  revealed: new Set(),
};

const revealTimers = new Map();
const clipboardTimers = { clear: null };
// True while the Android file picker is open for a backup export.
let nativeBackupPending = false;

let activeModal = null;
let lastActivityAt = Date.now();
let idleTimer = null;

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function initialOf(name) {
  const match = String(name || '').trim().match(/[a-z0-9]/i);
  return match ? match[0].toUpperCase() : '?';
}

function truncate(text, max) {
  const value = String(text || '');
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function timeAgo(iso) {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return 'unknown time';
  const diff = Math.max(0, Date.now() - time);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return formatDate(iso);
}

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url || '';
  }
}

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function nextPaint() {
  return new Promise((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve, 0));
  });
}

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */

function toast(message, type = 'info') {
  const root = document.getElementById('toasts');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  if (type === 'error') el.setAttribute('role', 'alert');
  const iconName = type === 'error' ? 'alert' : type === 'success' ? 'check' : 'info';
  el.innerHTML = `${icon(iconName)}<span class="toast-text"></span><button type="button" class="toast-close" aria-label="Dismiss notification">${icon('x')}</button>`;
  el.querySelector('.toast-text').textContent = message;
  const remove = () => {
    if (!el.isConnected || el.classList.contains('leaving')) return;
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 220);
  };
  el.querySelector('.toast-close').addEventListener('click', remove);
  root.appendChild(el);
  while (root.children.length > 4) root.firstElementChild.remove();
  setTimeout(remove, type === 'error' ? 6500 : 4000);
}

/* ------------------------------------------------------------------ */
/* Modals and confirm dialogs                                          */
/* ------------------------------------------------------------------ */

function openModal({ title, subtitle = '', html, size = 'md', dismissible = true, onMount = null, onClose = null }) {
  if (activeModal) activeModal.close('replaced');
  const root = document.getElementById('modal-root');
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `<div class="modal modal-${size}" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">
      <header class="modal-head">
        <div class="modal-head-text">
          <h2 id="modal-title">${esc(title)}</h2>
          ${subtitle ? `<p class="modal-sub">${esc(subtitle)}</p>` : ''}
        </div>
        ${dismissible ? `<button type="button" class="icon-btn" data-modal-close aria-label="Close dialog" title="Close">${icon('x')}</button>` : ''}
      </header>
      <div class="modal-body">${html}</div>
    </div>`;
  root.appendChild(overlay);
  const modalEl = overlay.querySelector('.modal');
  const bodyEl = overlay.querySelector('.modal-body');
  const lastFocus = document.activeElement;

  const instance = {
    overlay,
    modal: modalEl,
    body: bodyEl,
    lastFocus,
    closed: false,
    onClose,
    close(reason = 'close') {
      if (instance.closed) return;
      instance.closed = true;
      overlay.remove();
      if (activeModal === instance) activeModal = null;
      if (typeof instance.onClose === 'function') instance.onClose(reason);
      if (lastFocus && typeof lastFocus.focus === 'function' && document.contains(lastFocus)) {
        lastFocus.focus({ preventScroll: true });
      }
    },
  };
  activeModal = instance;

  overlay.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (dismissible) {
        event.preventDefault();
        event.stopPropagation();
        instance.close('escape');
      }
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...modalEl.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])',
    )].filter((el) => el.offsetParent !== null);
    if (focusable.length === 0) {
      event.preventDefault();
      modalEl.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const current = document.activeElement;
    if (event.shiftKey && (current === first || !modalEl.contains(current))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (current === last || !modalEl.contains(current))) {
      event.preventDefault();
      first.focus();
    }
  });
  overlay.addEventListener('mousedown', (event) => {
    if (event.target === overlay && dismissible) instance.close('backdrop');
  });
  const closeBtn = overlay.querySelector('[data-modal-close]');
  if (closeBtn) closeBtn.addEventListener('click', () => instance.close('button'));

  requestAnimationFrame(() => {
    const target = modalEl.querySelector('[autofocus]')
      || modalEl.querySelector('input:not([type="hidden"]):not([disabled]), select, textarea, button');
    (target || modalEl).focus({ preventScroll: true });
  });

  if (onMount) onMount(bodyEl, instance);
  return instance;
}

function closeModal() {
  if (activeModal) activeModal.close('external');
}

function confirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = true,
  iconName = 'alert',
  requireText = null,
}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      modal.close('done');
      resolve(value);
    };
    const html = `<div class="confirm-body">
        <div class="confirm-icon ${danger ? 'tone-danger' : 'tone-info'}">${icon(iconName)}</div>
        <p class="confirm-message">${esc(message)}</p>
        ${requireText ? `<div class="field">
          <label for="confirm-text">Type <strong>${esc(requireText)}</strong> to confirm</label>
          <input id="confirm-text" type="text" autocomplete="off" spellcheck="false" placeholder="${esc(requireText)}">
        </div>` : ''}
        <div class="form-actions">
          <button type="button" class="btn ghost" data-confirm="cancel">${esc(cancelLabel)}</button>
          <button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-confirm="ok" ${requireText ? 'disabled' : ''}>${esc(confirmLabel)}</button>
        </div>
      </div>`;
    const modal = openModal({
      title,
      html,
      size: 'sm',
      onClose: () => {
        if (!settled) {
          settled = true;
          resolve(false);
        }
      },
      onMount(body) {
        const okBtn = body.querySelector('[data-confirm="ok"]');
        const cancelBtn = body.querySelector('[data-confirm="cancel"]');
        cancelBtn.addEventListener('click', () => finish(false));
        okBtn.addEventListener('click', () => finish(true));
        const input = body.querySelector('#confirm-text');
        if (input) {
          input.addEventListener('input', () => {
            okBtn.disabled = input.value.trim() !== requireText;
          });
          input.addEventListener('keydown', (event) => {
            if (event.key === 'Enter' && !okBtn.disabled) {
              event.preventDefault();
              finish(true);
            }
          });
          requestAnimationFrame(() => input.focus({ preventScroll: true }));
        } else {
          requestAnimationFrame(() => cancelBtn.focus({ preventScroll: true }));
        }
      },
    });
  });
}

/* ------------------------------------------------------------------ */
/* Form helpers                                                        */
/* ------------------------------------------------------------------ */

function hideFormErrors(form) {
  if (!form) return;
  form.querySelectorAll('.field-error').forEach((el) => {
    el.hidden = true;
    el.textContent = '';
  });
}

function showFormErrors(form, errors) {
  let firstField = null;
  for (const [key, message] of Object.entries(errors)) {
    const slot = form.querySelector(`[data-error="${key}"]`);
    if (slot) {
      slot.textContent = message;
      slot.hidden = false;
      const more = slot.closest('details');
      if (more) more.open = true;
    }
    if (!firstField && key !== 'form' && form.elements[key]) firstField = form.elements[key];
  }
  const focusTarget = firstField || form.querySelector('[data-error="form"]');
  if (focusTarget && typeof focusTarget.focus === 'function') {
    try {
      focusTarget.focus({ preventScroll: false });
    } catch {
      /* ignore focus errors */
    }
  }
}

function setLoading(button, loading, text = 'Working…') {
  if (!button) return;
  if (loading) {
    if (!button.dataset.original) button.dataset.original = button.innerHTML;
    button.disabled = true;
    button.classList.add('is-loading');
    button.innerHTML = `<span class="spinner" aria-hidden="true"></span>${esc(text)}`;
  } else {
    button.disabled = false;
    button.classList.remove('is-loading');
    if (button.dataset.original) {
      button.innerHTML = button.dataset.original;
      delete button.dataset.original;
    }
  }
}

function passwordMeterHtml(password) {
  if (!password) return '';
  const result = C.analyzePassword(password);
  const tone = result.score <= 1 ? 'weak' : 'strong';
  return `<div class="meter-bar"><span class="tone-bg-${tone}" style="width:${Math.max(5, result.percent)}%"></span></div>
    <span class="meter-text"><strong class="tone-text-${tone}">${result.label}</strong> · about ${result.bits} bits (estimated)</span>`;
}

function strengthBadge(password) {
  const result = C.analyzePassword(password);
  return `<span class="strength-badge tone-${result.tone}"><span class="strength-dot"></span>${result.label}</span>`;
}

/* ------------------------------------------------------------------ */
/* Clipboard                                                           */
/* ------------------------------------------------------------------ */

function legacyCopy(text) {
  let area = null;
  try {
    area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area?.remove();
  }
}

function scheduleClipboardClear(text, seconds) {
  if (clipboardTimers.clear) clearTimeout(clipboardTimers.clear);
  clipboardTimers.clear = null;
  if (!seconds) return;
  clipboardTimers.clear = setTimeout(async () => {
    clipboardTimers.clear = null;
    const native = globalThis.SecureVaultAndroid;
    if (native && typeof native.clearClipboardIf === 'function') {
      try {
        native.clearClipboardIf(text);
        return;
      } catch {
        /* Fall through to the browser clipboard API. */
      }
    }
    try {
      if (typeof navigator.clipboard?.readText === 'function') {
        const current = await navigator.clipboard.readText();
        if (current === text) await navigator.clipboard.writeText('');
      }
    } catch {
      /* The browser did not allow clipboard access. Nothing else to do. */
    }
  }, seconds * 1000);
}

async function copyText(text, label) {
  let ok = false;
  const native = globalThis.SecureVaultAndroid;
  if (native && typeof native.copyText === 'function') {
    try {
      native.copyText(text);
      ok = true;
    } catch {
      ok = false;
    }
  }
  if (!ok) {
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = legacyCopy(text);
    }
  }
  if (!ok) {
    toast('Could not copy automatically. Select the text and copy it manually.', 'error');
    return;
  }
  const seconds = state.settings.clipboardSeconds;
  scheduleClipboardClear(text, seconds);
  toast(
    seconds
      ? `${label} copied. It will be cleared in ${seconds} seconds, if your browser allows.`
      : `${label} copied.`,
    'success',
  );
}

/* ------------------------------------------------------------------ */
/* Settings, theme and idle lock                                       */
/* ------------------------------------------------------------------ */

function loadSettings() {
  let raw = null;
  try {
    raw = JSON.parse(readStorage(V.SETTINGS_KEY) || 'null');
  } catch {
    raw = null;
  }
  state.settings = V.sanitizeSettings(raw);
}

function saveSettings() {
  try {
    localStorage.setItem(V.SETTINGS_KEY, JSON.stringify(state.settings));
  } catch {
    toast('Could not save that setting. Browser storage is blocked or full.', 'error');
  }
}

function applyTheme() {
  const theme = state.settings.theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'light' ? '#f3f5fc' : '#070b1a');
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    const next = theme === 'dark' ? 'light' : 'dark';
    btn.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
    btn.setAttribute('aria-label', `Switch to ${next} theme`);
    btn.title = `Switch to ${next} theme`;
  }
}

function setTheme(theme) {
  state.settings.theme = theme === 'light' ? 'light' : 'dark';
  saveSettings();
  applyTheme();
  if (state.data && state.route === 'settings') renderRoute({ preserveScroll: true });
}

function noteActivity() {
  lastActivityAt = Date.now();
  if (state.key) idleTimer.reset();
}

function resetIdleTimer() {
  lastActivityAt = Date.now();
  if (!idleTimer) return;
  if (state.settings.autoLockSeconds > 0) idleTimer.reset();
  else idleTimer.stop();
}

/* ------------------------------------------------------------------ */
/* Vault persistence                                                   */
/* ------------------------------------------------------------------ */

async function saveVaultData(nextData) {
  const now = new Date().toISOString();
  const data = { ...nextData, updatedAt: now };
  const encrypted = await C.encryptJson(state.key, data);
  const blob = {
    ...state.blob,
    cipher: { name: 'AES-GCM', keyBits: 256, iv: encrypted.iv },
    ciphertext: encrypted.ciphertext,
    updatedAt: now,
  };
  try {
    localStorage.setItem(V.STORAGE_KEY, JSON.stringify(blob));
  } catch {
    throw new Error('STORAGE_FULL');
  }
  state.data = data;
  state.blob = blob;
}

async function applyMutation(result, successMessage) {
  if (!result.ok) {
    toast(result.errors?.form || 'That change could not be made.', 'error');
    renderRoute({ preserveScroll: true });
    return false;
  }
  try {
    await saveVaultData(result.data);
  } catch {
    toast('Could not save your change. Browser storage may be full or blocked.', 'error');
    return false;
  }
  renderRoute({ preserveScroll: true });
  if (successMessage) toast(successMessage, 'success');
  return true;
}

/* ------------------------------------------------------------------ */
/* Lock screen                                                         */
/* ------------------------------------------------------------------ */

let wakeLockStage = null;

function bindLockStage() {
  const screen = document.getElementById('lock-screen');
  const stage = document.getElementById('lock-stage');
  if (!screen || !stage) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let frame = 0;
  let px = 0;
  let py = 0;
  let targetX = 0;
  let targetY = 0;

  const animate = () => {
    if (screen.hidden) {
      frame = 0;
      px = 0;
      py = 0;
      targetX = 0;
      targetY = 0;
      stage.style.setProperty('--tx', '0px');
      stage.style.setProperty('--ty', '0px');
      return;
    }
    px += (targetX - px) * 0.05;
    py += (targetY - py) * 0.05;
    stage.style.setProperty('--tx', `${(px * -16).toFixed(2)}px`);
    stage.style.setProperty('--ty', `${(py * -12).toFixed(2)}px`);
    frame = requestAnimationFrame(animate);
  };

  const wake = () => {
    if (!frame && !screen.hidden) frame = requestAnimationFrame(animate);
  };

  window.addEventListener('pointermove', (event) => {
    if (screen.hidden) return;
    targetX = (event.clientX / window.innerWidth) * 2 - 1;
    targetY = (event.clientY / window.innerHeight) * 2 - 1;
    wake();
  }, { passive: true });

  wakeLockStage = wake;
}

function showLock(mode, { corrupt = false, notice = '' } = {}) {
  closeModal();
  if (idleTimer) idleTimer.stop();
  state.key = null;
  state.data = null;
  state.revealed.clear();
  clearRevealTimers();
  if (corrupt) state.blob = null;

  closeSidebar();
  document.getElementById('app-shell').hidden = true;
  const screen = document.getElementById('lock-screen');
  screen.hidden = false;
  if (wakeLockStage) wakeLockStage();
  document.getElementById('lock-loading').hidden = true;
  document.getElementById('lock-fatal').hidden = true;
  document.getElementById('lock-create').hidden = mode !== 'create';
  document.getElementById('lock-unlock').hidden = mode !== 'unlock';

  const noticeEl = document.getElementById('lock-notice');
  noticeEl.hidden = !notice;
  noticeEl.textContent = notice;

  const unlockForm = document.getElementById('unlock-form');
  const createForm = document.getElementById('create-form');
  hideFormErrors(unlockForm);
  hideFormErrors(createForm);
  // Hide the master-password fields again each time the lock screen is shown.
  for (const [inputId, label] of [
    ['create-password', 'Show password'],
    ['create-confirm', 'Show confirmation'],
    ['unlock-password', 'Show password'],
  ]) {
    const field = document.getElementById(inputId);
    if (field) field.type = 'password';
    const toggle = document.querySelector(`[data-pw-toggle="${inputId}"]`);
    if (toggle) {
      toggle.innerHTML = icon('eye');
      toggle.setAttribute('aria-label', label);
      toggle.title = 'Show password';
    }
  }
  const unlockInput = unlockForm.elements.password;
  const unlockSubmit = document.getElementById('unlock-submit');
  unlockInput.disabled = corrupt;
  unlockSubmit.disabled = corrupt;

  const resetBtn = document.getElementById('lock-reset');
  resetBtn.hidden = !corrupt;
  if (corrupt) {
    showFormErrors(unlockForm, { form: 'The saved vault in this browser is damaged and cannot be opened. Clear the data to start again, then import a backup.' });
  }

  const forgotBtn = document.getElementById('forgot-link');
  forgotBtn.setAttribute('aria-expanded', 'false');
  document.getElementById('forgot-info').hidden = true;

  const focusTarget = mode === 'create' ? document.getElementById('create-password') : unlockInput;
  requestAnimationFrame(() => {
    if (!focusTarget.disabled) focusTarget.focus({ preventScroll: true });
    else resetBtn.focus({ preventScroll: true });
  });
}

function lock(reason = 'manual') {
  if (!state.key && !state.data) return;
  showLock('unlock', {
    notice: reason === 'idle'
      ? 'Vault locked after a period without activity. Enter your master password to continue.'
      : 'Vault locked. Enter your master password to continue.',
  });
}

function enterApp() {
  document.getElementById('lock-screen').hidden = true;
  document.getElementById('app-shell').hidden = false;
  state.vaultFilter = { query: '', category: 'All' };
  state.notesFilter = { query: '', category: 'All' };
  state.revealed.clear();
  state.generator = { ...C.DEFAULT_GENERATOR_OPTIONS, count: 3, results: [], error: '' };
  resetIdleTimer();
  renderRoute();
}

function updateCreateMeter() {
  const input = document.getElementById('create-password');
  const meter = document.getElementById('create-strength');
  if (!input || !meter) return;
  meter.innerHTML = passwordMeterHtml(input.value);
}

async function handleCreate(event) {
  event.preventDefault();
  const form = event.currentTarget;
  hideFormErrors(form);
  const password = form.elements.password.value;
  const confirm = form.elements.confirm.value;
  const ack = form.elements.ack.checked;
  const errors = {};
  if (!password) errors.password = 'Choose a master password.';
  else if (password.length < V.MASTER_PASSWORD_MIN_LENGTH) errors.password = `Use at least ${V.MASTER_PASSWORD_MIN_LENGTH} characters.`;
  else if (password.length > 256) errors.password = 'Use 256 characters or fewer.';
  if (!errors.password) {
    if (!confirm) errors.confirm = 'Type your master password again.';
    else if (confirm !== password) errors.confirm = 'The two passwords do not match.';
  }
  if (!ack) errors.ack = 'Confirm that you understand the password cannot be recovered.';
  if (Object.keys(errors).length > 0) {
    showFormErrors(form, errors);
    return;
  }
  const submit = document.getElementById('create-submit');
  setLoading(submit, true, 'Creating vault…');
  try {
    await nextPaint();
    const data = V.createEmptyVault();
    let created;
    try {
      created = await C.createVaultBlob(password, data);
    } catch (error) {
      showFormErrors(form, { form: error instanceof C.VaultError ? error.message : 'Could not create the vault.' });
      return;
    }
    try {
      localStorage.setItem(V.STORAGE_KEY, JSON.stringify(created.blob));
    } catch {
      showFormErrors(form, { form: 'Could not save the vault. Browser storage is full or blocked.' });
      return;
    }
    state.blob = created.blob;
    state.key = created.key;
    state.data = V.sanitizeVault(data);
    // A new vault has no backup yet. An old date belongs to the previous vault,
    // so clear it or the reminder would stay hidden for 30 days.
    state.settings.lastBackupAt = null;
    saveSettings();
    form.reset();
    updateCreateMeter();
    enterApp();
          toast('Vault created. Now add your first password.', 'success');
  } finally {
    setLoading(submit, false);
  }
}

async function handleUnlock(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!state.blob) return;
  hideFormErrors(form);
  const password = form.elements.password.value;
  if (!password) {
    showFormErrors(form, { password: 'Enter your master password.' });
    return;
  }
  const submit = document.getElementById('unlock-submit');
  setLoading(submit, true, 'Unlocking…');
  try {
    await nextPaint();
    let opened;
    try {
      opened = await C.unlockVaultBlob(password, state.blob);
    } catch (error) {
      const message = error instanceof C.VaultError && error.code === 'WRONG_PASSWORD'
        ? 'Wrong master password. Try again.'
        : error instanceof C.VaultError
          ? error.message
          : 'Could not unlock the vault.';
      showFormErrors(form, { password: message });
      form.elements.password.select?.();
      return;
    }
    state.key = opened.key;
    state.data = V.sanitizeVault(opened.data);
    form.reset();
    document.getElementById('lock-notice').hidden = true;
    enterApp();
    toast('Vault unlocked.', 'success');
  } finally {
    setLoading(submit, false);
  }
}

async function clearDamagedVault() {
  const ok = await confirmDialog({
    title: 'Clear damaged vault data?',
    message: 'This deletes the unreadable vault data from this browser. After that you can create a new vault and import a backup.',
    confirmLabel: 'Clear data',
    requireText: 'DELETE',
    iconName: 'trash',
  });
  if (!ok) return;
  try {
    localStorage.removeItem(V.STORAGE_KEY);
  } catch {
    /* storage is blocked; nothing else to do */
  }
  state.blob = null;
  showLock('create', { notice: 'Damaged vault data cleared. Create a new vault to start again.' });
  toast('Damaged vault data cleared.', 'success');
}

/* ------------------------------------------------------------------ */
/* Routing                                                             */
/* ------------------------------------------------------------------ */

const VIEWS = {
  dashboard: dashboardView,
  passwords: () => vaultView(false),
  favorites: () => vaultView(true),
  categories: categoriesView,
  generator: generatorView,
  security: securityView,
  notes: notesView,
  settings: settingsView,
  help: helpView,
};

function currentRoute() {
  const name = location.hash.replace(/^#\/?/, '').split('?')[0];
  return Object.prototype.hasOwnProperty.call(VIEWS, name) ? name : 'dashboard';
}

function clearRevealTimers() {
  for (const timer of revealTimers.values()) clearTimeout(timer);
  revealTimers.clear();
}

function renderRoute({ preserveScroll = false } = {}) {
  if (!state.data) return;
  const scrollY = window.scrollY;
  state.route = currentRoute();
  state.revealed.clear();
  clearRevealTimers();
  closeSidebar();

  document.querySelectorAll('#nav .nav-item').forEach((link) => {
    const active = link.dataset.route === state.route;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  const view = document.getElementById('view');
  view.innerHTML = VIEWS[state.route]();
  window.scrollTo(0, preserveScroll ? scrollY : 0);
  if (state.route === 'generator' && state.generator.results.length === 0 && !state.generator.error) {
    regeneratePasswords();
  } else if (state.route === 'generator') {
    updateGeneratorOutput();
  }
  updateNavCounts();
}

function updateNavCounts() {
  if (!state.data) return;
  const report = V.analyzeVault(state.data);
  const values = {
    passwords: state.data.items.length,
    favorites: report.favorites,
    notes: state.data.notes.length,
    security: report.weakCount + report.reusedCount + report.outdated.length + report.duplicates.length + report.missing.length,
  };
  document.querySelectorAll('#nav [data-badge]').forEach((el) => {
    const value = values[el.dataset.badge] || 0;
    el.hidden = value === 0;
    el.textContent = value ? String(value) : '';
    el.classList.toggle('warn', el.dataset.badge === 'security');
  });
}

function renderNav() {
  const nav = document.getElementById('nav');
  nav.innerHTML = NAV_ITEMS.map((item) => `<a class="nav-item" href="#/${item.route}" data-route="${item.route}">
      ${icon(item.icon)}<span class="nav-label">${esc(item.label)}</span>
      ${item.badge ? `<span class="nav-badge" data-badge="${item.badge}" hidden></span>` : ''}
    </a>`).join('');
}

function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebar-scrim').hidden = false;
  document.getElementById('menu-btn').setAttribute('aria-expanded', 'true');
  document.getElementById('sidebar-close').focus();
}

function closeSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  sidebar.classList.remove('open');
  document.getElementById('sidebar-scrim').hidden = true;
  document.getElementById('menu-btn').setAttribute('aria-expanded', 'false');
}

/* ------------------------------------------------------------------ */
/* Shared view pieces                                                  */
/* ------------------------------------------------------------------ */

function pageHead(title, subtitle, actions = '') {
  return `<header class="view-head">
      <div><h1>${esc(title)}</h1><p class="view-sub">${esc(subtitle)}</p></div>
      ${actions ? `<div class="view-actions">${actions}</div>` : ''}
    </header>`;
}

function emptyState(title, message, actionHtml = '', kind = 'vault') {
  const art = { vault: 'lock', search: 'search', note: 'note', notes: 'note', shield: 'shield-check', star: 'star' }[kind] || 'lock';
  return `<div class="empty-state">
      <div class="empty-art" aria-hidden="true"><span class="empty-ring"></span>${icon(art)}</div>
      <h3>${esc(title)}</h3>
      <p>${esc(message)}</p>
      ${actionHtml ? `<div class="empty-action">${actionHtml}</div>` : ''}
    </div>`;
}

function scoreRing(score, grade) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const percent = score === null ? 0 : Math.max(0, Math.min(100, score));
  const dash = ((circumference * percent) / 100).toFixed(2);
  return `<div class="score-ring" role="img" aria-label="Security health score: ${score === null ? 'no data yet' : `${score} out of 100, ${grade}`}">
      <svg viewBox="0 0 132 132" width="140" height="140" aria-hidden="true">
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#38bdf8"/>
          </linearGradient>
        </defs>
        <circle cx="66" cy="66" r="${radius}" class="ring-track"/>
        <circle cx="66" cy="66" r="${radius}" class="ring-value" stroke-dasharray="${dash} ${circumference.toFixed(2)}" transform="rotate(-90 66 66)"/>
      </svg>
      <div class="score-center">
        <strong>${score === null ? '—' : score}</strong>
        <span>${score === null ? 'No data' : 'out of 100'}</span>
      </div>
    </div>`;
}

function categoryOptions(selected, allLabel = 'All categories') {
  return [`<option value="All" ${selected === 'All' ? 'selected' : ''}>${esc(allLabel)}</option>`]
    .concat(V.CATEGORIES.map((category) => `<option value="${esc(category)}" ${selected === category ? 'selected' : ''}>${esc(category)}</option>`))
    .join('');
}

function noteCategoryOptions(selected, allLabel = 'All categories') {
  return [`<option value="All" ${selected === 'All' ? 'selected' : ''}>${esc(allLabel)}</option>`]
    .concat(V.NOTE_CATEGORIES.map((category) => `<option value="${esc(category)}" ${selected === category ? 'selected' : ''}>${esc(category)}</option>`))
    .join('');
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                           */
/* ------------------------------------------------------------------ */

function dashboardView() {
  const report = V.analyzeVault(state.data);
  const recentItems = [...state.data.items]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 5);

  const recentHtml = recentItems.length > 0
    ? recentItems.map((item) => `<div class="mini-row">
          <span class="avatar" aria-hidden="true">${esc(initialOf(item.name))}</span>
          <div class="mini-main">
            <span class="mini-name">${esc(item.name)}</span>
            <span class="mini-sub">${esc(item.username || 'No username')} · Added ${esc(timeAgo(item.createdAt))}</span>
          </div>
          <button type="button" class="icon-btn" data-action="copy-password" data-id="${esc(item.id)}" aria-label="Copy password for ${esc(item.name)}" title="Copy password">${icon('key')}</button>
        </div>`).join('')
    : emptyState(
      'No passwords yet',
      'Add your first password. It will show up here.',
      `<button type="button" class="btn primary" data-action="add-item">${icon('plus')} Add password</button>`,
      'vault',
    );

  const recsHtml = report.recommendations.length > 0
    ? `<ul class="rec-list">${report.recommendations.slice(0, 3).map((rec) => `<li>${icon('chevron-right')}<span>${esc(rec)}</span></li>`).join('')}</ul>`
    : '<p class="muted">Add a password to get simple safety tips.</p>';

  const statCards = [
    { href: '#/passwords', tone: 'purple', iconName: 'key', value: report.totalItems, label: 'Saved passwords', foot: 'In your vault' },
    { href: '#/security', tone: 'green', iconName: 'shield-check', value: report.strongCount, label: 'Strong passwords', foot: 'Hard to guess' },
    { href: '#/security', tone: 'amber', iconName: 'alert', value: report.weakCount, label: 'Weak passwords', foot: report.weakCount > 0 ? 'Change these soon' : 'None found' },
    { href: '#/security', tone: 'pink', iconName: 'refresh', value: report.reusedCount, label: 'Reused passwords', foot: report.reusedCount > 0 ? 'Used more than once' : 'None found' },
    { href: '#/favorites', tone: 'blue', iconName: 'star', value: report.favorites, label: 'Favourites', foot: 'Marked with a star' },
    { href: '#/passwords', tone: 'cyan', iconName: 'clock', value: report.recentlyAdded, label: 'Recently added', foot: 'Last 7 days' },
  ].map((card) => `<a class="stat-card card tone-${card.tone}" href="${card.href}">
        <span class="stat-icon">${icon(card.iconName)}</span>
        <span class="stat-value">${card.value}</span>
        <span class="stat-label">${esc(card.label)}</span>
        <span class="stat-foot">${esc(card.foot)}</span>
      </a>`).join('');

  const backup = V.backupStatus(state.settings);
  const hasVaultData = report.totalItems + report.totalNotes > 0;
  const backupHtml = hasVaultData && backup.due
    ? `<section class="backup-note card" aria-label="Backup reminder">
        <span class="backup-note-icon" aria-hidden="true">${icon('download')}</span>
        <div class="backup-note-text">
          <strong>${backup.never ? 'No backup saved yet' : `Last backup was ${backup.days === 1 ? '1 day' : `${backup.days} days`} ago`}</strong>
          <span>If this browser data is cleared, your vault is lost. Save an encrypted backup file and keep it safe.</span>
        </div>
        <button type="button" class="btn subtle" data-action="export-vault">${icon('download')} Export backup</button>
      </section>`
    : '';

  return `${pageHead('Dashboard', 'Your passwords and their safety at a glance.')}
    <section class="dash-hero card">
      <div class="dash-hero-text">
        <p class="eyebrow">${icon('shield-check')} Vault unlocked</p>
        <h2>Everything important, locked in one place.</h2>
        <p class="muted">${report.totalItems} ${report.totalItems === 1 ? 'password' : 'passwords'} and ${report.totalNotes} ${report.totalNotes === 1 ? 'note' : 'notes'}. Last saved ${esc(timeAgo(state.blob?.updatedAt || state.data.updatedAt))}.</p>
        <div class="hero-actions">
          <button type="button" class="btn primary" data-action="add-item">${icon('plus')} Add password</button>
          <a class="btn subtle" href="#/generator">${icon('sparkles')} Generate password</a>
        </div>
      </div>
      <div class="hero-score">
        ${scoreRing(report.healthScore, report.grade)}
        <p class="score-caption">Security health · <strong>${esc(report.grade)}</strong></p>
      </div>
    </section>
    ${backupHtml}
    <section class="stat-grid" aria-label="Vault summary">${statCards}</section>
    <div class="dash-columns">
      <section class="card">
        <header class="card-head">
          <h3>Recently added</h3>
          <a class="btn ghost small" href="#/passwords">View all</a>
        </header>
        ${recentHtml}
      </section>
      <section class="card">
        <header class="card-head">
          <h3>Security recommendations</h3>
          <a class="btn ghost small" href="#/security">Open centre</a>
        </header>
        ${recsHtml}
      </section>
    </div>`;
}

/* ------------------------------------------------------------------ */
/* Password vault                                                      */
/* ------------------------------------------------------------------ */

function vaultRowHtml(item) {
  const revealed = state.revealed.has(item.id);
  const strength = C.analyzePassword(item.password);
  const urlHtml = item.url
    ? `<a class="vault-url" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer" title="${esc(item.url)}">${icon('globe')}<span>${esc(hostOf(item.url))}</span></a>`
    : `<span class="vault-url is-missing">${icon('globe')}<span>No website</span></span>`;
  const name = esc(item.name);
  return `<article class="vault-item card${revealed ? ' is-revealed' : ''}" data-id="${esc(item.id)}">
      <span class="avatar" aria-hidden="true">${esc(initialOf(item.name))}</span>
      <div class="vault-main">
        <div class="vault-title-row">
          <h3 class="vault-name">${name}</h3>
          ${item.favorite ? `<span class="fav-mark" title="Favourite">${icon('star', 'filled')}</span>` : ''}
        </div>
        <div class="vault-meta">
          <span class="chip">${esc(item.category)}</span>
          ${urlHtml}
          <span class="meta-item">${icon('user')}<span class="mono">${esc(item.username || 'No username')}</span></span>
        </div>
        ${item.notes ? `<p class="vault-note">${esc(truncate(item.notes, 140))}</p>` : ''}
      </div>
      <div class="vault-secret">
        <code class="pw-text" aria-label="${revealed ? 'Visible password' : 'Hidden password'}">${revealed ? esc(item.password) : '••••••••••••'}</code>
        <button type="button" class="icon-btn" data-action="toggle-reveal" data-id="${esc(item.id)}" aria-label="${revealed ? 'Hide' : 'Show'} password for ${name}" aria-pressed="${revealed}" title="${revealed ? 'Hide password (hides again after 20 seconds)' : 'Show password for 20 seconds'}">${icon(revealed ? 'eye-off' : 'eye')}</button>
      </div>
      <div class="vault-strength tone-${strength.tone}" title="Estimated strength"><span class="strength-dot"></span><span>${strength.label}</span><span class="bits">${strength.bits} bits</span></div>
      <div class="vault-actions">
        <button type="button" class="icon-btn" data-action="copy-username" data-id="${esc(item.id)}" aria-label="Copy username for ${name}" title="Copy username">${icon('copy')}</button>
        <button type="button" class="icon-btn" data-action="copy-password" data-id="${esc(item.id)}" aria-label="Copy password for ${name}" title="Copy password">${icon('key')}</button>
        <button type="button" class="icon-btn${item.favorite ? ' is-active' : ''}" data-action="toggle-favorite" data-id="${esc(item.id)}" aria-label="${item.favorite ? 'Remove from favourites' : 'Add to favourites'}: ${name}" aria-pressed="${item.favorite}" title="${item.favorite ? 'Remove from favourites' : 'Add to favourites'}">${icon('star', item.favorite ? 'filled' : '')}</button>
        <button type="button" class="icon-btn" data-action="edit-item" data-id="${esc(item.id)}" aria-label="Edit ${name}" title="Edit password">${icon('edit')}</button>
        <button type="button" class="icon-btn danger" data-action="delete-item" data-id="${esc(item.id)}" aria-label="Delete ${name}" title="Delete password">${icon('trash')}</button>
      </div>
    </article>`;
}

function favouritesOnlyForRoute() {
  return state.route === 'favorites';
}

function vaultListHtml() {
  const favoritesOnly = favouritesOnlyForRoute();
  const items = V.filterItems(state.data.items, { ...state.vaultFilter, favoritesOnly });
  if (state.data.items.length === 0) {
    return emptyState(
      'Your vault is empty',
      'Add your first password. It is saved encrypted on this device.',
      `<button type="button" class="btn primary" data-action="add-item">${icon('plus')} Add password</button>`,
      'vault',
    );
  }
  if (items.length === 0) {
    const hasFilter = state.vaultFilter.query.trim() !== '' || state.vaultFilter.category !== 'All';
    const favOnly = favoritesOnly && !hasFilter;
    const message = favOnly
      ? 'Tap the star on a password to add it here.'
      : 'No passwords match. Try another word or category.';
    const action = hasFilter
      ? `<button type="button" class="btn subtle" data-action="clear-vault-filters">${icon('refresh')} Clear filters</button>`
      : '';
    return emptyState(favOnly ? 'No favourites yet' : 'Nothing to show', message, action, favOnly ? 'star' : 'search');
  }
  const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  return sorted.map(vaultRowHtml).join('');
}

function vaultCountText() {
  const favoritesOnly = favouritesOnlyForRoute();
  const shown = V.filterItems(state.data.items, { ...state.vaultFilter, favoritesOnly }).length;
  const total = favoritesOnly ? state.data.items.filter((item) => item.favorite).length : state.data.items.length;
  return `${shown} of ${total} ${total === 1 ? 'password' : 'passwords'}`;
}

function vaultView() {
  const favoritesOnly = favouritesOnlyForRoute();
  const title = favoritesOnly ? 'Favourites' : 'All Passwords';
  const subtitle = favoritesOnly
    ? 'The passwords you marked with a star.'
    : 'All your saved passwords.';
  return `${pageHead(title, subtitle, `<button type="button" class="btn primary" data-action="add-item">${icon('plus')} Add password</button>`)}
    <div class="toolbar card" role="search">
      <div class="search-box">
        ${icon('search')}
        <input id="vault-search" type="search" placeholder="Search passwords, usernames, websites…" aria-label="Search passwords" data-search="vault" value="${esc(state.vaultFilter.query)}" autocomplete="off" spellcheck="false">
      </div>
      <select class="select" id="vault-category" data-filter="vault-category" aria-label="Filter passwords by category">${categoryOptions(state.vaultFilter.category)}</select>
      <span class="toolbar-count" id="vault-count">${esc(vaultCountText())}</span>
    </div>
    <div id="vault-list" class="vault-list">${vaultListHtml()}</div>`;
}

function refreshVaultList(focusSelector = '') {
  if (!state.data) return;
  const list = document.getElementById('vault-list');
  if (!list) return;
  list.innerHTML = vaultListHtml();
  const count = document.getElementById('vault-count');
  if (count) count.textContent = vaultCountText();
  if (focusSelector) {
    const target = document.querySelector(focusSelector);
    if (target) target.focus({ preventScroll: true });
  }
}

function toggleReveal(id) {
  if (state.revealed.has(id)) {
    state.revealed.delete(id);
    clearTimeout(revealTimers.get(id));
    revealTimers.delete(id);
  } else {
    state.revealed.add(id);
    clearTimeout(revealTimers.get(id));
    revealTimers.set(id, setTimeout(() => {
      state.revealed.delete(id);
      revealTimers.delete(id);
      refreshVaultList();
    }, 20000));
  }
  const selector = `.vault-item[data-id="${id}"] [data-action="toggle-reveal"]`;
  refreshVaultList(selector);
}

/* ------------------------------------------------------------------ */
/* Categories                                                          */
/* ------------------------------------------------------------------ */

function categoriesView() {
  const total = state.data.items.length;
  const cards = V.CATEGORIES.map((category, index) => {
    const count = state.data.items.filter((item) => item.category === category).length;
    const percent = total > 0 ? Math.round((count / total) * 100) : 0;
    return `<button type="button" class="category-card card tone-${['purple', 'blue', 'green', 'amber', 'pink', 'cyan'][index % 6]}" data-action="filter-category" data-category="${esc(category)}">
        <span class="cat-icon">${icon('folder')}</span>
        <span class="cat-name">${esc(category)}</span>
        <span class="cat-count">${count} ${count === 1 ? 'password' : 'passwords'}</span>
        <span class="cat-bar" aria-hidden="true"><span style="width:${percent}%"></span></span>
        <span class="cat-open">View passwords ${icon('chevron-right')}</span>
      </button>`;
  }).join('');
  return `${pageHead('Categories', 'Your passwords grouped by type. Select a group to see it.')}
    <div class="category-grid">${cards}</div>
    ${total === 0 ? `<div class="card">${emptyState('No passwords to group yet', 'Add a password and pick a category for it.', `<button type="button" class="btn primary" data-action="add-item">${icon('plus')} Add password</button>`, 'vault')}</div>` : ''}`;
}

/* ------------------------------------------------------------------ */
/* Password generator                                                  */
/* ------------------------------------------------------------------ */

function generatorView() {
  const g = state.generator;
  const switches = [
    ['upper', 'Uppercase letters', 'A–Z'],
    ['lower', 'Lowercase letters', 'a–z'],
    ['numbers', 'Numbers', '0–9'],
    ['symbols', 'Symbols', '! @ # $ % …'],
    ['excludeSimilar', 'Exclude similar characters', 'i l 1 L o 0 O'],
  ].map(([key, label, hint]) => `<label class="switch-row">
        <span class="switch-text"><span class="switch-label">${esc(label)}</span><span class="switch-hint">${esc(hint)}</span></span>
        <input type="checkbox" data-gen="${key}" ${g[key] ? 'checked' : ''}>
        <span class="switch" aria-hidden="true"></span>
      </label>`).join('');

  return `${pageHead('Password Generator', 'Make strong random passwords. They are created on this device.')}
    <div class="generator-grid">
      <section class="card gen-options" aria-label="Generator options">
        <div class="field">
          <div class="label-row"><label for="gen-length">Password length</label><output id="gen-length-value" for="gen-length">${g.length}</output></div>
          <input type="range" id="gen-length" min="${C.GENERATOR_LIMITS.minLength}" max="${C.GENERATOR_LIMITS.maxLength}" step="1" value="${g.length}" data-gen="length">
          <div class="range-ends"><span>${C.GENERATOR_LIMITS.minLength}</span><span>${C.GENERATOR_LIMITS.maxLength}</span></div>
        </div>
        <fieldset class="gen-fieldset">
          <legend>Character types</legend>
          ${switches}
        </fieldset>
        <div class="field">
          <label for="gen-count">How many passwords</label>
          <select id="gen-count" class="select" data-gen="count">
            ${[1, 2, 3, 5, 10].map((n) => `<option value="${n}" ${g.count === n ? 'selected' : ''}>${n}</option>`).join('')}
          </select>
        </div>
        <p class="field-error" id="gen-error" role="alert" hidden></p>
        <button type="button" class="btn primary block" data-action="gen-generate">${icon('refresh')} Generate new passwords</button>
        <p class="gen-note">${icon('info')}<span>Passwords are made on this device with a secure random generator. Nothing is sent anywhere.</span></p>
      </section>
      <section class="gen-results" aria-live="polite">
        <div class="card gen-strength" id="gen-strength"></div>
        <div id="generator-output" class="gen-output"></div>
      </section>
    </div>`;
}

function regeneratePasswords() {
  const g = state.generator;
  try {
    g.results = C.generatePasswords({
      length: g.length,
      lower: g.lower,
      upper: g.upper,
      numbers: g.numbers,
      symbols: g.symbols,
      excludeSimilar: g.excludeSimilar,
    }, g.count);
    g.error = '';
  } catch (error) {
    g.results = [];
    g.error = error instanceof C.VaultError ? error.message : 'Could not generate passwords with these options.';
  }
  updateGeneratorOutput();
}

function updateGeneratorOutput() {
  const g = state.generator;
  const errorEl = document.getElementById('gen-error');
  if (!errorEl) return;
  errorEl.hidden = !g.error;
  errorEl.textContent = g.error || '';
  const lengthValue = document.getElementById('gen-length-value');
  if (lengthValue) lengthValue.textContent = String(g.length);

  const strengthEl = document.getElementById('gen-strength');
  const outputEl = document.getElementById('generator-output');
  if (!strengthEl || !outputEl) return;
  if (g.results.length === 0) {
    strengthEl.innerHTML = '';
    outputEl.innerHTML = '';
    return;
  }

  const bits = C.generatorEntropyBits({
    length: g.length,
    lower: g.lower,
    upper: g.upper,
    numbers: g.numbers,
    symbols: g.symbols,
    excludeSimilar: g.excludeSimilar,
  });
  const score = bits >= 100 ? 3 : bits >= 70 ? 2 : bits >= 50 ? 1 : 0;
  const labels = C.STRENGTH_LABELS;
  const tone = score <= 1 ? 'weak' : 'strong';
  strengthEl.innerHTML = `<div class="meter-head"><span class="muted">Estimated strength</span><strong class="tone-text-${tone}">${labels[score]}</strong></div>
    <div class="meter-bar large"><span class="tone-bg-${tone}" style="width:${Math.min(100, Math.round((bits / 128) * 100))}%"></span></div>
    <p class="meter-hint">About ${bits} bits of strength for a ${g.length}-character password.</p>`;

  outputEl.innerHTML = g.results.map((password, index) => {
    const result = C.analyzePassword(password);
    return `<article class="gen-result card">
        <code class="gen-pw">${esc(password)}</code>
        <div class="gen-result-foot">
          <span class="strength-badge tone-${result.tone}"><span class="strength-dot"></span>${result.label}</span>
          <button type="button" class="btn subtle small" data-action="gen-copy" data-index="${index}" aria-label="Copy generated password ${index + 1}">${icon('copy')} Copy</button>
        </div>
      </article>`;
  }).join('');
}

/* ------------------------------------------------------------------ */
/* Security centre                                                     */
/* ------------------------------------------------------------------ */

function securitySection(id, title, hint, rowsHtml) {
  return `<section class="card issue-section" id="${id}">
      <header class="card-head"><div><h3>${esc(title)}</h3><p class="muted">${esc(hint)}</p></div></header>
      <ul class="issue-list">${rowsHtml}</ul>
    </section>`;
}

function securityView() {
  const report = V.analyzeVault(state.data);
  const head = pageHead('Security Check', 'Find weak and reused passwords. All checks run on this device.');

  if (report.totalItems === 0) {
    return `${head}
      <div class="card">${emptyState(
        'Nothing to check yet',
        'Add a password first. SecureVault will check it on this device and show simple steps to make it stronger.',
        `<button type="button" class="btn primary" data-action="add-item">${icon('plus')} Add password</button>`,
        'shield',
      )}</div>`;
  }

  const editBtn = (id, name) => `<button type="button" class="btn subtle small" data-action="edit-item" data-id="${esc(id)}" aria-label="Edit ${esc(name)}">${icon('edit')} Edit</button>`;

  const issueCards = [
    { tone: 'amber', target: 'sec-weak', iconName: 'alert', count: report.weak.length, label: 'Weak passwords', desc: 'Short or easy to guess' },
    { tone: 'pink', target: 'sec-reused', iconName: 'refresh', count: report.reusedCount, label: 'Reused passwords', desc: 'Used more than once' },
    { tone: 'purple', target: 'sec-outdated', iconName: 'clock', count: report.outdated.length, label: 'Outdated passwords', desc: `Not changed for ${V.OUTDATED_DAYS}+ days` },
    { tone: 'blue', target: 'sec-duplicates', iconName: 'copy', count: report.duplicates.length, label: 'Duplicate passwords', desc: 'Same username and password' },
    { tone: 'cyan', target: 'sec-missing', iconName: 'globe', count: report.missing.length, label: 'Missing information', desc: 'No website or username' },
  ].map((card) => `<button type="button" class="issue-card card tone-${card.tone}${card.count === 0 ? ' is-clear' : ''}" data-action="scroll-to" data-target="${card.target}">
      <span class="issue-icon">${icon(card.count === 0 ? 'check' : card.iconName)}</span>
      <span class="issue-count">${card.count}</span>
      <span class="issue-label">${esc(card.label)}</span>
      <span class="issue-desc">${esc(card.count === 0 ? 'Nothing found' : card.desc)}</span>
    </button>`).join('');

  const sections = [];
  if (report.weak.length > 0) {
    sections.push(securitySection(
      'sec-weak',
      'Weak passwords',
      'These passwords are short or easy to guess. Change them to a long password that you do not use anywhere else.',
      report.weak.map((entry) => `<li class="issue-row">
          <div><strong>${esc(entry.name)}</strong><span class="issue-detail">Strength: ${esc(entry.label)} · about ${entry.bits} bits</span></div>
          ${editBtn(entry.id, entry.name)}
        </li>`).join(''),
    ));
  }
  if (report.reusedGroups.length > 0) {
    sections.push(securitySection(
      'sec-reused',
      'Reused passwords',
      'You use the same password on more than one account. If one site is hacked, the others are at risk. Give each account its own password.',
      report.reusedGroups.map((group) => `<li class="issue-row issue-row-stack">
          <div><strong>Same password on ${group.length} accounts</strong><span class="issue-detail">Use a different password for each one.</span></div>
          <div class="reused-people">${group.map((entry) => `<span class="reused-person"><span>${esc(entry.name)}</span>${editBtn(entry.id, entry.name)}</span>`).join('')}</div>
        </li>`).join(''),
    ));
  }
  if (report.outdated.length > 0) {
    sections.push(securitySection(
      'sec-outdated',
      'Outdated passwords',
      `These passwords are older than ${V.OUTDATED_DAYS} days. Change the ones that matter most first, such as email and banking.`,
      report.outdated.map((entry) => `<li class="issue-row">
          <div><strong>${esc(entry.name)}</strong><span class="issue-detail">Not changed for ${entry.days} days</span></div>
          ${editBtn(entry.id, entry.name)}
        </li>`).join(''),
    ));
  }
  if (report.duplicates.length > 0) {
    sections.push(securitySection(
      'sec-duplicates',
      'Duplicate passwords',
      'These passwords use the same username and password. Keep one and delete the extra copies.',
      report.duplicates.map((group) => `<li class="issue-row issue-row-stack">
          <div><strong>${group.length} passwords with the same username and password</strong></div>
          <div class="reused-people">${group.map((entry) => `<span class="reused-person"><span>${esc(entry.name)}</span>${editBtn(entry.id, entry.name)}</span>`).join('')}</div>
        </li>`).join(''),
    ));
  }
  if (report.missing.length > 0) {
    sections.push(securitySection(
      'sec-missing',
      'Missing information',
      'Add the missing website or username so you can recognise and find each password later.',
      report.missing.map((entry) => `<li class="issue-row">
          <div><strong>${esc(entry.name)}</strong><span class="issue-detail">Missing: ${esc(entry.fields.join(' and '))}</span></div>
          ${editBtn(entry.id, entry.name)}
        </li>`).join(''),
    ));
  }
  if (sections.length === 0) {
    sections.push(`<section class="card issue-section"><div class="all-clear">${icon('shield-check')}<div><strong>No problems found</strong><p class="muted">Your saved passwords are strong, unique and up to date. Keep using a different password for every account.</p></div></div></section>`);
  }

  const issueTotal = report.weak.length + report.reusedCount + report.outdated.length + report.duplicates.length + report.missing.length;

  return `${head}
    <section class="security-hero card">
      ${scoreRing(report.healthScore, report.grade)}
      <div class="security-hero-text">
        <p class="eyebrow">${icon('shield-check')} Security health</p>
        <h2>${esc(report.grade)} <span class="muted">· ${report.healthScore}/100</span></h2>
        <p class="muted">Checked ${report.totalItems} ${report.totalItems === 1 ? 'password' : 'passwords'} on this device. ${issueTotal === 0 ? 'No problems found.' : `${issueTotal} ${issueTotal === 1 ? 'problem needs' : 'problems need'} a look.`} Your passwords never leave this device.</p>
        <ul class="rec-list">${report.recommendations.map((rec) => `<li>${icon('chevron-right')}<span>${esc(rec)}</span></li>`).join('')}</ul>
      </div>
    </section>
    <div class="issue-grid">${issueCards}</div>
    <div class="issue-sections">${sections.join('')}</div>`;
}

/* ------------------------------------------------------------------ */
/* Secure notes                                                        */
/* ------------------------------------------------------------------ */

function noteCardHtml(note) {
  const preview = truncate(note.content.replace(/\s+/g, ' '), 110);
  return `<article class="note-card card" data-id="${esc(note.id)}">
      <header class="note-head">
        <span class="chip">${esc(note.category)}</span>
        <time datetime="${esc(note.updatedAt)}" class="muted">Updated ${esc(timeAgo(note.updatedAt))}</time>
      </header>
      <h3 class="note-title">${esc(note.title)}</h3>
      <details class="note-details">
        <summary title="Show the full note">${esc(preview)}</summary>
        <div class="note-content">${esc(note.content)}</div>
      </details>
      <footer class="note-actions">
        <button type="button" class="btn subtle small" data-action="copy-note" data-id="${esc(note.id)}">${icon('copy')} Copy</button>
        <button type="button" class="btn subtle small" data-action="edit-note" data-id="${esc(note.id)}">${icon('edit')} Edit</button>
        <button type="button" class="icon-btn danger" data-action="delete-note" data-id="${esc(note.id)}" aria-label="Delete note ${esc(note.title)}" title="Delete note">${icon('trash')}</button>
      </footer>
    </article>`;
}

function notesCountText() {
  const shown = V.filterNotes(state.data.notes, state.notesFilter).length;
  const total = state.data.notes.length;
  return `${shown} of ${total} ${total === 1 ? 'note' : 'notes'}`;
}

function notesListHtml() {
  const notes = V.filterNotes(state.data.notes, state.notesFilter);
  if (state.data.notes.length === 0) {
    return emptyState(
      'No notes yet',
      'Keep private notes like Wi-Fi details or recovery codes. They are locked inside your vault.',
      `<button type="button" class="btn primary" data-action="add-note">${icon('plus')} New note</button>`,
      'notes',
    );
  }
  if (notes.length === 0) {
    return emptyState(
      'No notes match',
      'No notes match your search or category filter.',
      `<button type="button" class="btn subtle" data-action="clear-notes-filters">${icon('refresh')} Clear filters</button>`,
      'search',
    );
  }
  const sorted = [...notes].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  return sorted.map(noteCardHtml).join('');
}

function notesView() {
  return `${pageHead('Secure Notes', 'Private notes, locked with your vault password.', `<button type="button" class="btn primary" data-action="add-note">${icon('plus')} New note</button>`)}
    <div class="toolbar card" role="search">
      <div class="search-box">
        ${icon('search')}
        <input id="notes-search" type="search" placeholder="Search notes…" aria-label="Search notes" data-search="notes" value="${esc(state.notesFilter.query)}" autocomplete="off" spellcheck="false">
      </div>
      <select class="select" id="notes-category" data-filter="notes-category" aria-label="Filter notes by category">${noteCategoryOptions(state.notesFilter.category)}</select>
      <span class="toolbar-count" id="notes-count">${esc(notesCountText())}</span>
    </div>
    <div id="notes-list" class="notes-grid">${notesListHtml()}</div>`;
}

function refreshNotesList() {
  if (!state.data) return;
  const list = document.getElementById('notes-list');
  if (!list) return;
  list.innerHTML = notesListHtml();
  const count = document.getElementById('notes-count');
  if (count) count.textContent = notesCountText();
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

function settingsView() {
  const theme = state.settings.theme;
  return `${pageHead('Settings', 'Security, look and backup.')}
    <div class="settings-grid">
      <section class="card settings-card">
        <h2 class="card-title">${icon('shield')} Security</h2>
        <div class="setting-row">
          <div class="setting-text"><span class="setting-label">Master password</span><span class="setting-hint">Locks your vault with a new master password. You need your current password to change it.</span></div>
          <button type="button" class="btn subtle" data-action="change-master">Change password</button>
        </div>
        <div class="setting-row">
          <div class="setting-text"><label class="setting-label" for="set-autolock">Auto-lock</label><span class="setting-hint">Lock the vault after this time with no activity.</span></div>
          <select id="set-autolock" class="select" data-setting="autoLockSeconds">
            ${V.AUTO_LOCK_OPTIONS.map((option) => `<option value="${option.seconds}" ${state.settings.autoLockSeconds === option.seconds ? 'selected' : ''}>${esc(option.label)}</option>`).join('')}
          </select>
        </div>
        <div class="setting-row">
          <div class="setting-text"><label class="setting-label" for="set-clipboard">Clear clipboard</label><span class="setting-hint">Copied passwords are removed from the clipboard after this time, if your browser allows it.</span></div>
          <select id="set-clipboard" class="select" data-setting="clipboardSeconds">
            ${V.CLIPBOARD_OPTIONS.map((option) => `<option value="${option.seconds}" ${state.settings.clipboardSeconds === option.seconds ? 'selected' : ''}>${esc(option.label)}</option>`).join('')}
          </select>
        </div>
      </section>

      <section class="card settings-card">
        <h2 class="card-title">${icon('sun')} Appearance</h2>
        <div class="setting-row">
          <div class="setting-text"><span class="setting-label">Theme</span><span class="setting-hint">Switch between the dark navy and the light theme.</span></div>
          <div class="segmented" role="group" aria-label="Theme">
            <button type="button" class="${theme === 'dark' ? 'is-active' : ''}" data-action="set-theme" data-theme="dark" aria-pressed="${theme === 'dark'}">${icon('moon')} Dark</button>
            <button type="button" class="${theme === 'light' ? 'is-active' : ''}" data-action="set-theme" data-theme="light" aria-pressed="${theme === 'light'}">${icon('sun')} Light</button>
          </div>
        </div>
      </section>

      <section class="card settings-card">
        <h2 class="card-title">${icon('download')} Backup and restore</h2>
        <div class="setting-row">
          <div class="setting-text"><span class="setting-label">Export encrypted backup</span><span class="setting-hint">Download a backup file. It stays encrypted. To open it, enter the master password you used when you made the backup.</span></div>
          <button type="button" class="btn subtle" data-action="export-vault">${icon('download')} Export</button>
        </div>
        <div class="setting-row">
          <div class="setting-text"><span class="setting-label">Import encrypted backup</span><span class="setting-hint">Replace the vault in this browser with a backup file. You need the password of that backup.</span></div>
          <button type="button" class="btn subtle" data-action="import-vault">${icon('upload')} Import</button>
        </div>
        <input type="file" id="import-file" accept=".json,.svault,application/json" class="sr-only" tabindex="-1" aria-hidden="true">
      </section>

      <section class="card settings-card">
        <h2 class="card-title">${icon('info')} Vault information</h2>
        <dl class="info-list">
          <div><dt>Passwords</dt><dd>${state.data.items.length}</dd></div>
          <div><dt>Secure notes</dt><dd>${state.data.notes.length}</dd></div>
          <div><dt>Vault created</dt><dd>${esc(formatDate(state.blob?.createdAt || state.data.createdAt))}</dd></div>
          <div><dt>Last saved</dt><dd>${esc(timeAgo(state.blob?.updatedAt || state.data.updatedAt))}</dd></div>
          <div><dt>Last backup</dt><dd>${state.settings.lastBackupAt ? `${esc(formatDate(state.settings.lastBackupAt))} (${esc(timeAgo(state.settings.lastBackupAt))})` : 'Never'}</dd></div>
          <div><dt>Encryption</dt><dd>AES-256-GCM (Web Crypto)</dd></div>
          <div><dt>Key derivation</dt><dd>PBKDF2-HMAC-SHA-256 · ${Number(state.blob?.kdf?.iterations || C.KDF_ITERATIONS).toLocaleString('en-US')} rounds</dd></div>
          <div><dt>Storage</dt><dd>This browser only (localStorage)</dd></div>
        </dl>
      </section>

      <section class="card settings-card">
        <h2 class="card-title">${icon('help')} Privacy and about</h2>
        <p class="muted">SecureVault keeps your encrypted vault in this browser. It has no accounts, no servers, no analytics and no network requests. Read the <a href="PRIVACY.md" target="_blank" rel="noopener noreferrer">privacy policy</a> or open <a href="#/help">Help &amp; Support</a>.</p>
        <p class="muted">SecureVault ${APP_VERSION} · MIT License. This project has not been independently security-audited. Keep an encrypted backup of anything you cannot afford to lose.</p>
      </section>

      <section class="card settings-card danger-zone">
        <h2 class="card-title">${icon('alert')} Danger zone</h2>
        <div class="setting-row">
          <div class="setting-text"><span class="setting-label">Clear vault</span><span class="setting-hint">Delete the vault, all passwords and all notes from this browser. This cannot be undone.</span></div>
          <button type="button" class="btn danger" data-action="clear-vault">${icon('trash')} Clear vault</button>
        </div>
      </section>
    </div>`;
}

/* ------------------------------------------------------------------ */
/* Help and privacy                                                    */
/* ------------------------------------------------------------------ */

function helpView() {
  const faqs = [
    ['I forgot my master password. Can you recover it?', 'No. SecureVault never stores the master password, and the vault can only be opened with it. Nobody can reset it for you. If you have a backup file and its password, you can restore it. Keep your master password safe, for example on paper in a safe place.'],
    ['Where is my data stored?', 'Only in this browser, on this device, inside one locked file. SecureVault has no server and makes no network requests.'],
    ['How big is the vault file?', 'Keep it moderate. Browsers usually allow about 5 MB of saved data per site. Each password and note is a small amount of text, so most people will not reach that limit.'],
    ['How do I move my vault to another browser or computer?', 'Open Settings, choose Export encrypted backup, and save the file. On the other device, create a vault, open Settings, choose Import and pick the file. Enter the password that you used to make the backup.'],
    ['What is inside an exported backup?', 'The same locked vault that is stored in the browser. It stays encrypted. It does not contain your master password or your passwords in plain text. Anyone who has the file can try to guess your master password, so keep the file safe.'],
    ['Is my vault synced between devices?', 'No. SecureVault works offline and does not sync. Use Export and Import to move your data yourself.'],
    ['What happens when I clear my browser data?', 'Clearing site data for SecureVault deletes the encrypted vault. Always keep an encrypted backup of anything you cannot afford to lose.'],
    ['How does auto-lock work?', 'The key that opens your vault lives only in memory while the vault is unlocked. After the chosen time with no activity, SecureVault locks: the key and your unlocked data are dropped from memory. You must enter your master password again. If the browser tab is closed, the key is gone too.'],
    ['Which browser features protect my passwords?', 'Passwords are hidden by default. You can show one for 20 seconds. Copied passwords are cleared from the clipboard after the chosen time when the browser allows it. Details are checked before saving, and your unlocked data is never written to logs.'],
    ['Is SecureVault audited?', 'No. It uses the browser’s standard Web Crypto API (AES-256-GCM and PBKDF2-HMAC-SHA-256) and has an automated test suite, but it has not been independently security-audited. It is a practical, carefully built project, not a certified product.'],
  ].map(([question, answer]) => `<details class="faq-item"><summary>${esc(question)}</summary><p>${esc(answer)}</p></details>`).join('');

  return `${pageHead('Help & Support', 'How SecureVault protects your data, and how to get the most from it.')}
    <div class="help-grid">
      <section class="card help-card">
        <h2 class="card-title">${icon('shield-check')} How your data is protected</h2>
        <ul class="help-list">
          <li><strong>Encryption.</strong> Your passwords and notes are locked with AES-256-GCM, using the browser’s built-in Web Crypto tools. No custom encryption is used.</li>
          <li><strong>Key derivation.</strong> Your master password is turned into the encryption key with PBKDF2-HMAC-SHA-256 and 600,000 rounds, using a random 16-byte salt for your vault.</li>
          <li><strong>Fresh nonce.</strong> Every save locks your data again with a new random 12-byte nonce.</li>
          <li><strong>Nothing stored in plaintext.</strong> Only the encrypted blob is saved. The master password and the key are never stored, and the key is not extractable by page scripts.</li>
          <li><strong>Locked when idle.</strong> The key exists only in memory while the vault is unlocked. Auto-lock clears it.</li>
          <li><strong>Offline.</strong> There is no backend, no account and no network request. The page’s Content Security Policy blocks connections.</li>
        </ul>
      </section>
      <section class="card help-card">
        <h2 class="card-title">${icon('info')} Privacy policy</h2>
        <ul class="help-list">
          <li>SecureVault collects no personal information and runs no analytics.</li>
          <li>Your vault contents never leave your browser. Nothing is sent to the developer or any third party.</li>
          <li>Your vault is kept in this browser’s local storage until you clear it, clear site data, or delete the browser data.</li>
          <li>There are no cookies, no tracking pixels and no external fonts or scripts. Fonts are bundled with the app.</li>
          <li>Encrypted backup files are created only when you export them, and they are saved only where you choose.</li>
        </ul>
        <p class="muted">The full text is in <a href="PRIVACY.md" target="_blank" rel="noopener noreferrer">PRIVACY.md</a>.</p>
      </section>
      <section class="card help-card help-faq">
        <h2 class="card-title">${icon('help')} Common questions</h2>
        ${faqs}
      </section>
      <section class="card help-card">
        <h2 class="card-title">${icon('sparkles')} Quick tips</h2>
        <ul class="help-list">
          <li>Use the <a href="#/generator">Password Generator</a> to create a unique password for every account.</li>
          <li>Check the <a href="#/security">Security Check</a> now and then to find weak, reused or old passwords.</li>
          <li>Mark important passwords as favourites with the star button to reach them faster.</li>
          <li>Export an encrypted backup before you clear browser data or move to a new device.</li>
          <li>Press <kbd>Tab</kbd> to move between controls and <kbd>Esc</kbd> to close a dialog. Screen readers announce toasts, labels and errors.</li>
          <li>Source code, issues and updates: <a href="https://github.com/pramanicksuman721/securevault" target="_blank" rel="noopener noreferrer">github.com/pramanicksuman721/securevault</a>.</li>
        </ul>
      </section>
    </div>`;
}

/* ------------------------------------------------------------------ */
/* Item and note dialogs                                               */
/* ------------------------------------------------------------------ */

function itemFormHtml(item) {
  const editing = Boolean(item);
  const hasMore = Boolean(item && (item.category !== 'Personal' || item.notes || item.favorite));
  return `<form id="item-form" class="form" novalidate>
      <div class="field">
        <label for="item-name">Name</label>
        <input id="item-name" name="name" type="text" maxlength="120" placeholder="For example GitHub" autocomplete="off" value="${esc(item?.name || '')}" autofocus>
        <p class="field-error" data-error="name" hidden></p>
      </div>
      <div class="field">
        <label for="item-url">Website <span class="optional">optional</span></label>
        <input id="item-url" name="url" type="text" inputmode="url" placeholder="example.com" maxlength="2048" autocomplete="off" spellcheck="false" value="${esc(item?.url || '')}">
        <p class="field-error" data-error="url" hidden></p>
      </div>
      <div class="field">
        <label for="item-username">Username or email <span class="optional">optional</span></label>
        <input id="item-username" name="username" type="text" maxlength="256" autocomplete="off" spellcheck="false" placeholder="you@example.com" value="${esc(item?.username || '')}">
        <p class="field-error" data-error="username" hidden></p>
      </div>
      <div class="field">
        <label for="item-password">Password</label>
        <div class="input-group">
          <input id="item-password" name="password" type="password" maxlength="512" autocomplete="new-password" spellcheck="false" value="${esc(item?.password || '')}">
          <button type="button" class="icon-btn in-field" data-form-action="reveal" aria-label="Show password" aria-pressed="false" title="Show password">${icon('eye')}</button>
          <button type="button" class="btn subtle small in-field-text" data-form-action="generate" title="Generate a strong password">${icon('sparkles')} Generate</button>
        </div>
        <div class="pw-meter" id="item-pw-meter" aria-live="polite"></div>
        <p class="field-error" data-error="password" hidden></p>
      </div>
      <details class="form-more"${hasMore ? ' open' : ''}>
        <summary>More options <span class="optional">category, notes, favourite</span></summary>
        <div class="field">
          <label for="item-notes">Notes <span class="optional">optional</span></label>
          <textarea id="item-notes" name="notes" rows="3" maxlength="2000" placeholder="Anything useful, for example a hint">${esc(item?.notes || '')}</textarea>
          <p class="field-error" data-error="notes" hidden></p>
        </div>
        <div class="field">
          <label for="item-category">Category</label>
          <select id="item-category" name="category" class="select">
            ${V.CATEGORIES.map((category) => `<option value="${esc(category)}" ${(item?.category || 'Personal') === category ? 'selected' : ''}>${esc(category)}</option>`).join('')}
          </select>
        </div>
        <label class="check"><input type="checkbox" name="favorite" ${item?.favorite ? 'checked' : ''}><span>Mark as favourite</span></label>
      </details>
      <p class="field-error form-error" data-error="form" role="alert" hidden></p>
      <div class="form-actions">
        <button type="button" class="btn ghost" data-form-action="cancel">Cancel</button>
        <button type="submit" class="btn primary">${editing ? 'Save changes' : 'Save password'}</button>
      </div>
    </form>`;
}

function openItemModal(item = null) {
  const editing = Boolean(item);
  openModal({
    title: editing ? 'Edit password' : 'Add password',
    subtitle: editing
      ? 'Change the details. They are encrypted before they are saved.'
      : 'Your details are encrypted before they are saved.',
    html: itemFormHtml(item),
    size: 'md',
    onMount(body, instance) {
      const form = body.querySelector('#item-form');
      const passwordInput = form.querySelector('#item-password');
      const meter = form.querySelector('#item-pw-meter');
      const revealBtn = form.querySelector('[data-form-action="reveal"]');

      const syncMeter = () => {
        const html = passwordMeterHtml(passwordInput.value);
        meter.innerHTML = html;
        meter.hidden = !html;
      };
      const syncReveal = () => {
        const shown = passwordInput.type === 'text';
        revealBtn.innerHTML = icon(shown ? 'eye-off' : 'eye');
        revealBtn.setAttribute('aria-label', shown ? 'Hide password' : 'Show password');
        revealBtn.setAttribute('aria-pressed', String(shown));
        revealBtn.title = shown ? 'Hide password' : 'Show password';
      };
      syncMeter();
      syncReveal();

      passwordInput.addEventListener('input', syncMeter);
      revealBtn.addEventListener('click', () => {
        passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
        syncReveal();
        passwordInput.focus();
      });
      form.querySelector('[data-form-action="generate"]').addEventListener('click', () => {
        try {
          passwordInput.value = C.generatePassword({ length: 20 });
        } catch {
          toast('Could not generate a password.', 'error');
          return;
        }
        passwordInput.type = 'text';
        syncMeter();
        syncReveal();
        passwordInput.focus();
        toast('Strong password generated and filled in.', 'info');
      });
      form.querySelector('[data-form-action="cancel"]').addEventListener('click', () => instance.close('cancel'));

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        hideFormErrors(form);
        const values = {
          name: form.elements.name.value,
          url: form.elements.url.value,
          username: form.elements.username.value,
          password: form.elements.password.value,
          category: form.elements.category.value,
          notes: form.elements.notes.value,
          favorite: form.elements.favorite.checked,
        };
        const result = editing ? V.updateItem(state.data, item.id, values) : V.addItem(state.data, values);
        if (!result.ok) {
          showFormErrors(form, result.errors);
          return;
        }
        const submitBtn = form.querySelector('button[type="submit"]');
        setLoading(submitBtn, true, 'Encrypting…');
        try {
          await nextPaint();
          await saveVaultData(result.data);
        } catch {
          setLoading(submitBtn, false);
          showFormErrors(form, { form: 'Could not save this password. Browser storage may be full or blocked.' });
          return;
        }
        setLoading(submitBtn, false);
        instance.close('saved');
        renderRoute({ preserveScroll: true });
        toast(editing ? 'Password updated.' : 'Password saved.', 'success');
      });
    },
  });
}

function noteFormHtml(note) {
  const editing = Boolean(note);
  return `<form id="note-form" class="form" novalidate>
      <div class="field">
        <label for="note-title">Title</label>
        <input id="note-title" name="title" type="text" maxlength="120" placeholder="For example Wi-Fi details" autocomplete="off" value="${esc(note?.title || '')}" autofocus>
        <p class="field-error" data-error="title" hidden></p>
      </div>
      <div class="field">
        <label for="note-category">Category</label>
        <select id="note-category" name="category" class="select">
          ${V.NOTE_CATEGORIES.map((category) => `<option value="${esc(category)}" ${(note?.category || 'Personal') === category ? 'selected' : ''}>${esc(category)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="note-content">Note</label>
        <textarea id="note-content" name="content" rows="8" maxlength="10000" placeholder="Write your private note here. It is encrypted with your vault key.">${esc(note?.content || '')}</textarea>
        <p class="field-error" data-error="content" hidden></p>
      </div>
      <p class="field-error form-error" data-error="form" role="alert" hidden></p>
      <div class="form-actions">
        <button type="button" class="btn ghost" data-form-action="cancel">Cancel</button>
        <button type="submit" class="btn primary">${editing ? 'Save changes' : 'Save note'}</button>
      </div>
    </form>`;
}

function openNoteModal(note = null) {
  const editing = Boolean(note);
  openModal({
    title: editing ? 'Edit note' : 'New secure note',
    subtitle: 'Notes are locked inside your vault, like your passwords.',
    html: noteFormHtml(note),
    size: 'md',
    onMount(body, instance) {
      const form = body.querySelector('#note-form');
      form.querySelector('[data-form-action="cancel"]').addEventListener('click', () => instance.close('cancel'));
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        hideFormErrors(form);
        const values = {
          title: form.elements.title.value,
          category: form.elements.category.value,
          content: form.elements.content.value,
        };
        const result = editing ? V.updateNote(state.data, note.id, values) : V.addNote(state.data, values);
        if (!result.ok) {
          showFormErrors(form, result.errors);
          return;
        }
        const submitBtn = form.querySelector('button[type="submit"]');
        setLoading(submitBtn, true, 'Encrypting…');
        try {
          await nextPaint();
          await saveVaultData(result.data);
        } catch {
          setLoading(submitBtn, false);
          showFormErrors(form, { form: 'Could not save this note. Browser storage may be full or blocked.' });
          return;
        }
        setLoading(submitBtn, false);
        instance.close('saved');
        renderRoute({ preserveScroll: true });
        toast(editing ? 'Note updated.' : 'Secure note saved.', 'success');
      });
    },
  });
}

/* ------------------------------------------------------------------ */
/* Delete, favourite and copy actions                                  */
/* ------------------------------------------------------------------ */

async function deleteItemFlow(id) {
  const item = state.data.items.find((entry) => entry.id === id);
  if (!item) {
    renderRoute({ preserveScroll: true });
    return;
  }
  const ok = await confirmDialog({
    title: `Delete “${item.name}”?`,
    message: 'This password will be removed from your vault. This cannot be undone.',
    confirmLabel: 'Delete password',
    iconName: 'trash',
  });
  if (!ok) return;
  const result = V.deleteItem(state.data, id);
  await applyMutation(result, 'Password deleted.');
}

async function deleteNoteFlow(id) {
  const note = state.data.notes.find((entry) => entry.id === id);
  if (!note) {
    renderRoute({ preserveScroll: true });
    return;
  }
  const ok = await confirmDialog({
    title: `Delete “${note.title}”?`,
    message: 'This note will be removed from your vault. This cannot be undone.',
    confirmLabel: 'Delete note',
    iconName: 'trash',
  });
  if (!ok) return;
  const result = V.deleteNote(state.data, id);
  await applyMutation(result, 'Note deleted.');
}

async function toggleFavoriteFlow(id) {
  const item = state.data.items.find((entry) => entry.id === id);
  if (!item) return;
  const result = V.toggleFavorite(state.data, id);
  const changed = await applyMutation(result);
  if (!changed) return;
  if (currentRoute() !== 'favorites') {
    const selector = `.vault-item[data-id="${id}"] [data-action="toggle-favorite"]`;
    const target = document.querySelector(selector);
    if (target) target.focus({ preventScroll: true });
  }
  toast(item.favorite ? 'Removed from favourites.' : 'Added to favourites.', 'success');
}

function copyItemField(id, field) {
  const item = state.data.items.find((entry) => entry.id === id);
  if (!item) return;
  if (field === 'username') {
    if (!item.username) {
      toast('No username is saved for this password.', 'info');
      return;
    }
    copyText(item.username, 'Username');
    return;
  }
  copyText(item.password, 'Password');
}

/* ------------------------------------------------------------------ */
/* Master password, backup and clear flows                             */
/* ------------------------------------------------------------------ */

function openChangeMasterModal() {
  const html = `<form id="master-form" class="form" novalidate>
      <p class="info-box">Your vault will be locked with a new master password. Your passwords and notes stay the same.</p>
      <div class="field">
        <label for="master-old">Current master password</label>
        <input id="master-old" name="old" type="password" autocomplete="current-password" maxlength="256" autofocus>
        <p class="field-error" data-error="old" hidden></p>
      </div>
      <div class="field">
        <label for="master-new">New master password</label>
        <input id="master-new" name="new" type="password" autocomplete="new-password" maxlength="256" placeholder="At least ${V.MASTER_PASSWORD_MIN_LENGTH} characters">
        <div class="pw-meter" id="master-meter" aria-live="polite"></div>
        <p class="field-error" data-error="new" hidden></p>
      </div>
      <div class="field">
        <label for="master-confirm">Confirm new master password</label>
        <input id="master-confirm" name="confirm" type="password" autocomplete="new-password" maxlength="256">
        <p class="field-error" data-error="confirm" hidden></p>
      </div>
      <p class="field-error form-error" data-error="form" role="alert" hidden></p>
      <div class="form-actions">
        <button type="button" class="btn ghost" data-form-action="cancel">Cancel</button>
        <button type="submit" class="btn primary">Change master password</button>
      </div>
    </form>`;
  openModal({
    title: 'Change master password',
    subtitle: 'You need your current password to confirm this change.',
    html,
    size: 'sm',
    onMount(body, instance) {
      const form = body.querySelector('#master-form');
      const newInput = form.querySelector('#master-new');
      const meter = form.querySelector('#master-meter');
      newInput.addEventListener('input', () => {
        const meterHtml = passwordMeterHtml(newInput.value);
        meter.innerHTML = meterHtml;
        meter.hidden = !meterHtml;
      });
      form.querySelector('[data-form-action="cancel"]').addEventListener('click', () => instance.close('cancel'));
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        hideFormErrors(form);
        const oldPassword = form.elements.old.value;
        const newPassword = form.elements.new.value;
        const confirmPassword = form.elements.confirm.value;
        const errors = {};
        if (!oldPassword) errors.old = 'Enter your current master password.';
        if (!newPassword) errors.new = 'Choose a new master password.';
        else if (newPassword.length < V.MASTER_PASSWORD_MIN_LENGTH) errors.new = `Use at least ${V.MASTER_PASSWORD_MIN_LENGTH} characters.`;
        else if (newPassword.length > 256) errors.new = 'Use 256 characters or fewer.';
        else if (newPassword === oldPassword) errors.new = 'Choose a password that is different from the current one.';
        if (!errors.new && confirmPassword !== newPassword) errors.confirm = 'The two new passwords do not match.';
        if (!confirmPassword && !errors.new) errors.confirm = 'Type the new password again.';
        if (Object.keys(errors).length > 0) {
          showFormErrors(form, errors);
          return;
        }
        const submitBtn = form.querySelector('button[type="submit"]');
        setLoading(submitBtn, true, 'Re-encrypting vault…');
        try {
          await nextPaint();
          let changed;
          try {
            changed = await V.changeMasterPassword(state.blob, oldPassword, newPassword);
          } catch (error) {
            setLoading(submitBtn, false);
            if (error instanceof C.VaultError && error.code === 'WRONG_PASSWORD') {
              showFormErrors(form, { old: 'The current master password is not correct.' });
            } else {
              showFormErrors(form, { form: 'Could not change the master password. Your vault was not changed.' });
            }
            return;
          }
          try {
            localStorage.setItem(V.STORAGE_KEY, JSON.stringify(changed.blob));
          } catch {
            setLoading(submitBtn, false);
            showFormErrors(form, { form: 'Could not save the new vault. Browser storage may be full or blocked. Your vault was not changed.' });
            return;
          }
          state.blob = changed.blob;
          state.key = changed.key;
          state.data = changed.data;
          resetIdleTimer();
          instance.close('saved');
          renderRoute({ preserveScroll: true });
          toast('Master password changed. Use the new password the next time you unlock.', 'success');
        } finally {
          setLoading(submitBtn, false);
        }
      });
    },
  });
}

function recordBackupSaved() {
  state.settings.lastBackupAt = new Date().toISOString();
  saveSettings();
  if (state.data && (state.route === 'dashboard' || state.route === 'settings')) renderRoute({ preserveScroll: true });
}

function exportVault() {
  try {
    const backup = V.createBackup(state.blob);
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `securevault-backup-${stamp}.json`;
    const json = JSON.stringify(backup, null, 2);
    const native = globalThis.SecureVaultAndroid;
    if (native && typeof native.saveBackup === 'function') {
      // Android shell: the system file picker saves the backup file. The reminder
      // is updated only when the shell reports the result through backupResult().
      nativeBackupPending = true;
      try {
        native.saveBackup(filename, json);
      } catch {
        nativeBackupPending = false;
        throw new Error('NATIVE_SAVE_FAILED');
      }
      return;
    }
    const file = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(`Encrypted backup downloaded: ${filename}`, 'success');
    recordBackupSaved();
  } catch {
    toast('Could not create the backup file.', 'error');
  }
}

async function handleImportFile(file) {
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    toast('That file is too large to be a SecureVault backup (limit 5 MB).', 'error');
    return;
  }
  let text;
  try {
    text = await file.text();
  } catch {
    toast('Could not read that file.', 'error');
    return;
  }
  let backupBlob;
  try {
    backupBlob = V.parseBackup(text);
  } catch (error) {
    toast(error instanceof C.VaultError ? error.message : 'This file is not a valid SecureVault backup. Your vault was not changed.', 'error');
    return;
  }
  openImportModal(backupBlob);
}

function openImportModal(backupBlob) {
  const html = `<form id="import-form" class="form" novalidate>
      <p class="info-box">${icon('info')} The file is a valid encrypted backup. Enter the master password that was used when this backup was made.</p>
      <div class="field">
        <label for="import-password">Backup master password</label>
        <input id="import-password" name="password" type="password" autocomplete="current-password" maxlength="256" autofocus>
        <p class="field-error" data-error="password" hidden></p>
      </div>
      <p class="field-error form-error" data-error="form" role="alert" hidden></p>
      <div class="form-actions">
        <button type="button" class="btn ghost" data-form-action="cancel">Cancel</button>
        <button type="submit" class="btn primary">Unlock backup</button>
      </div>
    </form>`;
  openModal({
    title: 'Import encrypted backup',
    subtitle: 'Your current vault is replaced only after you confirm.',
    html,
    size: 'sm',
    onMount(body, instance) {
      const form = body.querySelector('#import-form');
      form.querySelector('[data-form-action="cancel"]').addEventListener('click', () => instance.close('cancel'));
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        hideFormErrors(form);
        const password = form.elements.password.value;
        if (!password) {
          showFormErrors(form, { password: 'Enter the backup’s master password.' });
          return;
        }
        const submitBtn = form.querySelector('button[type="submit"]');
        setLoading(submitBtn, true, 'Checking backup…');
        let opened;
        try {
          await nextPaint();
          opened = await C.unlockVaultBlob(password, backupBlob);
        } catch {
          setLoading(submitBtn, false);
          showFormErrors(form, { password: 'Wrong master password for this backup, or the file is damaged.' });
          return;
        }
        setLoading(submitBtn, false);
        instance.close('verified');
        const ok = await confirmDialog({
          title: 'Replace your vault with this backup?',
          message: 'All passwords and notes in this browser will be replaced by the backup. This cannot be undone.',
          confirmLabel: 'Replace vault',
          cancelLabel: 'Keep current vault',
          iconName: 'upload',
        });
        if (!ok) {
          toast('Import cancelled. Your vault was not changed.', 'info');
          return;
        }
        const nextData = V.sanitizeVault(opened.data);
        try {
          localStorage.setItem(V.STORAGE_KEY, JSON.stringify(backupBlob));
        } catch {
          toast('Could not save the imported vault. Browser storage is full or blocked.', 'error');
          return;
        }
        state.blob = backupBlob;
        state.key = opened.key;
        state.data = nextData;
        state.vaultFilter = { query: '', category: 'All' };
        state.notesFilter = { query: '', category: 'All' };
        resetIdleTimer();
        renderRoute();
        toast(`Backup imported: ${nextData.items.length} ${nextData.items.length === 1 ? 'password' : 'passwords'} and ${nextData.notes.length} ${nextData.notes.length === 1 ? 'note' : 'notes'}.`, 'success');
      });
    },
  });
}

async function clearVaultFlow() {
  const ok = await confirmDialog({
    title: 'Clear the whole vault?',
    message: 'This deletes the vault, all passwords and all notes from this browser. This cannot be undone. Export a backup first if you may need your data.',
    confirmLabel: 'Clear vault',
    requireText: 'DELETE',
    iconName: 'trash',
  });
  if (!ok) return;
  try {
    localStorage.removeItem(V.STORAGE_KEY);
  } catch {
    toast('Could not clear the vault. Browser storage is blocked.', 'error');
    return;
  }
  state.blob = null;
  state.key = null;
  state.data = null;
  showLock('create', { notice: 'Vault cleared. Create a new vault to start again.' });
  toast('Vault cleared.', 'success');
}

/* ------------------------------------------------------------------ */
/* View event delegation                                               */
/* ------------------------------------------------------------------ */

async function handleViewClick(event) {
  const target = event.target.closest('[data-action]');
  const view = document.getElementById('view');
  if (!target || !view || !view.contains(target)) return;
  const action = target.dataset.action;
  const id = target.dataset.id;

  switch (action) {
    case 'add-item':
      openItemModal();
      break;
    case 'edit-item': {
      const item = state.data?.items.find((entry) => entry.id === id);
      if (item) openItemModal(item);
      break;
    }
    case 'delete-item':
      await deleteItemFlow(id);
      break;
    case 'toggle-reveal':
      toggleReveal(id);
      break;
    case 'copy-username':
      copyItemField(id, 'username');
      break;
    case 'copy-password':
      copyItemField(id, 'password');
      break;
    case 'toggle-favorite':
      await toggleFavoriteFlow(id);
      break;
    case 'clear-vault-filters':
      state.vaultFilter = { query: '', category: 'All' };
      renderRoute({ preserveScroll: true });
      break;
    case 'filter-category': {
      state.vaultFilter = { query: '', category: target.dataset.category || 'All' };
      if (currentRoute() === 'passwords') renderRoute();
      else location.hash = '#/passwords';
      break;
    }
    case 'scroll-to': {
      const section = document.getElementById(target.dataset.target || '');
      if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      break;
    }
    case 'gen-generate':
      regeneratePasswords();
      break;
    case 'gen-copy': {
      const index = Number(target.dataset.index);
      const password = state.generator.results[index];
      if (typeof password === 'string') copyText(password, 'Generated password');
      break;
    }
    case 'add-note':
      openNoteModal();
      break;
    case 'edit-note': {
      const note = state.data?.notes.find((entry) => entry.id === id);
      if (note) openNoteModal(note);
      break;
    }
    case 'delete-note':
      await deleteNoteFlow(id);
      break;
    case 'copy-note': {
      const note = state.data?.notes.find((entry) => entry.id === id);
      if (note) copyText(note.content, 'Note');
      break;
    }
    case 'clear-notes-filters':
      state.notesFilter = { query: '', category: 'All' };
      renderRoute({ preserveScroll: true });
      break;
    case 'change-master':
      openChangeMasterModal();
      break;
    case 'export-vault':
      exportVault();
      break;
    case 'import-vault': {
      const input = document.getElementById('import-file');
      if (input) {
        input.value = '';
        input.click();
      }
      break;
    }
    case 'clear-vault':
      await clearVaultFlow();
      break;
    case 'set-theme':
      setTheme(target.dataset.theme);
      break;
    default:
      break;
  }
}

function handleViewInput(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (target.matches('[data-search="vault"]')) {
    state.vaultFilter.query = target.value;
    refreshVaultList();
    return;
  }
  if (target.matches('[data-search="notes"]')) {
    state.notesFilter.query = target.value;
    refreshNotesList();
    return;
  }
  if (target.matches('input[type="range"][data-gen="length"]')) {
    state.generator.length = Number(target.value);
    regeneratePasswords();
  }
}

function handleViewChange(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  if (target.matches('[data-filter="vault-category"]')) {
    state.vaultFilter.category = target.value;
    refreshVaultList();
    return;
  }
  if (target.matches('[data-filter="notes-category"]')) {
    state.notesFilter.category = target.value;
    refreshNotesList();
    return;
  }
  if (target.matches('[data-gen]')) {
    const key = target.dataset.gen;
    if (!key || key === 'length') return;
    if (target.type === 'checkbox') state.generator[key] = target.checked;
    else if (key === 'count') state.generator.count = Number(target.value);
    regeneratePasswords();
    return;
  }
  if (target.matches('[data-setting]')) {
    const key = target.dataset.setting;
    state.settings[key] = Number(target.value);
    state.settings = V.sanitizeSettings(state.settings);
    saveSettings();
    if (key === 'autoLockSeconds') {
      lastActivityAt = Date.now();
      resetIdleTimer();
    }
    toast('Setting saved.', 'success');
    return;
  }
  if (target.id === 'import-file' && target instanceof HTMLInputElement) {
    const file = target.files && target.files[0];
    target.value = '';
    handleImportFile(file);
  }
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

function hydrateStaticIcons() {
  document.querySelectorAll('[data-icon]').forEach((el) => {
    if (el.firstElementChild) return;
    el.innerHTML = icon(el.dataset.icon);
  });
}

function bindStaticEvents() {
  document.getElementById('theme-toggle').addEventListener('click', () => {
    setTheme(state.settings.theme === 'dark' ? 'light' : 'dark');
  });
  document.getElementById('lock-btn').addEventListener('click', () => lock('manual'));
  document.getElementById('sidebar-lock').addEventListener('click', () => lock('manual'));
  document.getElementById('menu-btn').addEventListener('click', openSidebar);
  document.getElementById('sidebar-close').addEventListener('click', closeSidebar);
  document.getElementById('sidebar-scrim').addEventListener('click', closeSidebar);
  document.getElementById('nav').addEventListener('click', (event) => {
    if (event.target.closest('a.nav-item')) closeSidebar();
  });

  document.getElementById('view').addEventListener('click', (event) => {
    handleViewClick(event);
  });
  document.getElementById('view').addEventListener('input', handleViewInput);
  document.getElementById('view').addEventListener('change', handleViewChange);

  window.addEventListener('hashchange', () => {
    if (state.data) renderRoute();
    else closeSidebar();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      const sidebar = document.getElementById('sidebar');
      if (sidebar && sidebar.classList.contains('open') && !activeModal) closeSidebar();
    }
  });

  const activityEvents = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'input', 'focusin'];
  for (const name of activityEvents) {
    document.addEventListener(name, noteActivity, { passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) lockIfIdle();
  });
}

function lockIfIdle() {
  if (!state.key) return;
  const timeoutMs = state.settings.autoLockSeconds * 1000;
  if (timeoutMs > 0 && Date.now() - lastActivityAt >= timeoutMs) lock('idle');
}

/* Optional hooks for the Android shell (android/). They do nothing in a browser. */
globalThis.SecureVaultNative = {
  checkIdle() {
    lockIfIdle();
  },
  backupResult(ok, message) {
    const wasPending = nativeBackupPending;
    nativeBackupPending = false;
    // Mark the backup only when the Android file picker really saved the file.
    // A cancelled or failed save must keep the reminder visible.
    if (wasPending && ok) recordBackupSaved();
    toast(message || (ok ? 'Encrypted backup saved.' : 'Backup not saved.'), ok ? 'success' : 'info');
  },
};

function bindLockScreen() {
  document.getElementById('create-form').addEventListener('submit', handleCreate);
  document.getElementById('unlock-form').addEventListener('submit', handleUnlock);
  document.getElementById('create-password').addEventListener('input', updateCreateMeter);

  document.querySelectorAll('[data-pw-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const input = document.getElementById(button.dataset.pwToggle);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.innerHTML = icon(show ? 'eye-off' : 'eye');
      button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      button.title = show ? 'Hide password' : 'Show password';
      input.focus();
    });
  });

  const forgotBtn = document.getElementById('forgot-link');
  forgotBtn.addEventListener('click', () => {
    const info = document.getElementById('forgot-info');
    const open = info.hidden;
    info.hidden = !open;
    forgotBtn.setAttribute('aria-expanded', String(open));
  });

  document.getElementById('lock-reset').addEventListener('click', clearDamagedVault);
}

function showFatal(message) {
  document.getElementById('lock-loading').hidden = true;
  document.getElementById('lock-fatal').hidden = false;
  document.getElementById('lock-fatal-text').textContent = message;
}

function registerOfflineWorker() {
  // The Android shell already keeps every file on the device and has no network permission.
  if (globalThis.SecureVaultAndroid) return;
  if (!('serviceWorker' in navigator) || !globalThis.isSecureContext) return;

  const bar = document.getElementById('update-bar');
  const reloadBtn = document.getElementById('update-reload');
  let reloadRequested = false;

  // A newer worker is installed and waiting. Show the bar and let the user choose
  // when to switch; open forms and the unlocked vault are not thrown away.
  const showUpdateBar = (worker) => {
    if (!bar || !worker) return;
    if (reloadBtn) reloadBtn.disabled = false;
    bar.hidden = false;
  };

  if (reloadBtn) {
    reloadBtn.addEventListener('click', () => {
      reloadBtn.disabled = true;
      navigator.serviceWorker.getRegistration().then((registration) => {
        const waiting = registration && registration.waiting;
        if (!waiting) {
          globalThis.location.reload();
          return;
        }
        reloadRequested = true;
        waiting.postMessage({ type: 'SKIP_WAITING' });
      }).catch(() => globalThis.location.reload());
    });
  }

  // Reload only after the user clicked Reload. The first install also fires this
  // event (clients.claim), and that must not reload the page.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadRequested) globalThis.location.reload();
  });

  const start = () => {
    navigator.serviceWorker.register('sw.js').then((registration) => {
      // A newer worker may already be waiting, for example after a page reload.
      if (registration.waiting && navigator.serviceWorker.controller) showUpdateBar(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          // "installed" while an old worker still controls this page means a newer
          // version is ready and waiting for the user.
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            showUpdateBar(registration.waiting || worker);
          }
        });
      });
    }).catch(() => {
      // The offline copy is optional. The app still works without it.
    });
  };
  if (document.readyState === 'complete') start();
  else globalThis.addEventListener('load', start, { once: true });
}

function boot() {
  hydrateStaticIcons();
  renderNav();
  loadSettings();
  applyTheme();
  bindStaticEvents();
  bindLockStage();
  bindLockScreen();
  registerOfflineWorker();

  idleTimer = V.createIdleTimer({
    getTimeoutMs: () => state.settings.autoLockSeconds * 1000,
    onTimeout: () => {
      if (state.key) lock('idle');
    },
  });

  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    showFatal('SecureVault needs a modern browser with the Web Crypto API. Open it on http://localhost or over HTTPS.');
    return;
  }

  const raw = readStorage(V.STORAGE_KEY);
  if (raw) {
    try {
      const blob = JSON.parse(raw);
      C.validateBlob(blob);
      state.blob = blob;
      showLock('unlock');
      return;
    } catch {
      showLock('unlock', { corrupt: true });
      return;
    }
  }
  showLock('create');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

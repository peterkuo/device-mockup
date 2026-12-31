'use strict';

const el = id => document.getElementById(id);
const storageKey = 'device-mockup.language';
const settingsKey = 'device-mockup.settings.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const toastUndo = el('toastUndo');
const stageCanvas = el('stageCanvas');
const dropZone = el('dropZone');
const dropOverlay = el('dropOverlay');

const DEFAULTS = Object.freeze({
  schemaVersion: 1,
  device: 'pair',
  finish: 'graphite',
  fit: 'cover',
  ratio: '16:10',
  bg: 'sage',
  colorA: '#dce6de',
  colorB: '#9db4a5',
  gradAngle: 135,
  shadowAngle: 135,
  shadowStrength: 65,
  scale: 84,
  exportScale: 1,
  sampleVariant: 0
});

let state = { ...DEFAULTS };
let activeTab = 'device';
let customImageA = null;
let customImageB = null;
let hasCustomImage = false;
let sampleLandscape = null;
let samplePortrait = null;
let samplePortraitAlt = null;
let renderRaf = 0;
let toastTimer = 0;
let pendingUndoFn = null;

function currentLang() {
  return document.documentElement.lang || 'en';
}

function tr(key) {
  const dict = messages[currentLang()] || messages.en;
  return dict[key] ?? messages.en[key] ?? key;
}

function showToast(message, options = {}) {
  if (!toast) return;
  clearTimeout(toastTimer);
  const duration = options.durationMs ?? (options.onUndo ? 4000 : 1800);
  pendingUndoFn = typeof options.onUndo === 'function' ? options.onUndo : null;
  if (toastText) toastText.textContent = String(message ?? '');
  if (toastUndo) {
    toastUndo.hidden = !pendingUndoFn;
    toastUndo.textContent = tr('undo');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, duration);
}

function hideToast() {
  clearTimeout(toastTimer);
  pendingUndoFn = null;
  if (!toast) return;
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

if (toastUndo) {
  toastUndo.onclick = () => {
    const fn = pendingUndoFn;
    hideToast();
    if (fn) fn();
  };
}

// Safe settings persistence (schema-versioned, survives Safari private mode & corrupt JSON).
function loadSettings() {
  try {
    const raw = localStorage.getItem(settingsKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return sanitizeSettings(parsed);
  } catch {
    return {};
  }
}

function saveSettings() {
  try {
    localStorage.setItem(settingsKey, JSON.stringify(state));
  } catch {}
}

function sanitizeSettings(obj) {
  const out = {};
  if (['phone', 'laptop', 'tablet', 'browser', 'pair', 'dual'].includes(obj.device)) out.device = obj.device;
  if (['graphite', 'silver', 'sand'].includes(obj.finish)) out.finish = obj.finish;
  if (['cover', 'contain'].includes(obj.fit)) out.fit = obj.fit;
  if (Object.hasOwn(MockupEngine.RATIOS, obj.ratio)) out.ratio = obj.ratio;
  if (obj.bg === 'custom' || Object.hasOwn(MockupEngine.BACKDROPS, obj.bg)) out.bg = obj.bg;
  if (/^#[0-9a-f]{6}$/i.test(String(obj.colorA || ''))) out.colorA = String(obj.colorA);
  if (/^#[0-9a-f]{6}$/i.test(String(obj.colorB || ''))) out.colorB = String(obj.colorB);
  if (Number.isFinite(Number(obj.gradAngle))) out.gradAngle = clamp(Math.round(Number(obj.gradAngle)), 0, 360);
  if (Number.isFinite(Number(obj.shadowAngle))) out.shadowAngle = clamp(Math.round(Number(obj.shadowAngle)), 0, 360);
  if (Number.isFinite(Number(obj.shadowStrength))) out.shadowStrength = clamp(Math.round(Number(obj.shadowStrength)), 0, 100);
  if (Number.isFinite(Number(obj.scale))) out.scale = clamp(Math.round(Number(obj.scale)), 55, 100);
  if (Number(obj.exportScale) === 1 || Number(obj.exportScale) === 2) out.exportScale = Number(obj.exportScale);
  if (Number.isInteger(Number(obj.sampleVariant))) out.sampleVariant = ((Number(obj.sampleVariant) % 3) + 3) % 3;
  return out;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Parse non-private style preset params from URL hash (R053 share links).
function loadHashPreset() {
  const hash = location.hash.replace(/^#/, '');
  if (!hash) return {};
  const params = new URLSearchParams(hash);
  const raw = {};
  for (const key of ['device', 'finish', 'fit', 'ratio', 'bg', 'colorA', 'colorB', 'gradAngle', 'shadowAngle', 'shadowStrength', 'scale']) {
    if (params.has(key)) raw[key] = params.get(key);
  }
  return sanitizeSettings(raw);
}

// Language setup (follows languages.md strict priority).
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
const versionEl = el('version');
if (versionEl) versionEl.textContent = RELEASE + ' · Beta';

language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function setRichText(node, raw) {
  if (!node) return;
  const parts = String(raw || '').split('**');
  node.textContent = '';
  parts.forEach((seg, i) => {
    if (!seg) return;
    if (i % 2 === 1) {
      const strong = document.createElement('strong');
      strong.textContent = seg;
      node.append(strong);
    } else {
      node.append(document.createTextNode(seg));
    }
  });
}

function translate() {
  const code = choice || detectLanguage(navigator.languages, navigator.language);
  const t = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appName || 'Device Mockup';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id] || id);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    const val = t[key] ?? messages.en[key] ?? '';
    if (val.includes('**')) setRichText(node, val);
    else node.textContent = val;
  }
  const dial = el('angleDial');
  if (dial) dial.setAttribute('aria-label', t.angleLabel || 'Shadow angle');
  if (stageCanvas) stageCanvas.setAttribute('aria-label', t.previewAlt || 'Device mockup preview');
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'device-mockup', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => {
  if (!choice) translate();
});

el('help').onclick = () => dialog.showModal();

// Global error safety net (design.md defensive frontend).
window.addEventListener('error', () => {
  showToast(tr('unexpectedErr'), { durationMs: 3600 });
});
window.addEventListener('unhandledrejection', () => {
  showToast(tr('unexpectedErr'), { durationMs: 3600 });
});

function rebuildSamples() {
  sampleLandscape = MockupEngine.createSampleCanvas(state.sampleVariant, false);
  samplePortrait = MockupEngine.createSampleCanvas(state.sampleVariant, true);
  samplePortraitAlt = MockupEngine.createSampleCanvas((state.sampleVariant + 1) % 3, true);
}

function updateDialVisual() {
  const rad = (state.shadowAngle * Math.PI) / 180;
  const r = 23;
  const x = (32 + Math.cos(rad) * r).toFixed(1);
  const y = (32 + Math.sin(rad) * r).toFixed(1);
  const ray = el('dialRay');
  const knob = el('dialKnob');
  const dial = el('angleDial');
  if (ray) {
    ray.setAttribute('x2', x);
    ray.setAttribute('y2', y);
  }
  if (knob) {
    knob.setAttribute('cx', x);
    knob.setAttribute('cy', y);
  }
  if (dial) dial.setAttribute('aria-valuenow', String(state.shadowAngle));
}

function syncUI() {
  document.querySelectorAll('[data-device]').forEach(btn => {
    btn.setAttribute('aria-checked', String(btn.dataset.device === state.device));
  });
  document.querySelectorAll('[data-finish]').forEach(btn => {
    btn.setAttribute('aria-checked', String(btn.dataset.finish === state.finish));
  });
  document.querySelectorAll('[data-fit]').forEach(btn => {
    btn.setAttribute('aria-checked', String(btn.dataset.fit === state.fit));
  });
  document.querySelectorAll('[data-ratio]').forEach(btn => {
    btn.setAttribute('aria-checked', String(btn.dataset.ratio === state.ratio));
  });
  document.querySelectorAll('[data-bg]').forEach(btn => {
    btn.setAttribute('aria-checked', String(btn.dataset.bg === state.bg));
  });
  document.querySelectorAll('[data-scale]').forEach(btn => {
    btn.setAttribute('aria-checked', String(Number(btn.dataset.scale) === state.exportScale));
  });

  const isDual = state.device === 'pair' || state.device === 'dual';
  el('uploadB').hidden = !isDual;
  hasCustomImage = Boolean(customImageA || customImageB);
  el('clearImage').hidden = !hasCustomImage;

  el('colorA').value = state.colorA;
  el('colorB').value = state.colorB;
  el('gradAngle').value = String(state.gradAngle);
  el('shadowAngle').value = String(state.shadowAngle);
  el('shadowStrength').value = String(state.shadowStrength);
  el('deviceScale').value = String(state.scale);

  el('angleVal').textContent = state.shadowAngle + '°';
  el('shadowVal').textContent = state.shadowStrength + '%';
  el('scaleVal').textContent = state.scale + '%';
  updateDialVisual();

  dropZone.classList.toggle('is-alpha', state.bg === 'transparent');

  const dims = MockupEngine.getOutputDimensions(state.ratio, state.exportScale);
  el('dimensions').textContent = `${dims.w} × ${dims.h} px`;

  const customRow = el('customBgRow');
  const toggleBtn = el('toggleCustomBg');
  if (state.bg === 'custom' && customRow.hidden) {
    customRow.hidden = false;
    toggleBtn.setAttribute('aria-expanded', 'true');
  }
}

function scheduleRender() {
  if (renderRaf) return;
  renderRaf = requestAnimationFrame(() => {
    renderRaf = 0;
    MockupEngine.renderMockup(
      stageCanvas,
      state,
      { imageA: customImageA, imageB: customImageB, sampleLandscape, samplePortrait, samplePortraitAlt },
      1
    );
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && renderRaf) {
    cancelAnimationFrame(renderRaf);
    renderRaf = 0;
  }
});

// Wire controls
document.querySelectorAll('[data-device]').forEach(btn => {
  btn.onclick = () => {
    state.device = btn.dataset.device;
    saveSettings();
    syncUI();
    scheduleRender();
  };
});

document.querySelectorAll('[data-finish]').forEach(btn => {
  btn.onclick = () => {
    state.finish = btn.dataset.finish;
    saveSettings();
    syncUI();
    scheduleRender();
  };
});

document.querySelectorAll('[data-fit]').forEach(btn => {
  btn.onclick = () => {
    state.fit = btn.dataset.fit;
    saveSettings();
    syncUI();
    scheduleRender();
  };
});

document.querySelectorAll('[data-ratio]').forEach(btn => {
  btn.onclick = () => {
    state.ratio = btn.dataset.ratio;
    saveSettings();
    syncUI();
    scheduleRender();
  };
});

document.querySelectorAll('[data-bg]').forEach(btn => {
  btn.onclick = () => {
    state.bg = btn.dataset.bg;
    const preset = MockupEngine.BACKDROPS[state.bg];
    if (preset && preset.a) {
      state.colorA = preset.a;
      state.colorB = preset.b;
      state.gradAngle = preset.angle;
    }
    saveSettings();
    syncUI();
    scheduleRender();
  };
});

document.querySelectorAll('[data-scale]').forEach(btn => {
  btn.onclick = () => {
    state.exportScale = Number(btn.dataset.scale) === 2 ? 2 : 1;
    saveSettings();
    syncUI();
  };
});

el('toggleCustomBg').onclick = () => {
  const row = el('customBgRow');
  const nextHidden = !row.hidden;
  row.hidden = nextHidden;
  el('toggleCustomBg').setAttribute('aria-expanded', String(!nextHidden));
  if (!nextHidden && state.bg !== 'custom') {
    state.bg = 'custom';
    saveSettings();
    syncUI();
    scheduleRender();
  }
};

function onCustomBgInput() {
  state.bg = 'custom';
  state.colorA = el('colorA').value;
  state.colorB = el('colorB').value;
  state.gradAngle = Number(el('gradAngle').value);
  saveSettings();
  syncUI();
  scheduleRender();
}
el('colorA').addEventListener('input', onCustomBgInput);
el('colorB').addEventListener('input', onCustomBgInput);
el('gradAngle').addEventListener('input', onCustomBgInput);

el('shadowAngle').addEventListener('input', e => {
  state.shadowAngle = Number(e.target.value);
  saveSettings();
  el('angleVal').textContent = state.shadowAngle + '°';
  updateDialVisual();
  scheduleRender();
});

el('shadowStrength').addEventListener('input', e => {
  state.shadowStrength = Number(e.target.value);
  saveSettings();
  el('shadowVal').textContent = state.shadowStrength + '%';
  scheduleRender();
});

el('deviceScale').addEventListener('input', e => {
  state.scale = Number(e.target.value);
  saveSettings();
  el('scaleVal').textContent = state.scale + '%';
  scheduleRender();
});

// Interactive circular shadow angle dial (pointer + keyboard).
const dial = el('angleDial');
let dialDragging = false;
function setAngleFromPointer(clientX, clientY) {
  const rect = dial.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let deg = Math.round((Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI);
  if (deg < 0) deg += 360;
  state.shadowAngle = deg;
  el('shadowAngle').value = String(deg);
  el('angleVal').textContent = deg + '°';
  updateDialVisual();
  saveSettings();
  scheduleRender();
}
dial.addEventListener('pointerdown', e => {
  dialDragging = true;
  if (dial.setPointerCapture) {
    try { dial.setPointerCapture(e.pointerId); } catch {}
  }
  setAngleFromPointer(e.clientX, e.clientY);
});
dial.addEventListener('pointermove', e => {
  if (!dialDragging) return;
  setAngleFromPointer(e.clientX, e.clientY);
});
dial.addEventListener('pointerup', () => { dialDragging = false; });
dial.addEventListener('pointercancel', () => { dialDragging = false; });
dial.addEventListener('keydown', e => {
  const step = e.shiftKey ? 15 : 5;
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
    e.preventDefault();
    state.shadowAngle = (state.shadowAngle + step) % 360;
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
    e.preventDefault();
    state.shadowAngle = (state.shadowAngle - step + 360) % 360;
  } else {
    return;
  }
  el('shadowAngle').value = String(state.shadowAngle);
  el('angleVal').textContent = state.shadowAngle + '°';
  updateDialVisual();
  saveSettings();
  scheduleRender();
});

// Mobile tabs
document.querySelectorAll('[data-tab]').forEach(btn => {
  btn.onclick = () => {
    activeTab = btn.dataset.tab;
    document.querySelectorAll('[data-tab]').forEach(t => {
      t.setAttribute('aria-selected', String(t.dataset.tab === activeTab));
    });
    document.querySelectorAll('[data-panel]').forEach(p => {
      p.classList.toggle('is-active', p.dataset.panel === activeTab);
    });
  };
});

// Image upload / drop / paste
async function applyImageFile(file, slot) {
  try {
    const decoded = await MockupEngine.decodeAndClampImage(file, 2400);
    if (slot === 'B') customImageB = decoded;
    else customImageA = decoded;
    syncUI();
    scheduleRender();
    showToast(tr('imageLoaded'));
  } catch {
    showToast(tr('imageError'), { durationMs: 2800 });
  }
}

el('uploadA').onclick = () => el('fileInputA').click();
el('uploadB').onclick = () => el('fileInputB').click();
el('fileInputA').onchange = e => {
  const file = e.target.files?.[0];
  if (file) applyImageFile(file, 'A');
  e.target.value = '';
};
el('fileInputB').onchange = e => {
  const file = e.target.files?.[0];
  if (file) applyImageFile(file, 'B');
  e.target.value = '';
};

el('cycleSample').onclick = () => {
  state.sampleVariant = (state.sampleVariant + 1) % 3;
  rebuildSamples();
  customImageA = null;
  customImageB = null;
  saveSettings();
  syncUI();
  scheduleRender();
  showToast(tr('sampleChanged'));
};

el('clearImage').onclick = () => {
  const prevA = customImageA;
  const prevB = customImageB;
  customImageA = null;
  customImageB = null;
  syncUI();
  scheduleRender();
  showToast(tr('imageCleared'), {
    onUndo: () => {
      customImageA = prevA;
      customImageB = prevB;
      syncUI();
      scheduleRender();
    }
  });
};

el('resetControls').onclick = () => {
  const snapshot = { ...state };
  state = { ...DEFAULTS, sampleVariant: snapshot.sampleVariant };
  el('customBgRow').hidden = true;
  el('toggleCustomBg').setAttribute('aria-expanded', 'false');
  saveSettings();
  syncUI();
  scheduleRender();
  showToast(tr('resetDone'), {
    onUndo: () => {
      state = snapshot;
      saveSettings();
      syncUI();
      scheduleRender();
    }
  });
};

// Drag & Drop across the stage
let dragDepth = 0;
dropZone.addEventListener('dragenter', e => {
  e.preventDefault();
  dragDepth++;
  dropZone.classList.add('is-drag');
  dropOverlay.hidden = false;
});
dropZone.addEventListener('dragover', e => {
  e.preventDefault();
});
dropZone.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) {
    dropZone.classList.remove('is-drag');
    dropOverlay.hidden = true;
  }
});
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dragDepth = 0;
  dropZone.classList.remove('is-drag');
  dropOverlay.hidden = true;
  const files = [...(e.dataTransfer?.files || [])].filter(f => f.type.startsWith('image/'));
  if (!files.length) {
    showToast(tr('imageError'));
    return;
  }
  applyImageFile(files[0], 'A');
  if (files[1] && (state.device === 'pair' || state.device === 'dual')) {
    applyImageFile(files[1], 'B');
  }
});

// Paste image from clipboard (Ctrl+V / ⌘V)
window.addEventListener('paste', e => {
  const items = [...(e.clipboardData?.items || [])];
  const imgItem = items.find(i => i.type && i.type.startsWith('image/'));
  if (!imgItem) return;
  const file = imgItem.getAsFile();
  if (file) {
    e.preventDefault();
    applyImageFile(file, 'A');
  }
});

// High-DPI export helper
function buildExportBlob() {
  return new Promise((resolve, reject) => {
    const out = document.createElement('canvas');
    MockupEngine.renderMockup(
      out,
      state,
      { imageA: customImageA, imageB: customImageB, sampleLandscape, samplePortrait, samplePortraitAlt },
      state.exportScale
    );
    out.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(Error('Export failed'));
    }, 'image/png');
  });
}

el('exportPng').onclick = async () => {
  const btn = el('exportPng');
  btn.disabled = true;
  try {
    const blob = await buildExportBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `device-mockup-${state.device}-${state.ratio.replace(':', 'x')}.png`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast(tr('downloadedPng'));
  } catch {
    showToast(tr('exportError'), { durationMs: 2800 });
  } finally {
    btn.disabled = false;
  }
};

el('copyImage').onclick = async () => {
  try {
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
      throw Error('Unsupported');
    }
    const blob = await buildExportBlob();
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    showToast(tr('copiedPng'));
  } catch {
    showToast(tr('copyUnsupported'), { durationMs: 2800 });
  }
};

// R053 Share preset link (zero user image bytes, readable summary + URL).
el('sharePreset').onclick = async () => {
  const params = new URLSearchParams({
    device: state.device,
    finish: state.finish,
    fit: state.fit,
    ratio: state.ratio,
    bg: state.bg,
    shadowAngle: String(state.shadowAngle),
    shadowStrength: String(state.shadowStrength),
    scale: String(state.scale)
  });
  if (state.bg === 'custom') {
    params.set('colorA', state.colorA);
    params.set('colorB', state.colorB);
    params.set('gradAngle', String(state.gradAngle));
  }
  const base = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/device-mockup/'
    : location.origin + location.pathname;
  const shareUrl = `${base}#${params.toString()}`;
  const summary = `${tr('appName')} — ${tr('dev' + state.device[0].toUpperCase() + state.device.slice(1))} · ${state.ratio} · ${state.shadowAngle}°`;

  if (navigator.share) {
    try {
      await navigator.share({ title: tr('appName'), text: summary, url: shareUrl });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(`${summary}\n${shareUrl}`);
      showToast(tr('linkCopied'));
      return;
    }
  } catch {}
  showToast(shareUrl, { durationMs: 3600 });
};

// Initialize state: defaults -> saved settings -> URL hash preset
state = { ...DEFAULTS, ...loadSettings(), ...loadHashPreset() };
rebuildSamples();
translate();
syncUI();
scheduleRender();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();

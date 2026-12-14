import '@fontsource-variable/source-sans-3/wght.css';
import '@awesome.me/webawesome/dist/styles/themes/default.css';
import '@awesome.me/webawesome/dist/components/slider/slider.js';
import '@awesome.me/webawesome/dist/components/radio-group/radio-group.js';
import '@awesome.me/webawesome/dist/components/radio/radio.js';
import '@awesome.me/webawesome/dist/components/select/select.js';
import '@awesome.me/webawesome/dist/components/option/option.js';
import '@awesome.me/webawesome/dist/components/drawer/drawer.js';
import '@awesome.me/webawesome/dist/components/dialog/dialog.js';
import './styles.css';

import { T, type Lang, type Strings } from './i18n';
import { parse, inline, wordCount, titleOf, esc } from './parse';
import {
  loadSettings,
  saveSettings,
  loadScripts,
  saveScripts,
  makeScript,
  fromHash,
  toHash,
  type Settings,
  type Script,
  type Width,
  type Theme,
} from './store';

// ---------- helpers ----------
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
type WaValue = HTMLElement & { value: string | number; label?: string; open?: boolean };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const wideScreen = matchMedia('(min-width: 900px)');
const WIDTHS: Record<Width, string> = { narrow: '640px', medium: '860px', wide: '1100px' };

// ---------- theme follows the system ----------
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const html = document.documentElement;
  const dark = st.theme === 'dark' || st.theme === 'hc' || (st.theme === 'auto' && darkQuery.matches);
  html.classList.toggle('wa-dark', dark);
  html.classList.toggle('wa-light', !dark);
  html.classList.toggle('hc', st.theme === 'hc');
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('media', 'all'));
  const bg = st.theme === 'hc' ? '#000000' : dark ? '#0e0e0e' : '#ffffff';
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  metas.forEach((m, i) => (i === 0 ? m.setAttribute('content', bg) : m.remove()));
}
// ---------- state ----------
let st: Settings = loadSettings();
applyTheme();
darkQuery.addEventListener('change', applyTheme);
const fromLink = fromHash(location.hash, st);
if (fromLink) {
  st = fromLink;
  saveSettings(st);
  applyTheme();
  history.replaceState(null, '', location.pathname + location.search);
}
let { scripts, current } = loadScripts();
const L = (): Strings => T[st.ui];
const cur = (): Script => scripts.find((s) => s.id === current)!;
const persist = () => saveScripts(scripts, current);

// ---------- settings controls: one set, moved between header and drawer ----------
const tpl = $<HTMLTemplateElement>('settings-tpl');
const settingsEl = tpl.content.firstElementChild!.cloneNode(true) as HTMLElement;
$('drawer-slot').append(settingsEl);
const core = $('core');
const more = $('more');
function placeCore() {
  if (wideScreen.matches) $('inline-slot').append(core);
  else more.before(core);
}
placeCore();
wideScreen.addEventListener('change', placeCore);

const fsEl = $<WaValue>('fs');
const lhEl = $<WaValue>('lh');
const wpmEl = $<WaValue>('wpm');
const lineEl = $<WaValue>('line');
const cdEl = $<WaValue>('cd');
const widthEl = $<WaValue>('width');
const ltrEl = $<WaValue>('ltr');
const wspEl = $<WaValue>('wsp');
const dimEl = $<WaValue>('dim');
const themeEl = $<WaValue>('theme');
const drawer = $<WaValue>('drawer');
const dialog = $<WaValue>('confirm');
const select = $<WaValue>('script-list');
const textEl = $<HTMLTextAreaElement>('text');

// ---------- text, counts ----------
function timeStr(w: number): string {
  const s = (w / st.wpm) * 60;
  const n = s < 90 ? `${Math.max(10, Math.round(s / 10) * 10)} ${L().secs}` : `${(s / 60).toFixed(1).replace('.', st.ui === 'fr' ? ',' : '.')} ${L().mins}`;
  return `${n}, ${st.wpm} ${L().wpm}`;
}
function counts() {
  const w = wordCount(textEl.value);
  $('count').textContent = w ? `${w} ${L().words} · ${timeStr(w)}` : '';
}
function meta() {
  const w = wordCount(textEl.value);
  $('meta').textContent = `${w} ${L().words} · ${timeStr(w)}`;
}

function renderScriptList() {
  select.innerHTML = scripts
    .slice()
    .sort((a, b) => b.updated - a.updated)
    .map((s) => `<wa-option value="${s.id}">${esc(titleOf(s.text, L().untitled))}</wa-option>`)
    .join('');
  select.value = current;
  ($('delete') as HTMLButtonElement).disabled = scripts.length < 2 && !cur().text;
}

function setText(t: string) {
  textEl.value = t;
  const s = cur();
  s.text = t;
  s.updated = Date.now();
  persist();
  counts();
  renderScriptList();
}

// ---------- UI strings ----------
function ui() {
  const l = L();
  document.documentElement.lang = st.ui;
  const text: Record<string, string> = {
    't-h1': l.h1,
    't-lead': l.lead,
    go: l.go,
    't-file': l.file,
    sample: l.sample,
    clear: l.clear,
    edit: l.edit,
    'open-settings': l.settings,
    't-priv': l.priv,
    't-remote': l.remote,
    't-text-label': l.ph,
    new: l.newScript,
    export: l.exportMd,
    delete: l.del,
    't-del-body': l.delBody,
    'del-cancel': l.cancel,
    'del-ok': l.del,
    'copy-link': l.copyLink,
    't-narrow-hint': l.narrowHint,
    'cd-0': l.off,
    'w-narrow': l.narrow,
    'w-medium': l.medium,
    'w-wide': l.wide,
    'dim-on': l.on,
    'dim-off': l.off,
    'th-auto': l.thAuto,
    'th-light': l.thLight,
    'th-dark': l.thDark,
    'th-hc': l.thHc,
    't-skip': st.ui === 'fr' ? 'Aller au contenu' : 'Skip to content',
  };
  for (const [id, v] of Object.entries(text)) $(id).textContent = v;
  $('play').textContent = playing() ? l.pause : l.play;
  textEl.placeholder = l.ph;
  $('rules').innerHTML = l.rules.map((r) => `<li>${esc(r)}</li>`).join('');
  select.label = l.scripts;
  drawer.label = l.settings;
  dialog.label = l.delTitle;
  cdEl.label = l.countdown;
  widthEl.label = l.width;
  dimEl.label = l.dim;
  themeEl.label = l.theme;
  $('lang').setAttribute('aria-label', l.langLabel);
  document.querySelectorAll<HTMLButtonElement>('[data-ui]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ui === st.ui)));
  $('copied').textContent = '';
  labels();
  counts();
  renderScriptList();
  if (!$('view').hidden) meta();
}

function labels() {
  const l = L();
  fsEl.label = `${l.size} · ${st.fs}px`;
  lhEl.label = `${l.lh} · ${st.lh.toFixed(1)}`;
  wpmEl.label = `${l.sp} · ${st.wpm} ${l.wpm}`;
  lineEl.label = `${l.line} · ${st.line} %`;
  ltrEl.label = `${l.ltr} · ${Math.round(st.ltr * 100)} %`;
  wspEl.label = `${l.wsp} · ${Math.round(st.wsp * 100)} %`;
}

function applyView() {
  const r = document.documentElement.style;
  r.setProperty('--fs', st.fs + 'px');
  r.setProperty('--lh', String(st.lh));
  r.setProperty('--col', WIDTHS[st.width]);
  r.setProperty('--read-line', st.line + 'vh');
  r.setProperty('--ltr', st.ltr + 'em');
  r.setProperty('--wsp', st.wsp + 'em');
  document.documentElement.dataset.dim = st.dim ? 'on' : 'off';
  const set = (el: WaValue, v: number | string) => {
    if (String(el.value) !== String(v)) el.value = v;
  };
  set(fsEl, st.fs);
  set(lhEl, st.lh);
  set(wpmEl, st.wpm);
  set(lineEl, st.line);
  set(cdEl, String(st.cd));
  set(widthEl, st.width);
  set(ltrEl, st.ltr);
  set(wspEl, st.wsp);
  set(dimEl, st.dim ? 'on' : 'off');
  set(themeEl, st.theme);
  labels();
  measure();
}

// ---------- reading view ----------
let index = 0;
let pxPerWord = 10;
const paras = () => [...document.querySelectorAll<HTMLParagraphElement>('#script p')];
const lineY = () => innerHeight * (st.line / 100);

/** Pixels of script per spoken word, so the scroll speed can be set in words per minute. */
function measure() {
  if ($('view').hidden) return;
  const ps = paras();
  if (!ps.length) return;
  const first = ps[0].getBoundingClientRect().top;
  const last = ps[ps.length - 1].getBoundingClientRect().bottom;
  const words = ps.reduce((n, p) => n + wordCount(p.textContent || ''), 0) || 1;
  pxPerWord = Math.max(1, (last - first) / words);
}

function show() {
  const blocks = parse(textEl.value);
  if (!blocks.some((b) => b.t === 'p')) {
    $('count').textContent = L().empty;
    textEl.focus();
    return;
  }
  let i = 0;
  $('script').innerHTML = blocks
    .map((b) => (b.t === 'h' ? `<h2>${inline(b.x)}</h2>` : b.t === 'hr' ? '<hr>' : `<p data-i="${i++}">${inline(b.x)}</p>`))
    .join('');
  $('input').hidden = true;
  $('view').hidden = false;
  $('ctrls').hidden = false;
  meta();
  scrollTo(0, 0);
  setCur(0, false);
  measure();
  $('view').setAttribute('tabindex', '-1');
  $('view').focus({ preventScroll: true });
}

function back() {
  stop();
  $('view').hidden = true;
  $('ctrls').hidden = true;
  $('input').hidden = false;
  scrollTo(0, 0);
  textEl.focus({ preventScroll: true });
}

function highlight(k: number) {
  index = k;
  paras().forEach((p, n) => p.classList.toggle('on', n === k));
}

function setCur(i: number, scroll = true) {
  const ps = paras();
  if (!ps.length) return;
  highlight(Math.max(0, Math.min(ps.length - 1, i)));
  if (scroll) {
    const top = scrollY + ps[index].getBoundingClientRect().top - lineY() + st.fs * 0.2;
    scrollTo({ top: Math.max(0, top), behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  }
}

let raf = 0;
let last = 0;
let acc = 0;
let countdown: number[] = [];
const playing = () => raf !== 0 || countdown.length > 0;

function step(t: number) {
  if (last) {
    acc += ((t - last) / 1000) * (st.wpm / 60) * pxPerWord;
    const d = Math.floor(acc);
    if (d) {
      scrollBy(0, d);
      acc -= d;
    }
  }
  last = t;
  const mid = lineY();
  const ps = paras();
  let k = 0;
  ps.forEach((p, n) => {
    if (p.getBoundingClientRect().top < mid) k = n;
  });
  if (k !== index) highlight(k);
  if (innerHeight + scrollY >= document.body.scrollHeight - 2) {
    stop();
    return;
  }
  raf = requestAnimationFrame(step);
}

function run() {
  countdown = [];
  $('countdown').hidden = true;
  last = 0;
  acc = 0;
  raf = requestAnimationFrame(step);
  $('play').textContent = L().pause;
}

function start() {
  if (playing()) return;
  $('play').textContent = L().pause;
  if (!st.cd) return run();
  const box = $('countdown');
  box.hidden = false;
  box.textContent = String(st.cd);
  countdown = [];
  for (let n = 1; n < st.cd; n++) countdown.push(window.setTimeout(() => (box.textContent = String(st.cd - n)), n * 1000));
  countdown.push(window.setTimeout(run, st.cd * 1000));
}

function stop() {
  countdown.forEach(clearTimeout);
  countdown = [];
  $('countdown').hidden = true;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  $('play').textContent = L().play;
}
const toggle = () => (playing() ? stop() : start());

// ---------- events: editing ----------
textEl.addEventListener('input', () => {
  const s = cur();
  s.text = textEl.value;
  s.updated = Date.now();
  persist();
  counts();
  renderScriptList();
});

async function loadFile(f?: File | null) {
  if (!f) return;
  const ok = /\.(md|markdown|txt)$/i.test(f.name) || f.type.startsWith('text/');
  if (!ok) {
    $('count').textContent = L().fileError;
    return;
  }
  setText(await f.text());
}
$<HTMLInputElement>('file').addEventListener('change', (e) => {
  const input = e.target as HTMLInputElement;
  loadFile(input.files?.[0]);
  input.value = '';
});
const drop = $('drop');
(['dragenter', 'dragover'] as const).forEach((ev) =>
  drop.addEventListener(ev, (e) => {
    e.preventDefault();
    drop.classList.add('over');
  }),
);
(['dragleave', 'drop'] as const).forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('over')));
drop.addEventListener('drop', (e) => {
  e.preventDefault();
  loadFile(e.dataTransfer?.files[0]);
});
// Stop a file dropped next to the box from replacing the page
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => e.preventDefault());

$('sample').onclick = () => setText(L().sampleText);
$('clear').onclick = () => {
  setText('');
  textEl.focus();
};
$('go').onclick = show;
$('edit').onclick = back;

select.addEventListener('change', () => {
  const id = String(select.value);
  if (!scripts.some((s) => s.id === id) || id === current) return;
  current = id;
  persist();
  textEl.value = cur().text;
  counts();
  renderScriptList();
});
$('new').onclick = () => {
  const s = makeScript();
  scripts.push(s);
  current = s.id;
  persist();
  textEl.value = '';
  counts();
  renderScriptList();
  textEl.focus();
};
$('export').onclick = () => {
  const s = cur();
  const name =
    titleOf(s.text, 'prompteur')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^\w-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
      .slice(0, 40) || 'prompteur';
  const url = URL.createObjectURL(new Blob([s.text], { type: 'text/markdown;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name + '.md' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$('delete').onclick = () => (dialog.open = true);
$('del-cancel').onclick = () => (dialog.open = false);
$('del-ok').onclick = () => {
  scripts = scripts.filter((s) => s.id !== current);
  if (!scripts.length) scripts.push(makeScript());
  current = scripts.slice().sort((a, b) => b.updated - a.updated)[0].id;
  persist();
  textEl.value = cur().text;
  counts();
  renderScriptList();
  dialog.open = false;
};

// ---------- events: settings ----------
document.querySelectorAll<HTMLButtonElement>('[data-ui]').forEach(
  (b) =>
    (b.onclick = () => {
      st.ui = b.dataset.ui as Lang;
      saveSettings(st);
      ui();
    }),
);
const bindNum = (el: WaValue, key: 'fs' | 'lh' | 'wpm' | 'line' | 'ltr' | 'wsp') =>
  el.addEventListener('input', () => {
    const v = Number(el.value);
    if (!Number.isFinite(v)) return;
    st[key] = v;
    saveSettings(st);
    applyView();
    if (!$('view').hidden) meta();
    counts();
  });
bindNum(fsEl, 'fs');
bindNum(lhEl, 'lh');
bindNum(wpmEl, 'wpm');
bindNum(lineEl, 'line');
bindNum(ltrEl, 'ltr');
bindNum(wspEl, 'wsp');
dimEl.addEventListener('change', () => {
  st.dim = dimEl.value === 'on';
  saveSettings(st);
  applyView();
});
themeEl.addEventListener('change', () => {
  st.theme = themeEl.value as Theme;
  saveSettings(st);
  applyTheme();
});
cdEl.addEventListener('change', () => {
  st.cd = Number(cdEl.value);
  saveSettings(st);
});
widthEl.addEventListener('change', () => {
  st.width = widthEl.value as Width;
  saveSettings(st);
  applyView();
});
$('open-settings').onclick = () => {
  stop();
  drawer.open = true;
};
$('copy-link').onclick = async () => {
  const url = location.origin + location.pathname + toHash(st);
  try {
    await navigator.clipboard.writeText(url);
    $('copied').textContent = L().copied;
  } catch {
    $('copied').textContent = url;
  }
};
addEventListener('resize', measure);

$('script').addEventListener('click', (e) => {
  const p = (e.target as HTMLElement).closest('p');
  if (p) setCur(Number(p.dataset.i));
});

// ---------- keyboard and presentation clickers ----------
addEventListener('keydown', (e) => {
  if ($('view').hidden || drawer.open || dialog.open) return;
  const t = e.target as HTMLElement;
  if (t.closest('textarea, input, wa-select')) return;
  const arrows = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End'];
  // Sliders and radio groups keep their own arrow keys
  if (t.closest('wa-slider, wa-radio-group') && arrows.includes(e.key)) return;
  // A focused button already acts on Space and Enter
  if (t.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;

  if (e.key === ' ' || e.key === 'b' || e.key === 'B' || e.key === '.') {
    e.preventDefault();
    toggle();
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 'PageDown') {
    e.preventDefault();
    stop();
    setCur(index + 1);
  } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault();
    stop();
    setCur(index - 1);
  } else if (e.key === 'Escape') {
    back();
  }
});
$('play').onclick = toggle;

// ---------- boot ----------
textEl.value = cur().text;
Promise.all(['wa-slider', 'wa-radio-group', 'wa-select', 'wa-drawer', 'wa-dialog'].map((n) => customElements.whenDefined(n))).then(() => {
  applyView();
  ui();
});
applyView();
ui();

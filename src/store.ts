// Everything is kept in this browser's localStorage. Nothing leaves the device.
import type { Lang } from './i18n';

export type Width = 'narrow' | 'medium' | 'wide';
export type Theme = 'auto' | 'light' | 'dark' | 'hc';

export interface Settings {
  ui: Lang;
  fs: number; // text size px, 20-80
  lh: number; // line height, 1.2-2.4
  wpm: number; // scroll speed, words per minute
  cd: number; // countdown seconds: 0, 3 or 5
  line: number; // reading line, % of viewport height from the top
  width: Width;
  ltr: number; // letter spacing, em
  wsp: number; // extra word spacing, em
  dim: boolean; // dim the paragraphs that are not being read
  theme: Theme;
}

export interface Script {
  id: string;
  text: string;
  updated: number;
}

const P = 'prompteur:';

export const ls = {
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem(P + k);
      return v == null ? d : (JSON.parse(v) as T);
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown): void {
    try {
      localStorage.setItem(P + k, JSON.stringify(v));
    } catch {
      /* storage full or blocked: the app keeps working for this visit */
    }
  },
};

export const LIMITS = {
  fs: [20, 120, 2],
  lh: [1.2, 2.4, 0.1],
  wpm: [80, 220, 5],
  line: [20, 60, 5],
  ltr: [0, 0.12, 0.01],
  wsp: [0, 0.5, 0.05],
} as const;

const clamp = (n: number, [lo, hi, step]: readonly [number, number, number]) =>
  Math.round(Math.min(hi, Math.max(lo, n)) / step) * step === 0 ? 0 : Number((Math.round(Math.min(hi, Math.max(lo, n)) / step) * step).toFixed(2));

export function defaults(): Settings {
  const ui: Lang = (navigator.language || 'fr').toLowerCase().startsWith('en') ? 'en' : 'fr';
  return { ui, fs: 36, lh: 1.5, wpm: 140, cd: 3, line: 40, width: 'narrow', ltr: 0.01, wsp: 0.05, dim: true, theme: 'auto' };
}

/** Coerce anything (stored JSON, URL hash) into valid settings. */
export function sanitize(raw: Partial<Record<keyof Settings, unknown>>, base: Settings): Settings {
  const s = { ...base };
  const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN);
  if (raw.ui === 'fr' || raw.ui === 'en') s.ui = raw.ui;
  for (const k of ['fs', 'lh', 'wpm', 'line', 'ltr', 'wsp'] as const) {
    const n = num(raw[k]);
    if (Number.isFinite(n)) s[k] = clamp(n, LIMITS[k]);
  }
  const cd = num(raw.cd);
  if (cd === 0 || cd === 3 || cd === 5) s.cd = cd;
  if (raw.width === 'narrow' || raw.width === 'medium' || raw.width === 'wide') s.width = raw.width;
  if (raw.dim === true || raw.dim === '1') s.dim = true;
  if (raw.dim === false || raw.dim === '0') s.dim = false;
  if (raw.theme === 'auto' || raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'hc') s.theme = raw.theme;
  return s;
}

export const loadSettings = (): Settings => sanitize(ls.get('settings', {}), defaults());
export const saveSettings = (s: Settings) => ls.set('settings', s);

const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function loadScripts(): { scripts: Script[]; current: string } {
  let scripts = ls.get<Script[]>('scripts', []).filter((s) => s && typeof s.id === 'string' && typeof s.text === 'string');
  if (!scripts.length) {
    // carry over the single text kept by the first version, if any
    scripts = [{ id: newId(), text: ls.get('text', ''), updated: Date.now() }];
  }
  let current = ls.get('current', scripts[0].id);
  if (!scripts.some((s) => s.id === current)) current = scripts[0].id;
  return { scripts, current };
}

export function saveScripts(scripts: Script[], current: string) {
  ls.set('scripts', scripts);
  ls.set('current', current);
}

export const makeScript = (text = ''): Script => ({ id: newId(), text, updated: Date.now() });

/** Settings that can travel in a link. Text is never included. */
export function toHash(s: Settings): string {
  const p = new URLSearchParams({
    ui: s.ui,
    fs: String(s.fs),
    lh: String(s.lh),
    wpm: String(s.wpm),
    cd: String(s.cd),
    line: String(s.line),
    width: s.width,
    ltr: String(s.ltr),
    wsp: String(s.wsp),
    dim: s.dim ? '1' : '0',
    theme: s.theme,
  });
  return '#' + p.toString();
}

export function fromHash(hash: string, base: Settings): Settings | null {
  if (!hash || hash.length < 2) return null;
  const p = new URLSearchParams(hash.slice(1));
  const raw: Record<string, string> = {};
  for (const k of ['ui', 'fs', 'lh', 'wpm', 'cd', 'line', 'width', 'ltr', 'wsp', 'dim', 'theme']) {
    const v = p.get(k);
    if (v != null) raw[k] = v;
  }
  return Object.keys(raw).length ? sanitize(raw, base) : null;
}

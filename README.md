# Prompteur

A teleprompter for practising spoken interview intros and pitches. You paste or drop a script, then read it in large type with auto-scroll. The interface is in French and English.

Live: https://prompteur.callmebean.io

**Your text never leaves the browser.** Scripts and settings are stored in `localStorage` on the device. There is no backend, no analytics and no third-party request. A Content-Security-Policy in `vercel.json` (`connect-src 'self' data:`) has the browser block any request to another origin.

## Writing a script (Markdown rules)

| You write | You get |
|---|---|
| A blank line | A new paragraph. Each paragraph is a pause. |
| `**word**` or `__word__` | An anchor word, in bold (and in red on the current paragraph) |
| `# Heading` | A new section, for example to keep several versions in one script |
| `---` (or `***`, `___`) on its own line | A long pause, shown as a dashed rule |
| Anything else (lists, quotes, links, code, `*italic*`) | Reduced to plain text |

## Reading

| Key | Action |
|---|---|
| Space, `B` or `.` | Play / pause auto-scroll (after the countdown, if one is set) |
| ↓ → PageDown | Next paragraph |
| ↑ ← PageUp | Previous paragraph |
| Esc | Back to editing |
| Click a paragraph | Jump to it |

Bluetooth presentation clickers send PageUp/PageDown and `B` or `.`, so they work as a remote.

Settings:

- **Size:** 20 to 80 px.
- **Line spacing:** 1.2 to 2.4.
- **Speed:** 80 to 220 words per minute. The scroll rate is measured from the script's layout, so the reading speed stays the same at any text size.
- **Countdown:** off, 3 s or 5 s.
- **Reading line:** position on the screen.
- **Text width:** narrow, medium or wide. Narrow with a high reading line keeps your eyes near the webcam.

**Copy settings link** puts your settings in the URL hash (`#fs=48&wpm=140…`). The link never carries any text.

## Local development

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # parser unit tests (Node 22+)
npm run build      # type-check + production build in dist/
npm run preview    # serve dist/
```

Stack:

- Vite and TypeScript, no framework.
- [Web Awesome](https://webawesome.com) components for the slider, radio group, select, drawer and dialog. Only the components used are imported.
- Source Sans 3 is self-hosted through `@fontsource-variable/source-sans-3`. Readability settings: text size to 120 px, line spacing, letter and word spacing, dimming on or off, and a theme choice with a high-contrast option.
- `vite-plugin-pwa` makes the app installable and usable offline.

Files:

- `src/parse.ts`: the Markdown-lite parser.
- `src/store.ts`: localStorage, saved scripts, the settings link.
- `src/i18n.ts`: FR and EN strings.
- `src/main.ts`: UI and reading behaviour.
- `src/styles.css`: the look, with Web Awesome tokens mapped onto the Swiss palette.

## Deploy

The repository is connected to the Vercel project `prompteur` (team "Portfolio - Binh TRAN").

- Every branch push gets a preview deployment.
- A merge to `main` deploys to production.
- `vercel.json` sets the security headers (CSP, Referrer-Policy, Permissions-Policy).
- The custom domain `prompteur.callmebean.io` is added to the project. `callmebean.io` already uses Vercel DNS, so you don't add the record by hand.

## Accessibility

- Touch targets are at least 44 px.
- The focus ring is visible: 3 px red.
- Under `prefers-reduced-motion`, jumps between paragraphs are instant and transitions are off. Auto-scroll still runs, because it is the function you start yourself.
- Dimmed text is at least 4.5:1 against the background in both themes.
- No horizontal scroll at 360 px.

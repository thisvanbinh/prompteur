// Markdown-lite parser. Ported unchanged from the original artifact so the
// same input renders the same way.
//   blank line -> new paragraph (a pause)
//   **bold** / __bold__ -> anchor word
//   # Heading -> section
//   --- / *** / ___ -> long pause
//   everything else -> plain text

export type Block =
  | { t: 'h'; x: string }
  | { t: 'p'; x: string }
  | { t: 'hr' };

export const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const inline = (s: string): string =>
  esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/__(.+?)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1');

export function parse(src: string): Block[] {
  const blocks = src
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  const out: Block[] = [];
  for (const b of blocks) {
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(b)) {
      out.push({ t: 'hr' });
      continue;
    }
    const lines = b.split('\n');
    if (/^#{1,6}\s/.test(lines[0])) {
      out.push({ t: 'h', x: lines[0].replace(/^#{1,6}\s+/, '') });
      const rest = lines.slice(1).join(' ').trim();
      if (rest) out.push({ t: 'p', x: rest });
      continue;
    }
    const txt = lines
      .map((l) => l.replace(/^\s*([-*+]|\d+[.)])\s+/, '').replace(/^>\s?/, ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (txt) out.push({ t: 'p', x: txt });
  }
  return out;
}

export const wordCount = (s: string): number => (s.replace(/[#*_>`-]/g, ' ').match(/\S+/g) || []).length;

/** First heading or first words, used as a script's display title. */
export function titleOf(src: string, fallback: string): string {
  const first = src.split('\n').map((l) => l.trim()).find(Boolean);
  if (!first) return fallback;
  const t = first.replace(/^#{1,6}\s+/, '').replace(/[*_`]/g, '').trim();
  return t.length > 48 ? t.slice(0, 47) + '…' : t || fallback;
}

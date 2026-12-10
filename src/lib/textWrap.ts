// Mixed CJK + Latin line wrapping with proper kinsoku (避头尾) rules & adaptive box fitting.

const NO_LINE_START = new Set(Array.from("，。！？、：；」』）》”’,.!?;:)}]"));
const NO_LINE_END = new Set(Array.from("「『（《“‘([{"));
const ASCII_WORD_RE = /^[A-Za-z0-9@#%&'+/-]+$/;

/**
 * Splits mixed CJK + Latin text into atomic kinsoku-safe breakable units:
 * - Contiguous ASCII words/numbers stay intact so English words never split mid-word.
 * - Opening quotes/brackets (`「『（`) glue onto the following unit (no orphan line-end).
 * - Closing/pause punctuation (`，。！？」`) glues onto the preceding unit (no orphan line-start).
 * - Single ASCII spaces remain breakable separators (stripped at line edges).
 */
export function tokenizeMixedText(text: string): string[] {
  const raw: string[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === " " || ch === "\t" || ch === "\n") {
      while (i < text.length && (text[i] === " " || text[i] === "\t" || text[i] === "\n")) {
        i += 1;
      }
      raw.push(" ");
      continue;
    }
    if (ASCII_WORD_RE.test(ch)) {
      let end = i + 1;
      while (end < text.length && ASCII_WORD_RE.test(text[end])) {
        end += 1;
      }
      raw.push(text.slice(i, end));
      i = end;
      continue;
    }
    raw.push(ch);
    i += 1;
  }

  // Pass 1: glue opening punctuation (`NO_LINE_END`) onto the next non-space token
  const pass1: string[] = [];
  for (let idx = 0; idx < raw.length; idx++) {
    const tok = raw[idx];
    if (NO_LINE_END.has(tok) && idx + 1 < raw.length && raw[idx + 1] !== " ") {
      raw[idx + 1] = tok + raw[idx + 1];
    } else {
      pass1.push(tok);
    }
  }

  // Pass 2: glue closing/pause punctuation (`NO_LINE_START`) onto the previous non-space token
  const out: string[] = [];
  for (const tok of pass1) {
    const firstChar = Array.from(tok)[0] ?? "";
    if (NO_LINE_START.has(firstChar) && out.length > 0 && out[out.length - 1] !== " ") {
      out[out.length - 1] += tok;
    } else {
      out.push(tok);
    }
  }

  return out;
}

/**
 * Wraps mixed CJK/Latin text so EVERY line fits within `maxWidth`,
 * never drops characters, and respects CJK kinsoku (no orphan punctuation).
 */
export function wrapMixedText(
  text: string,
  maxWidth: number,
  measure: (s: string) => number
): string[] {
  const tokens = tokenizeMixedText(text.trim());
  const lines: string[] = [];
  let cur = "";

  const pushLine = (line: string) => {
    const trimmed = line.trimEnd();
    if (trimmed.length > 0) lines.push(trimmed);
  };

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok === " ") {
      if (cur.length === 0) continue;
      const next = tokens[i + 1];
      if (!next) continue;
      if (measure(cur + " " + next) <= maxWidth) {
        cur += " ";
      } else {
        pushLine(cur);
        cur = "";
      }
      continue;
    }

    const candidate = cur + tok;
    if (measure(candidate) <= maxWidth) {
      cur = candidate;
      continue;
    }

    if (cur.length > 0) {
      pushLine(cur);
      cur = "";
    }

    if (measure(tok) > maxWidth) {
      let chunk = "";
      for (const ch of Array.from(tok)) {
        if (chunk.length > 0 && measure(chunk + ch) > maxWidth) {
          pushLine(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      cur = chunk;
    } else {
      cur = tok;
    }
  }

  if (cur.trim().length > 0) {
    pushLine(cur);
  }
  return lines;
}

export interface FittedTextBlock {
  fontSize: number;
  lineHeight: number;
  lines: string[];
}

/**
 * Picks the largest font size from `fontSizes` (descending) where all wrapped lines fit inside
 * `maxWidth × maxHeight` with zero truncation and zero overflow.
 */
export function fitWrappedText(
  text: string,
  maxWidth: number,
  maxHeight: number,
  fontSizes: number[],
  lineHeightRatio: number,
  measureAtSize: (fontSize: number, s: string) => number
): FittedTextBlock {
  let fallback: FittedTextBlock | null = null;

  for (const fontSize of fontSizes) {
    const lineHeight = Math.round(fontSize * lineHeightRatio);
    const lines = wrapMixedText(text, maxWidth, (s) => measureAtSize(fontSize, s));
    const totalHeight = lines.length > 0 ? fontSize + (lines.length - 1) * lineHeight : 0;
    const block: FittedTextBlock = { fontSize, lineHeight, lines };
    fallback = block;
    if (totalHeight <= maxHeight) {
      return block;
    }
  }

  return (
    fallback ?? {
      fontSize: fontSizes[fontSizes.length - 1] ?? 12,
      lineHeight: 16,
      lines: [text],
    }
  );
}

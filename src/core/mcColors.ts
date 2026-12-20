export interface McTextSpan {
  text: string;
  color: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  obfuscated: boolean;
}

export const LEGACY_COLOR_MAP: Record<string, string> = {
  '0': '#000000',
  '1': '#0000AA',
  '2': '#00AA00',
  '3': '#00AAAA',
  '4': '#AA0000',
  '5': '#AA00AA',
  '6': '#FFAA00',
  '7': '#AAAAAA',
  '8': '#555555',
  '9': '#5555FF',
  a: '#55FF55',
  b: '#55FFFF',
  c: '#FF5555',
  d: '#FF55FF',
  e: '#FFFF55',
  f: '#FFFFFF',
};

export const MINIMESSAGE_COLOR_MAP: Record<string, string> = {
  black: '#000000',
  dark_blue: '#0000AA',
  dark_green: '#00AA00',
  dark_aqua: '#00AAAA',
  dark_red: '#AA0000',
  dark_purple: '#AA00AA',
  gold: '#FFAA00',
  gray: '#AAAAAA',
  grey: '#AAAAAA',
  dark_gray: '#555555',
  dark_grey: '#555555',
  blue: '#5555FF',
  green: '#55FF55',
  aqua: '#55FFFF',
  red: '#FF5555',
  light_purple: '#FF55FF',
  yellow: '#FFFF55',
  white: '#FFFFFF',
};

export const MC_COLOR_SWATCHES: Array<{ code: string; name: string; hex: string }> = [
  { code: '&0', name: '黑', hex: '#000000' },
  { code: '&1', name: '深蓝', hex: '#0000AA' },
  { code: '&2', name: '深绿', hex: '#00AA00' },
  { code: '&3', name: '湖蓝', hex: '#00AAAA' },
  { code: '&4', name: '深红', hex: '#AA0000' },
  { code: '&5', name: '深紫', hex: '#AA00AA' },
  { code: '&6', name: '金色', hex: '#FFAA00' },
  { code: '&7', name: '浅灰', hex: '#AAAAAA' },
  { code: '&8', name: '深灰', hex: '#555555' },
  { code: '&9', name: '蓝色', hex: '#5555FF' },
  { code: '&a', name: '亮绿', hex: '#55FF55' },
  { code: '&b', name: '天蓝', hex: '#55FFFF' },
  { code: '&c', name: '亮红', hex: '#FF5555' },
  { code: '&d', name: '粉紫', hex: '#FF55FF' },
  { code: '&e', name: '黄色', hex: '#FFFF55' },
  { code: '&f', name: '白色', hex: '#FFFFFF' },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function interpolateHex(colors: string[], t: number): string {
  if (colors.length === 0) return '#FFFFFF';
  if (colors.length === 1) return colors[0];
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (colors.length - 1);
  const idx = Math.min(Math.floor(scaled), colors.length - 2);
  const frac = scaled - idx;
  const [r1, g1, b1] = hexToRgb(colors[idx]);
  const [r2, g2, b2] = hexToRgb(colors[idx + 1]);
  return rgbToHex(r1 + (r2 - r1) * frac, g1 + (g2 - g1) * frac, b1 + (b2 - b1) * frac);
}

function applyColorGradientToMixedContent(content: string, stops: string[]): string {
  // Split content into tag/code tokens (<...>, &x, &#..., &.) and plain characters
  const tokens: Array<{ isTag: boolean; value: string }> = [];
  let i = 0;
  while (i < content.length) {
    if (content[i] === '<') {
      const close = content.indexOf('>', i + 1);
      if (close !== -1 && close - i <= 32) {
        tokens.push({ isTag: true, value: content.slice(i, close + 1) });
        i = close + 1;
        continue;
      }
    }
    if ((content[i] === '&' || content[i] === '§') && i + 1 < content.length) {
      tokens.push({ isTag: true, value: content.slice(i, i + 2) });
      i += 2;
      continue;
    }
    tokens.push({ isTag: false, value: content[i] });
    i++;
  }

  const colorableCount = tokens.filter((t) => !t.isTag && t.value !== ' ').length;
  const denom = Math.max(1, colorableCount - 1);
  let colorIdx = 0;

  return (
    tokens
      .map((tok) => {
        if (tok.isTag || tok.value === ' ') return tok.value;
        const hex = interpolateHex(stops, colorIdx / denom);
        colorIdx++;
        return `<${hex}>${tok.value}`;
      })
      .join('') + '<reset>'
  );
}

/**
 * Expand simple MiniMessage `<gradient:...>` and `<rainbow>` tags into per-character `<#RRGGBB>` tokens
 * while preserving nested formatting tags like `<b>` / `</b>` inside the gradient.
 */
function preprocessGradients(input: string): string {
  let out = input.replace(
    /<gradient:([^>]+)>([\s\S]*?)<\/gradient>/gi,
    (_m, rawStops: string, content: string) => {
      const stops = rawStops
        .split(':')
        .map((s) => s.trim())
        .map((s) => MINIMESSAGE_COLOR_MAP[s.toLowerCase()] ?? (s.startsWith('#') ? s : `#${s}`))
        .filter((s) => /^#[0-9a-fA-F]{6}$/.test(s));
      if (stops.length < 2) return content;
      return applyColorGradientToMixedContent(content, stops);
    }
  );

  out = out.replace(/<rainbow>([\s\S]*?)<\/rainbow>/gi, (_m, content: string) => {
    const rainbowStops = ['#FF5555', '#FFAA00', '#FFFF55', '#55FF55', '#55FFFF', '#5555FF', '#FF55FF'];
    return applyColorGradientToMixedContent(content, rainbowStops);
  });

  return out;
}

/**
 * Parse Minecraft formatted text.
 * - When `strictLegacy` is true (default for DeluxeMenus menu_title/display_name/lore), only `&`, `§`,
 *   `&#RRGGBB`, and `&x&R&R&G&G&B&B` are parsed so unsupported `<gradient>` tags show literally like in game.
 * - Set `strictLegacy` to false to also preview MiniMessage tags (`<gradient:...>`, `<b>`, etc.).
 */
export function parseMinecraftText(
  raw: string,
  defaultColor = '#FFFFFF',
  defaultItalic = false,
  strictLegacy = false
): McTextSpan[] {
  if (!raw) return [];
  const text = strictLegacy ? raw : preprocessGradients(raw);

  const spans: McTextSpan[] = [];
  let color = defaultColor;
  let bold = false;
  let italic = defaultItalic;
  let underline = false;
  let strikethrough = false;
  let obfuscated = false;
  let buffer = '';

  const flush = () => {
    if (buffer.length > 0) {
      spans.push({
        text: buffer,
        color,
        bold,
        italic,
        underline,
        strikethrough,
        obfuscated,
      });
      buffer = '';
    }
  };

  let i = 0;
  while (i < text.length) {
    const ch = text[i];

    // 1. Legacy & or § codes
    if ((ch === '&' || ch === '§') && i + 1 < text.length) {
      // &#RRGGBB
      if (text[i + 1] === '#' && i + 8 <= text.length) {
        const hexCandidate = text.slice(i + 2, i + 8);
        if (/^[0-9a-fA-F]{6}$/.test(hexCandidate)) {
          flush();
          color = `#${hexCandidate.toUpperCase()}`;
          bold = false;
          italic = false;
          underline = false;
          strikethrough = false;
          obfuscated = false;
          i += 8;
          continue;
        }
      }

      // &x&R&R&G&G&B&B
      if ((text[i + 1] === 'x' || text[i + 1] === 'X') && i + 14 <= text.length) {
        const seq = text.slice(i + 2, i + 14);
        const match = /^[&§]([0-9a-fA-F])[&§]([0-9a-fA-F])[&§]([0-9a-fA-F])[&§]([0-9a-fA-F])[&§]([0-9a-fA-F])[&§]([0-9a-fA-F])$/.exec(
          seq
        );
        if (match) {
          flush();
          color = `#${match.slice(1).join('').toUpperCase()}`;
          bold = false;
          italic = false;
          underline = false;
          strikethrough = false;
          obfuscated = false;
          i += 14;
          continue;
        }
      }

      const code = text[i + 1].toLowerCase();
      if (LEGACY_COLOR_MAP[code]) {
        flush();
        color = LEGACY_COLOR_MAP[code];
        bold = false;
        italic = false;
        underline = false;
        strikethrough = false;
        obfuscated = false;
        i += 2;
        continue;
      }
      if (code === 'l') {
        flush();
        bold = true;
        i += 2;
        continue;
      }
      if (code === 'o') {
        flush();
        italic = true;
        i += 2;
        continue;
      }
      if (code === 'n') {
        flush();
        underline = true;
        i += 2;
        continue;
      }
      if (code === 'm') {
        flush();
        strikethrough = true;
        i += 2;
        continue;
      }
      if (code === 'k') {
        flush();
        obfuscated = true;
        i += 2;
        continue;
      }
      if (code === 'r') {
        flush();
        color = defaultColor;
        bold = false;
        italic = defaultItalic;
        underline = false;
        strikethrough = false;
        obfuscated = false;
        i += 2;
        continue;
      }
    }

    // 2. MiniMessage / <#RRGGBB> tags (only when strictLegacy is false)
    if (!strictLegacy && ch === '<') {
      const closeIdx = text.indexOf('>', i + 1);
      if (closeIdx !== -1 && closeIdx - i <= 32) {
        const inner = text.slice(i + 1, closeIdx).trim();
        const lower = inner.toLowerCase();

        // <#RRGGBB> or <color:#RRGGBB>
        const hexTag = /^#([0-9a-f]{6})$/i.exec(inner) || /^color:#([0-9a-f]{6})$/i.exec(inner);
        if (hexTag) {
          flush();
          color = `#${hexTag[1].toUpperCase()}`;
          i = closeIdx + 1;
          continue;
        }
        if (MINIMESSAGE_COLOR_MAP[lower]) {
          flush();
          color = MINIMESSAGE_COLOR_MAP[lower];
          i = closeIdx + 1;
          continue;
        }
        if (lower.startsWith('color:') && MINIMESSAGE_COLOR_MAP[lower.slice(6)]) {
          flush();
          color = MINIMESSAGE_COLOR_MAP[lower.slice(6)];
          i = closeIdx + 1;
          continue;
        }
        if (lower === 'bold' || lower === 'b') {
          flush();
          bold = true;
          i = closeIdx + 1;
          continue;
        }
        if (lower === '/bold' || lower === '/b') {
          flush();
          bold = false;
          i = closeIdx + 1;
          continue;
        }
        if (lower === 'italic' || lower === 'i' || lower === 'em') {
          flush();
          italic = true;
          i = closeIdx + 1;
          continue;
        }
        if (lower === '/italic' || lower === '/i' || lower === '/em' || lower === '!italic') {
          flush();
          italic = false;
          i = closeIdx + 1;
          continue;
        }
        if (lower === 'underlined' || lower === 'u') {
          flush();
          underline = true;
          i = closeIdx + 1;
          continue;
        }
        if (lower === '/underlined' || lower === '/u') {
          flush();
          underline = false;
          i = closeIdx + 1;
          continue;
        }
        if (lower === 'strikethrough' || lower === 'st') {
          flush();
          strikethrough = true;
          i = closeIdx + 1;
          continue;
        }
        if (lower === '/strikethrough' || lower === '/st') {
          flush();
          strikethrough = false;
          i = closeIdx + 1;
          continue;
        }
        if (lower === 'obfuscated' || lower === 'obf') {
          flush();
          obfuscated = true;
          i = closeIdx + 1;
          continue;
        }
        if (lower === '/obfuscated' || lower === '/obf') {
          flush();
          obfuscated = false;
          i = closeIdx + 1;
          continue;
        }
        if (lower === 'reset' || lower === 'r') {
          flush();
          color = defaultColor;
          bold = false;
          italic = defaultItalic;
          underline = false;
          strikethrough = false;
          obfuscated = false;
          i = closeIdx + 1;
          continue;
        }
        // Closing color tag like </red>, </#FF5555>, </color>
        if (lower.startsWith('/')) {
          flush();
          color = defaultColor;
          i = closeIdx + 1;
          continue;
        }
      }
    }

    buffer += ch;
    i++;
  }

  flush();
  return spans;
}

export function stripMinecraftFormatting(raw: string): string {
  return parseMinecraftText(raw)
    .map((s) => s.text)
    .join('');
}

/**
 * Generate a DeluxeMenus-compatible per-character `&#RRGGBB` gradient string.
 * e.g. generateLegacyGradient('菜单', ['#38BDF8', '#C084FC'], true)
 */
export function generateLegacyGradient(
  text: string,
  rawStops: string[],
  bold = false
): string {
  const stops = rawStops
    .map((s) => MINIMESSAGE_COLOR_MAP[s.toLowerCase()] ?? (s.startsWith('#') ? s : `#${s}`))
    .filter((s) => /^#[0-9a-fA-F]{6}$/.test(s));
  if (stops.length === 0) return bold ? `&l${text}` : text;
  if (stops.length === 1) return `&${stops[0]}${bold ? '&l' : ''}${text}`;

  const chars = Array.from(text);
  const colorableCount = chars.filter((c) => c !== ' ').length;
  const denom = Math.max(1, colorableCount - 1);
  let idx = 0;

  return chars
    .map((ch) => {
      if (ch === ' ') return ' ';
      const hex = interpolateHex(stops, idx / denom);
      idx++;
      return `&${hex}${bold ? '&l' : ''}${ch}`;
    })
    .join('');
}

/**
 * Convert common MiniMessage tags (`<gradient:...>`, `<rainbow>`, `<b>`, `<color>`, etc.)
 * into universal DeluxeMenus legacy/hex `&#RRGGBB` syntax.
 */
export function convertMiniMessageToLegacy(raw: string): string {
  let out = raw;

  out = out.replace(
    /<gradient:([^>]+)>([\s\S]*?)<\/gradient>/gi,
    (_m, rawStops: string, content: string) => {
      const stops = rawStops.split(':').map((s) => s.trim());
      const hasBold = /<(b|bold)>/i.test(content);
      const plain = stripMinecraftFormatting(content);
      return generateLegacyGradient(plain, stops, hasBold);
    }
  );

  out = out.replace(/<rainbow>([\s\S]*?)<\/rainbow>/gi, (_m, content: string) => {
    const rainbowStops = ['#FF5555', '#FFAA00', '#FFFF55', '#55FF55', '#55FFFF', '#5555FF', '#FF55FF'];
    const hasBold = /<(b|bold)>/i.test(content);
    const plain = stripMinecraftFormatting(content);
    return generateLegacyGradient(plain, rainbowStops, hasBold);
  });

  out = out.replace(/<(b|bold)>/gi, '&l').replace(/<\/(b|bold)>/gi, '&r');
  out = out.replace(/<(i|italic|em)>/gi, '&o').replace(/<\/(i|italic|em)>/gi, '&r');
  out = out.replace(/<(u|underlined)>/gi, '&n').replace(/<\/(u|underlined)>/gi, '&r');
  out = out.replace(/<(st|strikethrough)>/gi, '&m').replace(/<\/(st|strikethrough)>/gi, '&r');
  out = out.replace(/<reset>/gi, '&r');
  out = out.replace(/<#([0-9a-f]{6})>/gi, '&#$1');
  out = out.replace(/<color:#([0-9a-f]{6})>/gi, '&#$1');

  const legacyReverse: Record<string, string> = {
    black: '&0',
    dark_blue: '&1',
    dark_green: '&2',
    dark_aqua: '&3',
    dark_red: '&4',
    dark_purple: '&5',
    gold: '&6',
    gray: '&7',
    grey: '&7',
    dark_gray: '&8',
    dark_grey: '&8',
    blue: '&9',
    green: '&a',
    aqua: '&b',
    red: '&c',
    light_purple: '&d',
    yellow: '&e',
    white: '&f',
  };
  out = out.replace(/<([a-z_]+)>/gi, (m, name: string) => {
    const code = legacyReverse[name.toLowerCase()];
    return code ?? m;
  });
  out = out.replace(/<\/[a-z_#0-9]+>/gi, '');

  return out;
}

export const HAS_MINIMESSAGE_PATTERN = /<(gradient:|rainbow>|bold>|b>|italic>|i>|underlined>|u>|strikethrough>|st>|color:|#[0-9a-f]{6}>|(black|dark_blue|dark_green|dark_aqua|dark_red|dark_purple|gold|gray|grey|dark_gray|dark_grey|blue|green|aqua|red|light_purple|yellow|white)>)/i;

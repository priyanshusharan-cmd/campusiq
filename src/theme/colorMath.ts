/** Small colour helpers. Every input and output is a six-digit hex string. */

type Rgb = readonly [number, number, number];

const WHITE = '#FFFFFF';
const INK = '#10192B';
const BLACK = '#000000';
/** WCAG AA contrast for normal-size text. */
const AA_TEXT = 4.5;

function toRgb(hex: string): Rgb {
  const digits = hex.replace('#', '');
  const full = digits.length === 3 ? [...digits].map((d) => d + d).join('') : digits.slice(0, 6);
  const value = Number.parseInt(full, 16);
  if (full.length !== 6 || Number.isNaN(value)) return [0, 0, 0];
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function toHex(rgb: Rgb): string {
  return `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;
}

/** Blends `from` towards `to`. `amount` 0 returns `from`, 1 returns `to`. */
export function mix(from: string, to: string, amount: number): string {
  const a = toRgb(from);
  const b = toRgb(to);
  return toHex([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * amount) as unknown as Rgb);
}

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = toRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Text colour for a solid background. Every colour is readable with either white or black. */
export function readableOn(background: string): string {
  const isReadable = (color: string) => contrastRatio(color, background) >= AA_TEXT;
  return [WHITE, INK].find(isReadable) ?? BLACK;
}

/** Shifts a colour towards `towards` until it is readable as text on `background`. */
export function ensureReadable(color: string, background: string, towards: string): string {
  for (let amount = 0; amount <= 1; amount += 0.1) {
    const candidate = mix(color, towards, amount);
    if (contrastRatio(candidate, background) >= AA_TEXT) return candidate;
  }
  return towards;
}

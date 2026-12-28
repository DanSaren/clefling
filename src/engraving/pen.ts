import { GLYPHS, type GlyphName } from './glyphs.ts';
import { SP } from './metrics.ts';

const r = (n: number): string => String(Math.round(n * 100) / 100);

export function escapeXml(text: string): string {
  return text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);
}

/** Collects SVG markup and remembers how far up and down it reached. */
export class Pen {
  private parts: string[] = [];
  top = Number.POSITIVE_INFINITY;
  bottom = Number.NEGATIVE_INFINITY;

  reach(top: number, bottom: number): void {
    if (top < this.top) this.top = top;
    if (bottom > this.bottom) this.bottom = bottom;
  }

  raw(markup: string): void {
    this.parts.push(markup);
  }

  glyph(name: GlyphName, x: number, y: number, scale = 1): void {
    const { d, box } = GLYPHS[name];
    this.reach(y + box[1] * scale, y + box[3] * scale);
    const size = scale === 1 ? '' : ` scale(${r(scale)})`;
    this.parts.push(`<path transform="translate(${r(x)} ${r(y)})${size}" d="${d}"/>`);
  }

  /** Axis-aligned bar: lines are filled boxes, so they never blur into two pixels of grey. */
  rect(x: number, y: number, w: number, h: number, cls = ''): void {
    this.reach(y, y + h);
    this.parts.push(`<rect${cls && ` class="${cls}"`} x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}"/>`);
  }

  path(d: string, cls = ''): void {
    this.parts.push(`<path${cls && ` class="${cls}"`} d="${d}"/>`);
  }

  text(text: string, x: number, y: number, cls: string): void {
    this.reach(y - 1.8 * SP, y + 0.6 * SP);
    this.parts.push(`<text class="${cls}" x="${r(x)}" y="${r(y)}">${escapeXml(text)}</text>`);
  }

  open(cls: string, data = ''): void {
    this.parts.push(`<g class="${cls}"${data && ` ${data}`}>`);
  }

  close(): void {
    this.parts.push('</g>');
  }

  toString(): string {
    return this.parts.join('');
  }
}

export function glyphWidth(name: GlyphName): number {
  return GLYPHS[name].box[2];
}

/** A tie or slur: two curves enclosing a shape that is thickest in the middle. */
export function arc(x1: number, y1: number, x2: number, y2: number, height: number): string {
  const third = (x2 - x1) * 0.28;
  const thick = height > 0 ? 1.6 : -1.6;
  const a = `${r(x1 + third)} ${r(y1 + height)} ${r(x2 - third)} ${r(y2 + height)}`;
  const b = `${r(x2 - third)} ${r(y2 + height + thick)} ${r(x1 + third)} ${r(y1 + height + thick)}`;
  return `M${r(x1)} ${r(y1)}C${a} ${r(x2)} ${r(y2)}C${b} ${r(x1)} ${r(y1)}Z`;
}

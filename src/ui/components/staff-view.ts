import { h, type Scope } from '../../core/dom.ts';
import { type EventBox, type Layout, layoutScore, minimumWidth, naturalWidth } from '../../engraving/layout.ts';
import { LEDGER, SP, STEP } from '../../engraving/metrics.ts';
import { ACCIDENTAL_GLYPH, drawNote, drawRest, placeNote, yOfStep } from '../../engraving/note.ts';
import { glyphWidth, Pen } from '../../engraving/pen.ts';
import { noteEvent, type Score } from '../../engraving/score.ts';
import { type ClefId, describeStep, pitchAt, stepOf } from '../../theory/clef.ts';
import type { Duration } from '../../theory/duration.ts';
import { noteName } from '../../theory/naming.ts';
import type { Alter, Pitch } from '../../theory/pitch.ts';

const SVG = 'http://www.w3.org/2000/svg';

/** What the learner is about to put down. */
export type Tool =
  { readonly kind: 'note' | 'rest'; readonly dur: Duration; readonly sign: Alter | null } | { readonly kind: 'sign'; readonly sign: Alter };

export interface StaffInput {
  readonly tool: () => Tool;
  readonly place: (slot: number, staff: number, step: number) => void;
}

export interface StaffOptions {
  readonly score: Score;
  readonly label: string;
  readonly range?: readonly [number, number];
  readonly reserveLabels?: boolean;
  readonly landmarks?: readonly Pitch[];
  readonly input?: StaffInput;
  /** Called with "staff.measure.event" when a printed note is clicked. */
  readonly onEvent?: (address: string) => void;
  /** Preferred size of a staff space in pixels. */
  readonly space?: number;
}

interface Cursor {
  slot: number;
  staff: number;
  step: number;
}

/**
 * Shows a score and, when given an input, lets notes be placed on it with
 * mouse, touch or arrow keys. The page itself is only redrawn when the score
 * changes; following the pointer touches a handful of ghost shapes.
 */
export class StaffView {
  readonly el: HTMLElement;
  private readonly svg = document.createElementNS(SVG, 'svg');
  private readonly under = document.createElementNS(SVG, 'g');
  private readonly page = document.createElementNS(SVG, 'g');
  private readonly over = document.createElementNS(SVG, 'g');
  private readonly status = h('div', { class: 'visually-hidden', 'aria-live': 'polite' });
  private readonly options: StaffOptions;
  private score: Score;
  private layout!: Layout;
  private slots: { id: number; box: EventBox }[] = [];
  private cursor: Cursor | null = null;
  private target: Cursor | null = null;
  private rect: DOMRect | null = null;
  private width = 0;
  private pressed = false;

  constructor(options: StaffOptions, scope: Scope) {
    this.options = options;
    this.score = options.score;
    this.svg.append(this.under, this.page, this.over);
    this.svg.setAttribute('role', 'img');
    this.svg.setAttribute('aria-label', options.label);
    this.el = h('div', { class: `staff${options.input ? ' staff-input' : ''}` }, this.svg, this.status);
    const observer = new ResizeObserver(() => {
      if (this.el.clientWidth !== this.width) this.draw();
    });
    observer.observe(this.el);
    scope.add(() => observer.disconnect());
    if (options.input) this.listen(scope);
    if (options.onEvent) {
      this.page.addEventListener('click', (e) => {
        const address = (e.target as Element).closest('[data-event]')?.getAttribute('data-event');
        if (address) options.onEvent?.(address);
      });
    }
  }

  setScore(score: Score): void {
    this.score = score;
    this.target = null;
    this.draw();
  }

  private draw(): void {
    this.width = this.el.clientWidth;
    if (!this.width) return;
    const { score, options } = this;
    const space = options.space ?? Math.max(13, Math.min(20, this.width / 36));
    let width = Math.max((this.width / space) * SP, minimumWidth(score));
    const engrave = (): Layout => layoutScore(score, { width, range: options.range, labels: options.reserveLabels });
    this.layout = engrave();
    if (options.input) {
      // While placing notes, the whole staff should be in view together with the tools.
      const tall = (this.layout.height * (this.width / width)) / Math.max(300, innerHeight * 0.46);
      if (tall > 1) {
        width *= Math.min(tall, 1.5);
        this.layout = engrave();
      }
    }
    const { height, markup, events } = this.layout;
    this.svg.setAttribute('viewBox', `0 0 ${width.toFixed(1)} ${height.toFixed(1)}`);
    this.page.innerHTML = markup;
    this.rect = null;
    this.slots = [];
    for (const box of events) {
      const { event } = box;
      const id = event.kind === 'slot' ? event.id : event.kind === 'note' ? event.openSlot : undefined;
      if (id !== undefined) this.slots.push({ id, box });
    }
    if (this.cursor && !this.slots.some((s) => s.id === this.cursor?.slot)) this.cursor = null;
    this.drawUnder();
    this.drawGhost();
  }

  /** Redraws the ghost, after the tool has changed. */
  refresh(): void {
    this.drawGhost();
  }

  element(address: string): Element | null {
    return this.page.querySelector(`[data-event="${address}"]`);
  }

  /** Adds a class to one note for a moment, which starts its CSS animation. */
  flash(address: string, name: 'land' | 'shake' | 'sounding', ms = 500): void {
    const el = this.element(address);
    if (!el) return;
    el.classList.add(name);
    setTimeout(() => el.classList.remove(name), ms);
  }

  /** Centre of a note in page coordinates, for effects. */
  position(address: string): { x: number; y: number } | null {
    const rect = this.element(address)?.getBoundingClientRect();
    return rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : null;
  }

  /** Shows where a note belongs. */
  showTarget(slot: number, staff: number, step: number): void {
    this.target = { slot, staff, step };
    this.drawUnder();
  }

  clearTarget(): void {
    this.target = null;
    this.drawUnder();
  }

  // Input ------------------------------------------------------------------

  private listen(scope: Scope): void {
    const { svg } = this;
    svg.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' || this.pressed) this.follow(e);
    });
    svg.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.pressed = true;
      this.rect = null;
      svg.setPointerCapture(e.pointerId);
      this.follow(e);
    });
    svg.addEventListener('pointerup', (e) => {
      if (!this.pressed) return;
      this.pressed = false;
      this.follow(e);
      // Sliding off the staff is how a touch is taken back.
      if (this.inside(e)) this.commit();
      if (e.pointerType !== 'mouse') this.moveTo(null);
    });
    svg.addEventListener('pointercancel', () => {
      this.pressed = false;
      this.moveTo(null);
    });
    svg.addEventListener('pointerleave', () => {
      if (!this.pressed) this.moveTo(null);
    });
    svg.addEventListener('pointerenter', () => {
      this.rect = null;
    });
    scope.on(
      window,
      'scroll',
      () => {
        this.rect = null;
      },
      { passive: true, capture: true },
    );
    scope.on(window, 'keydown', (e) => this.key(e));
  }

  private inside(e: PointerEvent): boolean {
    const r = this.box();
    return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 12 && e.clientY <= r.bottom + 12;
  }

  private box(): DOMRect {
    this.rect ??= this.svg.getBoundingClientRect();
    return this.rect;
  }

  private follow(e: PointerEvent): void {
    if (!this.slots.length) return this.moveTo(null);
    const r = this.box();
    const scale = this.layout.width / r.width;
    const x = (e.clientX - r.left) * scale;
    const y = (e.clientY - r.top) * scale;
    const systems = this.layout.systems;
    let line = systems.findIndex((s) => y <= s.bottom);
    if (line < 0) line = systems.length - 1;
    let best = this.slots[0] as (typeof this.slots)[number];
    let distance = Number.POSITIVE_INFINITY;
    for (const slot of this.slots) {
      const { left, right, system } = slot.box;
      const dx = x < left ? left - x : x > right ? x - right : 0;
      const d = dx + Math.abs(system - line) * 1e5;
      if (d < distance) {
        distance = d;
        best = slot;
      }
    }
    const tops = (systems[best.box.system] as (typeof systems)[number]).staffTops;
    // Between two staves the note belongs to the nearer one.
    const staff = tops.length > 1 && y > ((tops[0] as number) + 4 * SP + (tops[1] as number)) / 2 ? 1 : 0;
    const step = Math.round((4 * SP + (tops[staff] as number) - y) / STEP);
    this.moveTo({ slot: best.id, staff, step: this.clamp(step, staff) });
  }

  private clamp(step: number, staff: number): number {
    const [low, high] = this.options.range ?? [-2, 10];
    // Inside a grand staff the gap has room for middle C and a neighbour or two.
    const grand = this.score.staves.length > 1;
    return Math.max(grand && staff === 0 ? Math.max(low, -6) : low, Math.min(grand && staff === 1 ? Math.min(high, 14) : high, step));
  }

  private moveTo(next: Cursor | null): void {
    const old = this.cursor;
    if (old?.slot === next?.slot && old?.staff === next?.staff && old?.step === next?.step) return;
    if (old?.slot !== next?.slot) {
      this.cursor = next;
      this.drawUnder();
    } else this.cursor = next;
    this.drawGhost();
  }

  private commit(): void {
    const { cursor } = this;
    if (cursor) this.options.input?.place(cursor.slot, cursor.staff, cursor.step);
  }

  private key(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey || !this.slots.length) return;
    if ((e.target as HTMLElement).closest?.('input, textarea, select, [role=radiogroup]') && e.key.startsWith('Arrow')) return;
    const now = this.cursor ?? { slot: (this.slots[0] as { id: number }).id, staff: 0, step: 4 };
    const at = this.slots.findIndex((s) => s.id === now.slot);
    const sideways = (by: number): Cursor => ({
      ...now,
      slot: (this.slots[Math.max(0, Math.min(this.slots.length - 1, at + by))] as { id: number }).id,
    });
    let next: Cursor | null = null;
    if (e.key === 'ArrowUp') next = this.vertical(now, 1);
    else if (e.key === 'ArrowDown') next = this.vertical(now, -1);
    else if (e.key === 'ArrowLeft') next = sideways(-1);
    else if (e.key === 'ArrowRight') next = sideways(1);
    else if ((e.key === 'Enter' || e.key === ' ') && this.cursor && !(e.target as HTMLElement).closest?.('button, a')) {
      e.preventDefault();
      return this.commit();
    }
    if (!next) return;
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
    this.moveTo(this.cursor ? next : now);
    const { staff, step } = this.cursor ?? now;
    const which = this.score.staves.length > 1 ? (staff ? 'lower staff, ' : 'upper staff, ') : '';
    this.status.textContent = `${which}${describeStep(step)}`;
  }

  private vertical(now: Cursor, by: number): Cursor {
    const step = now.step + by;
    if (this.score.staves.length > 1) {
      if (now.staff === 0 && step < this.clamp(-99, 0)) return { ...now, staff: 1, step: this.clamp(99, 1) };
      if (now.staff === 1 && step > this.clamp(99, 1)) return { ...now, staff: 0, step: this.clamp(-99, 0) };
    }
    return { ...now, step: this.clamp(step, now.staff) };
  }

  // Overlays ---------------------------------------------------------------

  /** Slot markings, landmarks and the hint: everything behind the notes. */
  private drawUnder(): void {
    if (!this.layout) return;
    const pen = new Pen();
    const active = this.cursor?.slot ?? this.slots[0]?.id;
    for (const { id, box } of this.slots) {
      const system = this.layout.systems[box.system] as Layout['systems'][number];
      const [low, high] = this.options.range ?? [-2, 10];
      const top = yOfStep(high + 1, system.staffTops[0] as number);
      const bottom = yOfStep(low - 1, system.staffTops.at(-1) as number);
      const centre = this.score.even ? (box.left + box.right) / 2 : box.x + 0.6 * SP;
      // Centred on the note, and clear of its neighbours and of the barline.
      const reach = this.score.even
        ? (box.right - box.left) / 2 - 0.2 * SP
        : Math.min(centre - box.left + 0.9 * SP, box.right - centre + 0.5 * SP);
      const width = 2 * Math.min(reach, 2.2 * SP);
      pen.raw(
        `<rect class="slot${id === active ? ' active' : ''}" x="${(centre - width / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${width.toFixed(1)}" height="${(bottom - top).toFixed(1)}" rx="6"/>`,
      );
    }
    this.drawTarget(pen);
    this.drawLandmarks(pen);
    this.under.innerHTML = pen.toString();
  }

  private drawTarget(pen: Pen): void {
    const { target } = this;
    const slot = this.slots.find((s) => s.id === target?.slot);
    if (!target || !slot) return;
    const top = this.layout.systems[slot.box.system]?.staffTops[target.staff] as number;
    const y = yOfStep(target.step, top);
    pen.raw(
      `<ellipse class="target" data-target cx="${(slot.box.x + 0.6 * SP).toFixed(1)}" cy="${y}" rx="${1.3 * SP}" ry="${0.85 * SP}"/>`,
    );
  }

  private drawLandmarks(pen: Pen): void {
    const { width, systems } = this.layout;
    for (const p of this.options.landmarks ?? []) {
      this.score.staves.forEach((staff, i) => {
        const step = stepOf(p, staff.clef);
        if (step < -3 || step > 11) return;
        if (this.score.staves.length > 1 && i === 1) return;
        for (const system of systems) {
          const y = yOfStep(step, system.staffTops[i] as number);
          const x = width - 1.1 * SP;
          pen.open('landmark');
          if (step < 0 || step > 8) pen.rect(x - 1.1 * SP, y - LEDGER / 2, 2.2 * SP, LEDGER);
          pen.raw(`<circle cx="${x}" cy="${y}" r="${0.8 * SP}"/>`);
          pen.text(noteName(p), x, y + 0.42 * SP, 'landmark-text');
          pen.close();
        }
      });
    }
  }

  private drawGhost(): void {
    const { cursor, options } = this;
    const slot = this.slots.find((s) => s.id === cursor?.slot);
    if (!cursor || !slot || !options.input) {
      this.over.textContent = '';
      return;
    }
    const tool = options.input.tool();
    const top = this.layout.systems[slot.box.system]?.staffTops[cursor.staff] as number;
    const clef = this.score.staves[cursor.staff]?.clef as ClefId;
    const pen = new Pen();
    pen.open('event tone-ghost');
    if (tool.kind === 'sign') {
      const glyph = ACCIDENTAL_GLYPH[tool.sign];
      pen.glyph(glyph, slot.box.x + 0.6 * SP - glyphWidth(glyph) / 2, yOfStep(cursor.step, top));
    } else if (tool.kind === 'rest') drawRest(pen, tool.dur, slot.box.x, top);
    else {
      const event = noteEvent(pitchAt(cursor.step, clef), tool.dur);
      drawNote(pen, placeNote(event, clef, slot.box.x, top), [tool.sign]);
    }
    pen.close();
    this.over.innerHTML = pen.toString();
  }
}

/** A still picture of a score at its natural width, for cards and lists. */
export function staffPicture(score: Score, label: string, space = 14): HTMLElement {
  const width = naturalWidth(score);
  const { height, markup } = layoutScore(score, { width, range: [2, 6] });
  const px = space / SP;
  return h('span', {
    class: 'staff-picture',
    html: `<svg role="img" aria-label="${label.replace(/["<&]/g, '')}" viewBox="0 0 ${width.toFixed(1)} ${height.toFixed(1)}" width="${(width * px).toFixed(0)}" height="${(height * px).toFixed(0)}">${markup}</svg>`,
  });
}

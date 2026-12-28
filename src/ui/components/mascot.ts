import { h, prefersReducedMotion } from '../../core/dom.ts';

export type Mood = 'idle' | 'happy' | 'oops' | 'think' | 'proud';

/**
 * The clefling: a drop of ink whose tip curls like a clef. It lives in one SVG;
 * moods only switch classes, and CSS does the rest.
 */
const BODY = `<svg viewBox="0 0 64 66" aria-hidden="true">
  <ellipse class="cl-shadow" cx="32" cy="62.500" rx="15" ry="2.500"/>
  <g class="cl-body">
    <path class="cl-ink" d="M31 21C25 28 13 33 13 45.500 13 55.500 21.500 61 32 61s19-5.500 19-15.500C51 34 40 30 35.500 20.500z"/>
    <path class="cl-curl" d="M33 26C29 17 31 6 39 6.500c6 .4 7 8 1.500 9-3.500.6-5-3-2.500-4.800"/>
    <ellipse class="cl-shine" cx="20.500" cy="43" rx="2.200" ry="4.800" transform="rotate(18 20.500 43)"/>
    <g class="cl-eyes-open"><circle cx="26.500" cy="45" r="4.600"/><circle cx="38.500" cy="45" r="4.600"/>
      <g class="cl-pupils"><circle cx="27.300" cy="45.400" r="2.300"/><circle cx="39.300" cy="45.400" r="2.300"/></g></g>
    <path class="cl-eyes-happy" d="M22.500 46c1.500-4 6.500-4 8 0M34.500 46c1.500-4 6.500-4 8 0"/>
    <path class="cl-mouth cl-smile" d="M28.500 52.500c2 2.600 6 2.600 8 0"/>
    <ellipse class="cl-mouth cl-o" cx="32.500" cy="54" rx="2.200" ry="2.600"/>
  </g>
</svg>`;

export class Mascot {
  readonly el = h('div', { class: 'mascot', dataset: { mood: 'idle' }, html: BODY });
  private timer: ReturnType<typeof setTimeout> | undefined;

  /** Shows a mood; short ones fall back to idle by themselves. */
  mood(mood: Mood, ms = mood === 'idle' || mood === 'think' ? 0 : 1400): void {
    clearTimeout(this.timer);
    this.el.dataset.mood = mood;
    if (!prefersReducedMotion() && (mood === 'happy' || mood === 'oops' || mood === 'proud')) {
      // Restart the animation even when the mood is the same as before.
      const body = this.el.querySelector('.cl-body') as SVGElement;
      body.style.animation = 'none';
      void body.getBoundingClientRect();
      body.style.animation = '';
    }
    if (ms) this.timer = setTimeout(() => this.mood('idle'), ms);
  }
}

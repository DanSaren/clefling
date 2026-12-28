import { h, prefersReducedMotion } from '../../core/dom.ts';

/** A few drops of ink flying from a point. They remove themselves when they land. */
export function splash(x: number, y: number, amount = 8, tone: 'good' | 'gold' = 'good'): void {
  if (prefersReducedMotion() || !('animate' in Element.prototype)) return;
  const layer = h('div', { class: 'splash', 'aria-hidden': 'true' });
  document.body.append(layer);
  let last: Animation | undefined;
  for (let i = 0; i < amount; i++) {
    const size = 3 + Math.random() * 6;
    const angle = (i / amount) * Math.PI * 2 + Math.random() * 0.6;
    const reach = 18 + Math.random() * 34;
    const drop = h('i', { class: tone, style: `left:${x}px;top:${y}px;width:${size}px;height:${size}px` });
    layer.append(drop);
    const dx = Math.cos(angle) * reach;
    const dy = Math.sin(angle) * reach;
    last = drop.animate(
      [
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${dx * 1.1}px), calc(-50% + ${dy + 22}px)) scale(.2)`, opacity: 0 },
      ],
      { duration: 480 + Math.random() * 180, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' },
    );
  }
  if (last) last.onfinish = () => setTimeout(() => layer.remove(), 200);
}

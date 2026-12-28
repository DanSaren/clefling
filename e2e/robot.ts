/**
 * Runs inside the page. Plays whatever lesson is open by following the "Show me"
 * button, which every exercise has. Returns the kinds of exercise it met.
 */
export async function robot(options: { limit: number }): Promise<{ steps: number; result: string }> {
  const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
  const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector);
  const visible = (el: HTMLElement | null): el is HTMLElement => !!el && !el.hidden && el.offsetParent !== null;
  const press = (x: number, y: number): void => {
    const svg = $('.staff-input svg') as SVGElement;
    svg.setPointerCapture = () => {}; // refuses pointers that no hand is moving
    for (const type of ['pointermove', 'pointerdown', 'pointerup']) {
      svg.dispatchEvent(
        new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerType: 'mouse', button: type === 'pointermove' ? -1 : 0 }),
      );
    }
  };
  const centre = (el: Element): [number, number] => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };

  let stuck = 0;
  for (let steps = 1; steps < options.limit; steps++) {
    if ($('.result')) return { steps, result: ($('.result') as HTMLElement).innerText };
    const next = $('.actions .primary');
    if (visible(next)) {
      next.click();
      await wait(0);
      stuck = 0;
      continue;
    }
    if ($('.tap-pad')) return { steps, result: 'tap' };
    const hint = $('[title="Show me (H)"]') as HTMLButtonElement;
    const before = $('.sheet')?.innerHTML;
    for (const old of document.querySelectorAll('.hinted')) old.classList.remove('hinted');
    hint.click();
    const target = $('[data-target]');
    const active = $('.slot.active');
    const marked = $('.letter.hinted, .tool.hinted, .zone.hinted');
    const options4 = [...document.querySelectorAll<HTMLButtonElement>('.option:enabled')];
    if (marked) marked.click();
    else if (target) press(...centre(target));
    else if (active) press(...centre(active));
    else if (options4.length === 1) (options4[0] as HTMLButtonElement).click();
    await wait(0);
    if ($('.sheet')?.innerHTML === before && !options4.length) {
      if (++stuck > 6) throw new Error(`Stuck at "${$('.prompt')?.textContent}" / "${$('.speech')?.textContent}"`);
      await wait(150);
    } else stuck = 0;
  }
  throw new Error(`Endless: "${$('.prompt')?.textContent}"`);
}

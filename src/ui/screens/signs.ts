import { wake } from '../../audio/engine.ts';
import { playScore } from '../../audio/player.ts';
import { h, replace, type Scope } from '../../core/dom.ts';
import { CATEGORIES, type Category, SIGNS, type Sign } from '../../curriculum/glossary.ts';
import { artPicture } from '../components/art.ts';
import { icon } from '../components/icons.ts';
import { StaffView } from '../components/staff-view.ts';

export function signsScreen(root: HTMLElement, scope: Scope, argument: string): void {
  let category: Category | 'all' = 'all';
  let stop = (): void => {};
  scope.add(() => stop());
  const search = h('input', { type: 'search', placeholder: 'Search by name or meaning', 'aria-label': 'Search signs' });
  const filters = h('div', { class: 'filters', role: 'group', 'aria-label': 'Kinds of sign' });
  const list = h('div', { class: 'signs' });
  const detail = h('aside', { class: 'panel sign-detail', 'aria-live': 'polite' });

  const chips = (['all', ...Object.keys(CATEGORIES)] as (Category | 'all')[]).map((id) =>
    h(
      'button',
      {
        type: 'button',
        class: 'chip',
        dataset: { id },
        onclick: () => {
          category = id;
          draw();
        },
      },
      id === 'all' ? 'All' : CATEGORIES[id],
    ),
  );
  filters.append(...chips);
  // Cards are made once and then only shown or hidden.
  const cards = SIGNS.map((sign) => ({
    sign,
    text: `${sign.name} ${sign.meaning} ${sign.detail}`.toLowerCase(),
    el: h(
      'button',
      { type: 'button', class: 'sign', onclick: () => open(sign, true) },
      h('span', { class: 'sign-art' }, artPicture(sign.art, '', 11)),
      h('span', { class: 'sign-name' }, sign.name),
    ),
  }));
  const empty = h('p', { class: 'soft', hidden: true }, 'No sign matches that. Try another word.');
  list.append(...cards.map((c) => c.el), empty);

  function draw(): void {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const { sign, text, el } of cards) {
      const visible = (category === 'all' || sign.category === category) && words.every((w) => text.includes(w));
      el.hidden = !visible;
      if (visible) shown++;
    }
    empty.hidden = shown > 0;
    for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.id === category));
  }

  function open(sign: Sign, scroll = false): void {
    stop();
    detail.hidden = false;
    for (const c of cards) c.el.setAttribute('aria-pressed', String(c.sign === sign));
    replace(
      detail,
      h('div', { class: 'detail-art' }, artPicture(sign.art, '', 24)),
      h('h2', null, sign.name),
      h('p', { class: 'meaning' }, `${sign.meaning}.`),
      h('p', null, sign.detail),
    );
    const { example } = sign;
    if (example) {
      const staff = new StaffView({ score: example.score, label: `Example: ${sign.name}`, space: 13 }, scope);
      const play = (): void => {
        stop();
        wake();
        stop = playScore(example.score, { bpm: example.bpm, order: example.order, onCue: (a) => staff.flash(a, 'sounding', 300) });
      };
      detail.append(staff.el, h('button', { type: 'button', class: 'quiet', onclick: play }, icon('play'), 'Hear it'));
    }
    if (scroll && matchMedia('(max-width: 860px)').matches) detail.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  search.addEventListener('input', draw);
  root.append(
    h(
      'main',
      { class: 'page' },
      h('h1', null, 'Signs'),
      h('p', { class: 'lead' }, 'Every sign in the course, what it means and how it sounds.'),
      h('div', { class: 'signs-layout' }, h('div', null, h('label', { class: 'search' }, icon('search'), search), filters, list), detail),
    ),
  );
  draw();
  // On a phone the list comes first, until a sign is chosen.
  const wanted = SIGNS.find((s) => s.id === argument);
  const roomy = matchMedia('(min-width: 861px)').matches;
  detail.hidden = !wanted && !roomy;
  if (!detail.hidden) open(wanted ?? (SIGNS[0] as Sign));
}

import { setVolumes, wake } from '../audio/engine.ts';
import { h, replace, Scope } from '../core/dom.ts';
import { song } from '../curriculum/songs.ts';
import { shareHeight } from '../platform/embed-bridge.ts';
import { currentStreak, dayOf } from '../progress/rules.ts';
import { progress } from '../progress/store.ts';
import type { Settings } from '../progress/types.ts';
import { setNaming } from '../theory/naming.ts';
import { type IconName, icon } from './components/icons.ts';
import { Mascot } from './components/mascot.ts';
import { homeScreen } from './screens/home.ts';
import { lessonScreen } from './screens/lesson.ts';
import { practiceScreen, readChoice } from './screens/practice.ts';
import { progressScreen } from './screens/progress.ts';
import { settingsScreen } from './screens/settings.ts';
import { signsScreen } from './screens/signs.ts';
import { songsScreen } from './screens/songs.ts';
import { dailySession, lessonSession, practiceSession, type Session } from './session.ts';

type Screen = (root: HTMLElement, scope: Scope, argument: string) => void;

const TABS: readonly { path: string; label: string; icon: IconName; screen: Screen }[] = [
  { path: '', label: 'Learn', icon: 'learn', screen: homeScreen },
  { path: 'practice', label: 'Practice', icon: 'practice', screen: practiceScreen },
  { path: 'songs', label: 'Songs', icon: 'songs', screen: songsScreen },
  { path: 'signs', label: 'Signs', icon: 'signs', screen: signsScreen },
  { path: 'progress', label: 'Progress', icon: 'progress', screen: progressScreen },
  { path: 'settings', label: 'Settings', icon: 'settings', screen: settingsScreen },
];

/** Routes that open a session: each makes a fresh one, so "Again" gets new questions. */
const SESSIONS: Readonly<Record<string, (argument: string) => Session | null>> = {
  lesson: lessonSession,
  set: (argument) => practiceSession(readChoice(argument)),
  daily: () => dailySession(progress.get()),
  song: (argument) => {
    const write = argument.endsWith('-write');
    const s = song(argument.replace(/-write$/, ''));
    return { title: s.title, cards: [], rounds: s.phrases.map((_, phrase) => ({ type: 'song', config: { song: s.id, phrase, write } })) };
  },
};

/** Addresses can be typed, old or damaged. Whatever cannot be opened leads home. */
function resolve(hash: string): { name: string; argument: string; session: Session | null } {
  try {
    const [name = '', argument = ''] = decodeURIComponent(hash.replace(/^#\/?/, '')).split('/');
    return { name, argument, session: SESSIONS[name]?.(argument) ?? null };
  } catch {
    return { name: '', argument: '', session: null };
  }
}

export function startApp(root: HTMLElement): void {
  const outlet = h('div', { class: 'outlet' });
  const streak = h('a', { class: 'streak', href: '#/progress' });
  const mute = h('button', { type: 'button', class: 'round' });
  const links = TABS.map((t) => h('a', { href: `#/${t.path}` }, icon(t.icon), h('span', null, t.label)));
  const header = h(
    'header',
    { class: 'top' },
    h('a', { class: 'brand', href: '#/', 'aria-label': 'Clefling, home' }, new Mascot().el, h('span', null, 'Clefling')),
    h('nav', { 'aria-label': 'Main' }, links),
    h('div', { class: 'top-end' }, streak, mute),
  );
  root.append(header, outlet);

  apply(progress.get().settings);
  let settings = progress.get().settings;
  progress.watch((save) => {
    if (save.settings !== settings) apply(save.settings);
    settings = save.settings;
    showHeader();
  });

  let loud = settings.music || 0.8;
  mute.onclick = () => {
    const { music } = progress.get().settings;
    if (music > 0) loud = music;
    progress.change(music > 0 ? { music: 0, effects: 0 } : { music: loud, effects: loud * 0.75 });
  };

  let muted: boolean | null = null;
  function showHeader(): void {
    const save = progress.get();
    const days = currentStreak(save, dayOf(new Date()));
    streak.hidden = days < 1;
    replace(streak, icon('flame'), h('span', null, days));
    streak.title = `${days} ${days === 1 ? 'day' : 'days'} in a row`;
    const now = save.settings.music === 0;
    if (now === muted) return;
    muted = now;
    replace(mute, icon(now ? 'muted' : 'sound'));
    mute.title = now ? 'Turn sound on' : 'Turn sound off';
    mute.setAttribute('aria-label', mute.title);
  }
  showHeader();

  let scope = new Scope();
  function route(): void {
    scope.close();
    scope = new Scope();
    outlet.textContent = '';
    const { name, argument, session } = resolve(location.hash);
    root.classList.toggle('in-session', !!session);
    if (session) lessonScreen(session, () => SESSIONS[name]?.(argument) as Session)(outlet, scope);
    else {
      const tab = TABS.find((t) => t.path === name) ?? (TABS[0] as (typeof TABS)[number]);
      links.forEach((a, i) => (TABS[i] === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
      tab.screen(outlet, scope, argument);
      document.title = tab.path ? `${tab.label} \u2013 Clefling` : 'Clefling';
    }
    scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  route();

  // Browsers only allow sound after a gesture; the first one of any kind will do.
  for (const type of ['pointerdown', 'keydown'] as const) addEventListener(type, wake, { capture: true, passive: true });
  shareHeight(root);
}

function apply(s: Settings): void {
  const root = document.documentElement;
  const wanted = new URLSearchParams(location.search).get('theme');
  root.dataset.theme = wanted === 'light' || wanted === 'dark' ? wanted : s.theme;
  root.dataset.motion = s.motion;
  setNaming(s.naming);
  setVolumes(s.music, s.effects);
}

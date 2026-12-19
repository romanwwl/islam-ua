import groups from '../data/orbit.json';
import { shuffle } from './quiz';

export { groups };
export type Group = keyof typeof groups;
export type Word = typeof groups.furniture.words[number] & { group: Group };
export type Stage = { lanes: Group[]; words: Word[] };
export type Answer = { word: Word; choice: Group; points: number };
export const duration = 60_000;

// Draw from each category at most twice, using different words each time.
// Keep the same choices for three words from each lane, as in a sorting game.
export function deal(): Stage[] {
  const keys = shuffle(Object.keys(groups) as Group[]);
  const pile = keys.concat(keys);
  const decks = new Map(keys.map(k => [k, shuffle([...groups[k].words])]));
  return [2, 3, 3, 3, 3, 3, 3].map(count => {
    const lanes = shuffle(pile.splice(0, count));
    const words = lanes.flatMap(group =>
      decks.get(group)!.splice(0, 3).map(word => ({ ...word, group })));
    return { lanes, words: shuffle(words) };
  });
}

export type Game = {
  stages: Stage[]; level: number; index: number; history: Answer[];
  phase: 'play' | 'feedback' | 'review' | 'done';
  remaining: number; since: number; elapsed: number; paused: boolean; score: number;
};
export function freshGame(): Game {
  return { stages: deal(), level: 0, index: 0, history: [], phase: 'play',
    remaining: duration, since: 0, elapsed: 0, paused: false, score: 0 };
}

// Count only the time available for answering. The opening word is a free warm-up.
export const ticking = (g: Game) => g.phase === 'play' && !g.paused && g.history.length > 0;
const spent = (g: Game, now: number) => ticking(g) ? Math.max(0, now - g.since) : 0;
export const left = (g: Game, now: number) => Math.max(0, g.remaining - spent(g, now));

type Action = { type: 'tap'; choice: Group } | { type: 'pause' | 'resume' | 'advance' | 'timeout' };
export function step(g: Game, action: Action, now: number): Game {
  const stage = g.stages[g.level];
  const remaining = left(g, now);
  if (g.phase === 'done') return g;
  if (!remaining) return { ...g, remaining: 0, phase: 'done', paused: false };
  if (g.paused) return action.type === 'resume' ? { ...g, since: now, paused: false } : g;
  if (action.type === 'pause') return { ...g, remaining, elapsed: g.elapsed + spent(g, now), paused: true };
  if (action.type === 'tap' && g.phase === 'play' && stage.lanes.includes(action.choice)) {
    const word = stage.words[g.index];
    const ms = g.elapsed + spent(g, now);
    const speed = g.history.length ? Math.max(0, 50 - Math.floor(ms / 50)) : 0;
    const points = word.group === action.choice ? 100 + speed : 0;
    return { ...g, phase: 'feedback', remaining, elapsed: 0, score: g.score + points,
      history: [...g.history, { word, points, choice: action.choice }] };
  }
  if (action.type === 'advance') {
    if (g.phase === 'review') return { ...g, phase: 'play', level: g.level + 1, index: 0, since: now };
    if (g.phase === 'feedback') {
      if (g.index + 1 < stage.words.length) return { ...g, phase: 'play', index: g.index + 1, since: now };
      return { ...g, phase: g.level + 1 === g.stages.length ? 'done' : 'review' };
    }
  }
  return g;
}

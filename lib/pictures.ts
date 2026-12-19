import { homeWords, type HomeId } from '../data/homeWords';
import { getItem, pickDeck, record } from './progress';
import { loadRaw, save } from './storage';
import { shuffle } from './quiz';

export const ROUND_SIZE = 30;
const ids = Object.keys(homeWords) as HomeId[];
const key = 'islamua_pictures_v1';
const mode = 'pictures';
type Question = { target: HomeId; options: HomeId[] };
export type Round = { questions: Question[]; answers: (HomeId | null)[]; review: boolean };

// A scene can contain another answer, and some nouns have overlapping meanings.
const avoid: HomeId[][] = [
  ['house', 'window', 'door', 'plant'], ['kitchen', 'oven', 'sink', 'wardrobe', 'microwave', 'pot'],
  ['wardrobe', 'dresser', 'bookcase'], ['bookcase', 'book'], ['bed', 'pillow'], ['sofa', 'pillow'],
  ['broom', 'vacuum'], ['cup', 'glass', 'plate'], ['plate', 'bowl'], ['laundry', 'towel'],
];

function compatible(a: HomeId, b: HomeId) {
  return a !== b && !avoid.some(group => group.includes(a) && group.includes(b));
}

export function newRound(retry?: HomeId[]): Round {
  const targets = retry ? shuffle([...retry]) : pickDeck(mode, ids, id => id, ROUND_SIZE);
  // Introduce the game with a short word and a clear silhouette on the first visit.
  const intro = !retry && ids.every(id => !getItem(mode, id));
  if (intro) {
    const index = targets.indexOf('sofa');
    if (index > 0) targets[index] = targets[0];
    targets[0] = 'sofa';
  }
  const questions = targets.map((target, i) => {
    const options = [target];
    const candidates: HomeId[] = intro && !i ? ['plant', 'lamp', 'chair'] : shuffle([...ids]);
    for (const id of candidates) {
      if (options.every(other => compatible(id, other))) options.push(id);
      if (options.length === 4) break;
    }
    return { target, options: shuffle(options) };
  });
  return { questions, answers: [], review: !!retry };
}

export function readRound() {
  const r = loadRaw<Round | null>(key, null);
  if (!r || !Array.isArray(r.questions) || !Array.isArray(r.answers) ||
      !r.questions.length || r.questions.length > ROUND_SIZE || r.answers.length > r.questions.length ||
      (!r.review && r.questions.length !== ROUND_SIZE)) return null;
  const valid = r.questions.every((q, i) => q && Array.isArray(q.options) && q.options.length === 4 &&
    new Set(q.options).size === 4 && q.options.includes(q.target) && q.options.every(id => ids.includes(id)) &&
    (i >= r.answers.length || r.answers[i] === null || q.options.includes(r.answers[i]!)));
  return valid ? r : null;
}

export function saveRound(r: Round) { save(key, r); }
export function submit(r: Round, choice: HomeId | null): Round {
  const question = r.questions[r.answers.length];
  if (!question || (choice !== null && !question.options.includes(choice))) return r;
  const next = { ...r, answers: [...r.answers, choice] };
  saveRound(next);
  record(mode, question.target, choice === question.target);
  return next;
}
export const missed = (r: Round) => r.answers.flatMap((a, i) =>
  a === r.questions[i].target ? [] : [r.questions[i].target]);

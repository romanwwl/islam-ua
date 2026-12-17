import { MODES, buildOptions, shuffle } from './quiz';
import { dayKey, pickDeck, record } from './progress';
import { gapParts } from './spelling';
import { loadRaw, save } from './storage';

const types = ['alphabet', 'numbers', 'dict', 'missing', 'harakat'] as const;
export const MIX_SIZE = types.length * 2;
type Kind = typeof types[number];

export type Question = {
  kind: Kind;
  id: string;
  prompt: string;
  hint?: string;
  audio?: string;
  options: string[];
  answer: string;
};
export type Mix = { day: string; questions: Question[]; choices: string[] };
const key = 'islamua_mix_v1';

function missingPrompt(word: string, index: number) {
  const { before, gap, after } = gapParts(word, index);
  return before + gap + after;
}

// Keep a separate deck so a short round never overwrites a paused quiz or review.
export function newMix(): Mix {
  const questions = types.flatMap(kind => {
    const cfg = MODES[kind];
    return pickDeck(kind, cfg.data, cfg.id, 2).map(item => ({
      kind, id: cfg.id(item),
      prompt: kind === 'alphabet' ? item.c : kind === 'missing'
        ? missingPrompt(item.sk, item.idx)
        : kind === 'harakat' ? item.sk : item.ar,
      hint: kind === 'missing' || kind === 'harakat' ? item.tr : undefined,
      audio: kind === 'alphabet' ? item.audio : undefined,
      options: buildOptions(kind, item).map(cfg.label),
      answer: cfg.label(item),
    }));
  });
  return { day: dayKey(), questions: shuffle(questions), choices: [] };
}

export function saveMix(m: Mix) { save(key, m); }

export function readMix(): Mix | null {
  const m = loadRaw<Mix | null>(key, null);
  if (!m || m.day !== dayKey() || !Array.isArray(m.questions) || m.questions.length !== MIX_SIZE ||
    !Array.isArray(m.choices) || m.choices.length > MIX_SIZE) return null;
  return m.questions.every((q, i) => q && types.includes(q.kind) &&
    Array.isArray(q.options) && q.options.includes(q.answer) &&
    (i >= m.choices.length || q.options.includes(m.choices[i]))) ? m : null;
}

export const points = (m: Mix) => m.choices.filter((v, i) => v === m.questions[i].answer).length;

export function answerMix(m: Mix, value: string): Mix {
  const q = m.questions[m.choices.length];
  if (!q || !q.options.includes(value)) return m;
  const next = { ...m, choices: [...m.choices, value] };
  saveMix(next);
  record(q.kind, q.id, value === q.answer);
  return next;
}

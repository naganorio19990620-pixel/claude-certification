import type { Progress, QStat, Question } from './types';

export type Rng = () => number;

export function shuffle<T>(arr: readonly T[], rng: Rng = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const stat = (p: Progress, id: string): QStat => p.q[id] ?? { n: 0, ok: 0, last: null };

/** 未回答 → 直近で不正解 → それ以外 の順に並べ、各グループ内はシャッフルする */
export function buildQueue(qs: readonly Question[], p: Progress, rng: Rng = Math.random): string[] {
  const groups: string[][] = [[], [], []];
  for (const q of qs) {
    const s = stat(p, q.id);
    groups[s.n === 0 ? 0 : s.last === false ? 1 : 2].push(q.id);
  }
  return groups.flatMap((g) => shuffle(g, rng));
}

export const isCorrect = (picked: readonly number[], answer: readonly number[]) =>
  picked.length === answer.length && picked.every((x) => answer.includes(x));

export function record(p: Progress, id: string, ok: boolean): Progress {
  const s = stat(p, id);
  return { ...p, q: { ...p.q, [id]: { n: s.n + 1, ok: s.ok + (ok ? 1 : 0), last: ok } } };
}

export function toggleBookmark(p: Progress, id: string): Progress {
  return { ...p, bm: p.bm.includes(id) ? p.bm.filter((x) => x !== id) : [...p.bm, id] };
}

/** 選択の切り替え。multi は正解数まで選べる */
export function togglePick(q: Question, picked: readonly number[], ci: number): number[] {
  if (q.type !== 'multi') return [ci];
  if (picked.includes(ci)) return picked.filter((x) => x !== ci);
  return picked.length < q.answer.length ? [...picked, ci] : [...picked];
}

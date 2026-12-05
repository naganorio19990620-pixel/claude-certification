import { describe, expect, it } from 'vitest';
import type { Progress, Question } from './types';
import { buildQueue, isCorrect, record, toggleBookmark, togglePick } from './logic';

const q = (id: string, type: 'single' | 'multi' = 'single'): Question => ({
  id, domain: 'D3', topic: 't', type, question: 'q', choices: ['a', 'b', 'c', 'd', 'e'],
  answer: type === 'multi' ? [0, 2] : [1], why: [], explanation: '', takeaway: '', refs: [],
});
const empty: Progress = { q: {}, bm: [] };

describe('buildQueue', () => {
  it('未回答 → 不正解 → 正解済み の順に並ぶ', () => {
    let p = record(empty, 'ok', true);
    p = record(p, 'ng', false);
    const order = buildQueue([q('ok'), q('ng'), q('new')], p, () => 0.5);
    expect(order).toEqual(['new', 'ng', 'ok']);
  });
});

describe('isCorrect', () => {
  it('順不同で一致すれば正解', () => {
    expect(isCorrect([2, 0], [0, 2])).toBe(true);
    expect(isCorrect([0], [0, 2])).toBe(false);
    expect(isCorrect([0, 1], [0, 2])).toBe(false);
  });
});

describe('togglePick', () => {
  it('single は選び直しで置き換わる', () => {
    expect(togglePick(q('a'), [1], 3)).toEqual([3]);
  });
  it('multi は正解数まで選べて、もう一度押すと外れる', () => {
    const m = q('m', 'multi');
    expect(togglePick(m, [0], 2)).toEqual([0, 2]);
    expect(togglePick(m, [0, 2], 3)).toEqual([0, 2]);
    expect(togglePick(m, [0, 2], 0)).toEqual([2]);
  });
});

describe('record / toggleBookmark', () => {
  it('回数と直近の結果を記録する', () => {
    const p = record(record(empty, 'x', true), 'x', false);
    expect(p.q.x).toEqual({ n: 2, ok: 1, last: false });
  });
  it('あとで見るを切り替える', () => {
    const p = toggleBookmark(empty, 'x');
    expect(p.bm).toEqual(['x']);
    expect(toggleBookmark(p, 'x').bm).toEqual([]);
  });
});

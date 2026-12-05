import { describe, expect, it } from 'vitest';
import type { Progress, Question } from './types';
import { EMPTY, buildQueue, daily, isCorrect, mergeProgress, migrate, record, streak, toggleBookmark, togglePick, weakest } from './logic';

const q = (id: string, type: 'single' | 'multi' = 'single', domain = 'D1'): Question => ({
  id, cert: 'c', domain, topic: id, type, question: 'q', choices: ['a', 'b', 'c', 'd', 'e'],
  answer: type === 'multi' ? [0, 2] : [1], why: [], explanation: '', takeaway: '', refs: [],
});
const T = new Date(2026, 11, 5, 12).getTime();
const DAY = 86400000;

describe('buildQueue', () => {
  it('未回答 → 不正解 → 正解済み の順に並ぶ', () => {
    let p = record(EMPTY, 'c:ok', true);
    p = record(p, 'c:ng', false);
    expect(buildQueue([q('ok'), q('ng'), q('new')], p, () => 0.5)).toEqual(['c:new', 'c:ng', 'c:ok']);
  });
});

describe('isCorrect / togglePick', () => {
  it('順不同で一致すれば正解', () => {
    expect(isCorrect([2, 0], [0, 2])).toBe(true);
    expect(isCorrect([0], [0, 2])).toBe(false);
  });
  it('multi は正解数まで選べて、もう一度押すと外れる', () => {
    const m = q('m', 'multi');
    expect(togglePick(m, [0], 2)).toEqual([0, 2]);
    expect(togglePick(m, [0, 2], 3)).toEqual([0, 2]);
    expect(togglePick(m, [0, 2], 0)).toEqual([2]);
    expect(togglePick(q('s'), [1], 3)).toEqual([3]);
  });
});

describe('record / toggleBookmark', () => {
  it('回数・直近の結果・ログを記録する', () => {
    const p = record(record(EMPTY, 'c:x', true, T), 'c:x', false, T + 1);
    expect(p.q['c:x']).toEqual({ n: 2, ok: 1, last: false });
    expect(p.log).toEqual([{ t: T, k: 'c:x', ok: true }, { t: T + 1, k: 'c:x', ok: false }]);
  });
  it('あとで見るを切り替える', () => {
    const p = toggleBookmark(EMPTY, 'c:x');
    expect(p.bm).toEqual(['c:x']);
    expect(toggleBookmark(p, 'c:x').bm).toEqual([]);
  });
});

describe('migrate', () => {
  it('旧形式のキーに developer-f を付け、log を補う', () => {
    const p = migrate({ q: { tu001: { n: 1, ok: 1, last: true } }, bm: ['tu002'] });
    expect(p).toEqual({ q: { 'developer-f:tu001': { n: 1, ok: 1, last: true } }, bm: ['developer-f:tu002'], log: [] });
  });
  it('壊れたデータは空にする', () => {
    expect(migrate('x')).toEqual(EMPTY);
  });
});

describe('mergeProgress', () => {
  it('ログを重複なく合算し、集計をログから作り直す', () => {
    const a = record(EMPTY, 'c:x', true, T);
    const b = record(record(EMPTY, 'c:x', true, T), 'c:x', false, T + 5);
    const m = mergeProgress(a, toggleBookmark(b, 'c:y'));
    expect(m.log).toHaveLength(2);
    expect(m.q['c:x']).toEqual({ n: 2, ok: 1, last: false });
    expect(m.bm).toEqual(['c:y']);
  });
});

describe('daily / streak / weakest', () => {
  const p: Progress = [
    [T, true], [T, false], [T - DAY, true], [T - 3 * DAY, true],
  ].reduce<Progress>((acc, [t, ok]) => record(acc, 'c:x', ok as boolean, t as number), EMPTY);

  it('日ごとに回答数と正解数を数える', () => {
    const d = daily(p.log, 'c:', 7, new Date(T));
    expect(d).toHaveLength(7);
    expect(d[6]).toEqual({ date: '2026-12-05', n: 2, ok: 1 });
    expect(d[5].n).toBe(1);
    expect(daily(p.log, 'other:', 7, new Date(T))[6].n).toBe(0);
  });
  it('連続日数は今日から途切れるまで', () => {
    expect(streak(p.log, 'c:', new Date(T))).toBe(2);
    expect(streak(p.log, 'c:', new Date(T + DAY))).toBe(2);
    expect(streak(p.log, 'c:', new Date(T + 2 * DAY))).toBe(0);
  });
  it('苦手な問題は直近の不正解を優先する', () => {
    let s = record(EMPTY, 'c:a', false);
    s = record(record(s, 'c:b', false), 'c:b', true);
    s = record(s, 'c:c', true);
    expect(weakest([q('a'), q('b'), q('c')], s).map((x) => x.id)).toEqual(['a', 'b']);
  });
});

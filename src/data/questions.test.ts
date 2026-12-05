import { describe, expect, it } from 'vitest';
import { CERTS, CERT, QUESTIONS, qkey } from './index';

// 問題データの品質検査。問題を足すたびに npm test で自動的に確認される。
const len = (s: string) => [...s].length;

describe('問題データの構造', () => {
  it.each(QUESTIONS.map((q) => [qkey(q), q] as const))('%s', (_, q) => {
    for (const k of ['id', 'domain', 'topic', 'question', 'explanation', 'takeaway'] as const) expect(q[k], k).toBeTruthy();
    expect(CERT[q.cert].domains.map((d) => d.id)).toContain(q.domain);
    expect(q.choices.length).toBeGreaterThanOrEqual(4);
    expect(q.choices.length).toBeLessThanOrEqual(5);
    expect(new Set(q.choices).size, '選択肢の重複').toBe(q.choices.length);
    expect(q.why.length, 'why は選択肢と同数').toBe(q.choices.length);
    expect(q.refs.length).toBeGreaterThan(0);
    for (const a of q.answer) expect(a >= 0 && a < q.choices.length, 'answer の範囲').toBe(true);
    if (q.type === 'single') expect(q.answer).toHaveLength(1);
    else {
      expect(q.answer.length).toBeGreaterThanOrEqual(2);
      expect(q.question, '「Nつ選べ」と正解数を一致させる').toContain(`${q.answer.length}つ選べ`);
    }
    for (const a of q.answer) expect(q.why[a], '正解の why は「正解。」で始める').toMatch(/^正解。/);
    if (q.diagram) {
      expect(q.diagram.svg).toMatch(/^<svg[\s>]/);
      expect(q.diagram.svg).not.toMatch(/<script|<style|<foreignObject|on\w+=/i);
      expect(q.diagram.svg).toContain('aria-label=');
      expect(q.diagram.caption).toBeTruthy();
    }
  });

  it('ID と問題文が重複しない', () => {
    const ids = QUESTIONS.map(qkey);
    expect(new Set(ids).size).toBe(ids.length);
    const stems = QUESTIONS.map((q) => (q.scenario ?? '') + q.question + (q.code ?? ''));
    expect(new Set(stems).size).toBe(stems.length);
  });
});

describe('長さの偏り（正解だけ長いと読まずに当たる）', () => {
  it('正解が誤答の最長より1.3倍以上長い問題がない', () => {
    const bad = QUESTIONS.filter((q) => {
      const L = q.choices.map(len);
      const right = Math.max(...q.answer.map((i) => L[i]));
      const wrong = Math.max(...L.filter((_, i) => !q.answer.includes(i)));
      return right >= wrong * 1.3;
    }).map((q) => q.id);
    expect(bad).toEqual([]);
  });

  it('正解と誤答の平均文字数の比が 1.25 未満', () => {
    let sc = 0, nc = 0, sw = 0, nw = 0;
    for (const q of QUESTIONS)
      q.choices.forEach((c, i) => (q.answer.includes(i) ? ((sc += len(c)), nc++) : ((sw += len(c)), nw++)));
    expect(sc / nc / (sw / nw)).toBeLessThan(1.25);
  });

  it('正解が最長の選択肢である問題は半分未満', () => {
    const longest = QUESTIONS.filter((q) => {
      const L = q.choices.map(len);
      return Math.max(...q.answer.map((i) => L[i])) > Math.max(...L.filter((_, i) => !q.answer.includes(i)));
    });
    expect(longest.length).toBeLessThan(QUESTIONS.length / 2);
  });
});

describe('資格の定義', () => {
  it.each(CERTS.map((c) => [c.id, c] as const))('%s', (_, c) => {
    expect(c.name).toMatch(/^Claude Certified /);
    if (c.domains.length) expect(c.domains.reduce((a, d) => a + d.weight, 0), '配点の合計').toBe(100);
    expect(new Set(c.domains.map((d) => d.file)).size).toBe(c.domains.length);
    if (c.status === 'ready') expect(c.domains.length).toBeGreaterThan(0);
  });
});

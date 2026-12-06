import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { QUESTIONS } from '../data';
import { QuestionCard } from './QuestionCard';

describe('QuestionCard', () => {
  it.each(QUESTIONS.map((q) => [q.id, q] as const))('%s の解答前と解説表示が描画できる', (_, q) => {
    const order = q.choices.map((_, i) => i);
    const props = { q, order, bookmarked: false, onPick: () => {}, onBookmark: () => {} };
    expect(renderToStaticMarkup(<QuestionCard {...props} picked={[]} shown={false} />)).not.toContain('<h2>解説</h2>');
    const html = renderToStaticMarkup(<QuestionCard {...props} picked={q.answer} shown />);
    expect(html).toContain('正解');
    if (q.diagram) expect(html).toContain('<svg');
  });
});

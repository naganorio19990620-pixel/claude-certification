import type { Question } from '../types';
import { domainOf } from '../data';
import { isCorrect } from '../logic';
import { Rich } from './Rich';

const LET = 'ABCDE';

type Props = {
  q: Question;
  order: number[];
  picked: number[];
  shown: boolean;
  bookmarked: boolean;
  onPick: (ci: number) => void;
  onBookmark: () => void;
};

export function QuestionCard({ q, order, picked, shown, bookmarked, onPick, onBookmark }: Props) {
  const multi = q.type === 'multi';
  return (
    <article>
      <div className="qmeta">
        <span className="tag">
          {q.domain} {domainOf(q)?.name ?? ''}
        </span>
        {multi && <span className="tag m">{q.answer.length}つ選択</span>}
        <button className={`bm${bookmarked ? ' on' : ''}`} aria-pressed={bookmarked} onClick={onBookmark}>
          {bookmarked ? 'あとで見る済み' : 'あとで見る'}
        </button>
      </div>
      {q.scenario && (
        <p className="scen">
          <Rich text={q.scenario} />
        </p>
      )}
      {q.code && (
        <pre>
          <code>{q.code}</code>
        </pre>
      )}
      <p className="qtext">
        <Rich text={q.question} />
      </p>
      <div className="chs" role={multi ? 'group' : 'radiogroup'}>
        {order.map((ci, pos) => {
          const sel = picked.includes(ci);
          const right = q.answer.includes(ci);
          const cls = shown ? (right ? 'right' : sel ? 'wrong' : '') : sel ? 'sel' : '';
          return (
            <button
              key={ci}
              className={`ch${multi ? ' multi' : ''} ${cls}`}
              disabled={shown}
              aria-pressed={sel}
              onClick={() => onPick(ci)}
            >
              <span className="k">{LET[pos]}</span>
              <span>
                <Rich text={q.choices[ci]} />
              </span>
              {shown && (
                <span className="why">
                  {right && <b>正解：</b>}
                  <Rich text={q.why[ci].replace(/^正解。/, '')} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      {shown && <Explanation q={q} order={order} picked={picked} />}
    </article>
  );
}

function Explanation({ q, order, picked }: { q: Question; order: number[]; picked: number[] }) {
  const ok = isCorrect(picked, q.answer);
  const ans = order
    .map((ci, pos) => (q.answer.includes(ci) ? LET[pos] : null))
    .filter(Boolean)
    .join('・');
  return (
    <section className="ex" aria-live="polite">
      <div className={`res ${ok ? 'ok' : 'ng'}`}>
        {ok ? '正解' : '不正解'}
        <span className="res-a">正解は {ans}</span>
      </div>
      <h2>解説</h2>
      {q.explanation.split(/\n+/).map((t, i) => (
        <p key={i}>
          <Rich text={t} />
        </p>
      ))}
      {q.diagram && (
        <figure>
          {/* 図はリポジトリ内で自作した静的 SVG なので、そのまま埋め込む */}
          <div className="scroll" dangerouslySetInnerHTML={{ __html: q.diagram.svg }} />
          <figcaption>
            <Rich text={q.diagram.caption} />
          </figcaption>
        </figure>
      )}
      <div className="take">
        <b>ここを覚える</b>
        <Rich text={q.takeaway} />
      </div>
      <div className="refs-h">公式ドキュメント</div>
      <ul className="refs">
        {q.refs.map((r) => (
          <li key={r.u}>
            <a href={r.u} target="_blank" rel="noopener noreferrer">
              {r.t}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

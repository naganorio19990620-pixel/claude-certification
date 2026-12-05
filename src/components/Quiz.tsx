import { useEffect, useMemo, useRef, useState } from 'react';
import type { Progress, Question, Source } from '../types';
import { META, QID, QUESTIONS } from '../data';
import { buildQueue, isCorrect, record, shuffle, toggleBookmark, togglePick } from '../logic';
import { QuestionCard } from './QuestionCard';

type Props = {
  source: Source;
  onSource: (s: Source) => void;
  p: Progress;
  setP: (f: (p: Progress) => Progress) => void;
};

function poolOf(s: Source): Question[] {
  if (s.kind === 'all') return QUESTIONS;
  if (s.kind === 'domain') return QUESTIONS.filter((q) => q.domain === s.id);
  return s.ids.map((id) => QID[id]).filter(Boolean);
}

export function Quiz({ source, onSource, p, setP }: Props) {
  const pool = useMemo(() => poolOf(source), [source]);
  const [queue, setQueue] = useState(() => buildQueue(pool, p));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const [score, setScore] = useState({ done: 0, ok: 0 });
  const [finished, setFinished] = useState(false);
  const orders = useRef<Record<string, number[]>>({});

  const q = queue[i] ? QID[queue[i]] : undefined;
  const order = q ? (orders.current[q.id] ??= shuffle(q.choices.map((_, k) => k))) : [];
  const need = q?.type === 'multi' ? q.answer.length : 1;

  const check = () => {
    if (!q || picked.length !== need) return;
    const ok = isCorrect(picked, q.answer);
    setP((prev) => record(prev, q.id, ok));
    setScore((s) => ({ done: s.done + 1, ok: s.ok + (ok ? 1 : 0) }));
    setShown(true);
  };

  const next = () => {
    setPicked([]);
    setShown(false);
    if (i + 1 < queue.length) setI(i + 1);
    else if (source.kind === 'ids') setFinished(true);
    else {
      // 一巡したら、その時点の記録で並べ直して続ける
      orders.current = {};
      setQueue(buildQueue(pool, p));
      setI(0);
    }
    window.scrollTo(0, 0);
  };

  // PC 用のキー操作: 1〜5 で選択、Enter で回答/次へ
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e) => {
    if (!q || finished || e.metaKey || e.ctrlKey || e.altKey) return;
    const n = Number(e.key);
    if (!shown && n >= 1 && n <= order.length) setPicked(togglePick(q, picked, order[n - 1]));
    else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) shown ? next() : check();
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const chips = (
    <div className="chips" role="tablist" aria-label="出題範囲">
      {source.kind === 'ids' && (
        <button className="chip on" onClick={() => onSource({ kind: 'all' })} aria-label="復習をやめて全分野に戻る">
          {source.label} ×
        </button>
      )}
      <button className={`chip${source.kind === 'all' ? ' on' : ''}`} onClick={() => onSource({ kind: 'all' })}>
        全分野
      </button>
      {META.domains.map((d) => {
        const n = QUESTIONS.filter((x) => x.domain === d.id).length;
        const on = source.kind === 'domain' && source.id === d.id;
        return (
          <button
            key={d.id}
            className={`chip${on ? ' on' : ''}`}
            disabled={!n}
            title={d.name}
            onClick={() => onSource({ kind: 'domain', id: d.id })}
          >
            {d.id} {d.name}
          </button>
        );
      })}
    </div>
  );

  if (!q || finished) {
    return (
      <>
        {chips}
        <div className="card center">
          {finished ? (
            <>
              <div className="score">
                {score.ok}
                <small> / {score.done}</small>
              </div>
              <p className="lead">{source.kind === 'ids' ? source.label : ''}を解き終えました</p>
            </>
          ) : (
            <p className="lead">この範囲の問題は準備中です。</p>
          )}
          <button className="btn pri" onClick={() => onSource({ kind: 'all' })}>
            全分野から解く
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      {chips}
      <QuestionCard
        q={q}
        order={order}
        picked={picked}
        shown={shown}
        bookmarked={p.bm.includes(q.id)}
        onPick={(ci) => setPicked(togglePick(q, picked, ci))}
        onBookmark={() => setP((prev) => toggleBookmark(prev, q.id))}
      />
      <div className="bar">
        <div>
          <span className="grow sub">
            {score.done ? `この回 ${score.done}問 ・ 正解 ${score.ok}` : `${pool.length}問から出題`}
            {!shown && q.type === 'multi' && ` ・ ${picked.length}/${need} 選択`}
          </span>
          {shown ? (
            <button className="btn pri" onClick={next}>
              次の問題
            </button>
          ) : (
            <button className="btn pri" onClick={check} disabled={picked.length !== need}>
              回答する
            </button>
          )}
        </div>
      </div>
    </>
  );
}

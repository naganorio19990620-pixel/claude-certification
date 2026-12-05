import { useEffect, useMemo, useRef, useState } from 'react';
import type { Cert, Progress, Question, Source } from '../types';
import { QBYKEY, qkey, questionsOf } from '../data';
import { buildQueue, dailyPlan, isCorrect, record, shuffle, toggleBookmark, togglePick } from '../logic';
import { QuestionCard } from './QuestionCard';

type Props = {
  cert: Cert;
  source: Source;
  onSource: (s: Source) => void;
  p: Progress;
  setP: (f: (p: Progress) => Progress) => void;
  examDate?: string;
};

function poolOf(cert: Cert, s: Source): Question[] {
  const all = questionsOf(cert.id);
  if (s.kind === 'all') return all;
  if (s.kind === 'domain') return all.filter((q) => q.domain === s.id);
  return s.ids.map((k) => QBYKEY[k]).filter(Boolean);
}

export function Quiz({ cert, source, onSource, p, setP, examDate }: Props) {
  const pool = useMemo(() => poolOf(cert, source), [cert, source]);
  const [queue, setQueue] = useState(() => buildQueue(pool, p));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const [score, setScore] = useState({ done: 0, ok: 0 });
  const [finished, setFinished] = useState(false);
  const orders = useRef<Record<string, number[]>>({});

  const q = queue[i] ? QBYKEY[queue[i]] : undefined;
  const k = q ? qkey(q) : '';
  const order = q ? (orders.current[k] ??= shuffle(q.choices.map((_, n) => n))) : [];
  const need = q?.type === 'multi' ? q.answer.length : 1;

  const check = () => {
    if (!q || picked.length !== need) return;
    const ok = isCorrect(picked, q.answer);
    setP((prev) => record(prev, k, ok));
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

  const all = questionsOf(cert.id);
  const plan = examDate ? dailyPlan(all, p, examDate) : null;
  const quota = plan && plan.daysLeft > 0 && plan.target > 0 ? (plan.doneToday >= plan.target ? `今日のノルマ達成（${plan.doneToday}問）` : `今日 ${plan.doneToday}/${plan.target}問`) : null;
  const chips = (
    <div className="chips" aria-label="出題範囲">
      {source.kind === 'ids' && (
        <button className="chip on" onClick={() => onSource({ kind: 'all' })} aria-label="復習をやめて全分野に戻る">
          {source.label} ×
        </button>
      )}
      <button className={`chip${source.kind === 'all' ? ' on' : ''}`} onClick={() => onSource({ kind: 'all' })}>
        全分野
      </button>
      {cert.domains.map((d) => {
        const n = all.filter((x) => x.domain === d.id).length;
        const on = source.kind === 'domain' && source.id === d.id;
        return (
          <button
            key={d.id}
            className={`chip${on ? ' on' : ''}`}
            disabled={!n}
            title={d.nameEn ?? d.name}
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
          {all.length > 0 && (
            <button className="btn pri" onClick={() => onSource({ kind: 'all' })}>
              全分野から解く
            </button>
          )}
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
        bookmarked={p.bm.includes(k)}
        onPick={(ci) => setPicked(togglePick(q, picked, ci))}
        onBookmark={() => setP((prev) => toggleBookmark(prev, k))}
      />
      <div className="bar">
        <div>
          <span className="grow sub">
            {quota ? `${quota} ・ ` : ''}
            {score.done ? `この回 正解 ${score.ok}/${score.done}` : `${pool.length}問から出題`}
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

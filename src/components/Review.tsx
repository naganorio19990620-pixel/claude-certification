import type { Cert, Progress, Question, Source } from '../types';
import { QBYKEY, qkey, questionsOf } from '../data';
import { stat } from '../logic';
import { Rich } from './Rich';

type Props = { cert: Cert; p: Progress; onStart: (s: Source) => void };

export function Review({ cert, p, onStart }: Props) {
  const qs = questionsOf(cert.id);
  const wrong = qs.filter((q) => stat(p, qkey(q)).last === false);
  const bms = p.bm.map((k) => QBYKEY[k]).filter((q) => q && q.cert === cert.id);

  const item = (q: Question) => {
    const s = stat(p, qkey(q));
    return (
      <div className="li" key={q.id}>
        <span>
          <Rich text={q.question} />
          <small>
            {q.domain} ・ {q.topic} ・ 正解 {s.ok}/{s.n}
          </small>
        </span>
        <button className="btn sm" onClick={() => onStart({ kind: 'ids', label: '1問だけ', ids: [qkey(q)] })}>
          解く
        </button>
      </div>
    );
  };

  return (
    <>
      <h1>復習</h1>
      <h2>間違えた問題（{wrong.length}）</h2>
      {wrong.length ? (
        <>
          <div className="row">
            <button className="btn pri" onClick={() => onStart({ kind: 'ids', label: '間違えた問題', ids: wrong.map(qkey) })}>
              まとめて解き直す
            </button>
          </div>
          <div className="list">{wrong.map(item)}</div>
        </>
      ) : (
        <p className="empty">直近で間違えた問題はありません。</p>
      )}
      <h2>あとで見る（{bms.length}）</h2>
      {bms.length ? (
        <>
          <div className="row">
            <button className="btn" onClick={() => onStart({ kind: 'ids', label: 'あとで見る', ids: bms.map(qkey) })}>
              まとめて解く
            </button>
          </div>
          <div className="list">{bms.map(item)}</div>
        </>
      ) : (
        <p className="empty">問題画面の「あとで見る」で追加できます。</p>
      )}
    </>
  );
}

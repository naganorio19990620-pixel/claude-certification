import { useState } from 'react';
import type { Progress, Question, Source } from '../types';
import { META, QID, QUESTIONS } from '../data';
import { stat } from '../logic';
import { Rich } from './Rich';

type Props = { p: Progress; onStart: (s: Source) => void; onReset: () => void };

export function Review({ p, onStart, onReset }: Props) {
  const [sure, setSure] = useState(false);
  const wrong = QUESTIONS.filter((q) => stat(p, q.id).last === false);
  const bms = p.bm.map((id) => QID[id]).filter(Boolean);
  const seen = QUESTIONS.filter((q) => stat(p, q.id).n).length;

  const item = (q: Question) => {
    const s = stat(p, q.id);
    return (
      <div className="li" key={q.id}>
        <span>
          <Rich text={q.question} />
          <small>
            {q.domain} ・ {q.topic} ・ 正解 {s.ok}/{s.n}
          </small>
        </span>
        <button className="btn sm" onClick={() => onStart({ kind: 'ids', label: '1問だけ', ids: [q.id] })}>
          解く
        </button>
      </div>
    );
  };

  return (
    <>
      <h1>復習と記録</h1>
      <p className="lead">
        全{QUESTIONS.length}問 ・ 解いた問題 {seen}問 ・ 直近の結果で色分け
      </p>
      <div className="card">
        {META.domains.map((d) => {
          const qs = QUESTIONS.filter((q) => q.domain === d.id);
          const n = qs.length || 1;
          const c = qs.filter((q) => stat(p, q.id).last === true).length;
          const x = qs.filter((q) => stat(p, q.id).last === false).length;
          return (
            <div className="dom" key={d.id}>
              <b>
                {d.id} {d.name}
              </b>
              <span className="w">
                {qs.length ? `${c}/${qs.length}問 正解` : '準備中'} ・ 配点 {d.weight}%
              </span>
              <div className="meter" aria-hidden="true">
                <i className="c" style={{ width: `${(c / n) * 100}%` }} />
                <i className="x" style={{ width: `${(x / n) * 100}%` }} />
              </div>
            </div>
          );
        })}
        <div className="legend">
          <span><i className="lg-ok" />直近で正解</span>
          <span><i className="lg-ng" />直近で不正解</span>
          <span><i className="lg-no" />未回答</span>
        </div>
      </div>

      <h2>間違えた問題（{wrong.length}）</h2>
      {wrong.length ? (
        <>
          <div className="row">
            <button className="btn pri" onClick={() => onStart({ kind: 'ids', label: '間違えた問題', ids: wrong.map((q) => q.id) })}>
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
            <button className="btn" onClick={() => onStart({ kind: 'ids', label: 'あとで見る', ids: bms.map((q) => q.id) })}>
              まとめて解く
            </button>
          </div>
          <div className="list">{bms.map(item)}</div>
        </>
      ) : (
        <p className="empty">問題画面の「あとで見る」で追加できます。</p>
      )}

      <p className="note">
        公式の試験ガイドは公開されていないため、出題分野と配点は公開ドキュメント（{META.verifiedAt} 時点）からの推定です。学習記録はこの端末のブラウザにだけ保存されます。
      </p>
      <div className="row">
        <button
          className="btn"
          onClick={() => {
            if (!sure) return setSure(true);
            onReset();
            setSure(false);
          }}
        >
          {sure ? '本当に消す場合はもう一度押す' : '学習記録を消す'}
        </button>
      </div>
    </>
  );
}

import { useEffect, useRef, useState } from 'react';
import type { Cert, Question } from '../types';
import type { Day, DomainStat } from '../logic';
import { Rich } from './Rich';

/** 分野ごとの横棒: 緑=直近で正解、赤=直近で不正解、残り=未回答 */
export function DomainBars({ cert, stats }: { cert: Cert; stats: DomainStat[] }) {
  return (
    <div className="dbars">
      {stats.map((s) => {
        const d = cert.domains.find((x) => x.id === s.id)!;
        const n = s.total || 1;
        const acc = s.right + s.wrong ? Math.round((s.right / (s.right + s.wrong)) * 100) : null;
        return (
          <div className="dbar" key={s.id}>
            <div className="dbar-h">
              <span className="dbar-n">
                <b>{d.id}</b> {d.name}
                <small>配点 {d.weight}%</small>
              </span>
              <span className="dbar-v">{s.total ? (acc === null ? '未回答' : `${acc}%`) : '準備中'}</span>
            </div>
            <div className="meter" role="img" aria-label={`${d.name}: 正解 ${s.right}・不正解 ${s.wrong}・全 ${s.total}問`}>
              <i className="c" style={{ width: `${(s.right / n) * 100}%` }} />
              <i className="x" style={{ width: `${(s.wrong / n) * 100}%` }} />
            </div>
            <div className="dbar-s">
              {s.total ? `${s.seen}/${s.total}問 解答済み ・ 正解 ${s.right} ・ 不正解 ${s.wrong}` : '問題を準備中'}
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
  );
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** 直近の日別: 棒=回答数、折れ線=正答率 */
export function Trend({ days }: { days: Day[] }) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const H = 220;
  const m = { l: 34, r: 40, t: 16, b: 28 };
  const iw = Math.max(0, W - m.l - m.r);
  const ih = H - m.t - m.b;
  const maxN = Math.max(5, ...days.map((d) => d.n));
  const top = Math.ceil(maxN / 5) * 5;
  const bw = iw / days.length;
  const x = (i: number) => m.l + i * bw + bw / 2;
  const yN = (n: number) => m.t + ih - (n / top) * ih;
  const yP = (pct: number) => m.t + ih - (pct / 100) * ih;
  const pts = days.map((d, i) => (d.n ? [x(i), yP((d.ok / d.n) * 100)] : null)).filter(Boolean) as number[][];
  const step = W < 520 ? 7 : 5;
  const label = (s: string) => `${Number(s.slice(5, 7))}/${Number(s.slice(8))}`;
  return (
    <div className="trend" ref={ref}>
      {W > 0 && (
        <svg width={W} height={H} role="img" aria-label="直近の日別の回答数と正答率">
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={m.l} x2={W - m.r} y1={m.t + ih * (1 - f)} y2={m.t + ih * (1 - f)} className="grid" />
              <text x={m.l - 6} y={m.t + ih * (1 - f) + 4} textAnchor="end" className="ax">
                {Math.round(top * f)}
              </text>
              <text x={W - m.r + 6} y={m.t + ih * (1 - f) + 4} className="ax">
                {Math.round(100 * f)}%
              </text>
            </g>
          ))}
          {days.map((d, i) => (
            <g key={d.date}>
              {d.n > 0 && (
                <rect x={x(i) - Math.max(1, bw * 0.32)} width={Math.max(2, bw * 0.64)} y={yN(d.n)} height={m.t + ih - yN(d.n)} rx={2} className="col">
                  <title>{`${label(d.date)}: ${d.n}問 ・ 正答率 ${Math.round((d.ok / d.n) * 100)}%`}</title>
                </rect>
              )}
              {(days.length - 1 - i) % step === 0 && (
                <text x={x(i)} y={H - 8} textAnchor="middle" className="ax">
                  {label(d.date)}
                </text>
              )}
            </g>
          ))}
          {pts.length > 1 && <polyline points={pts.map((p) => p.join(',')).join(' ')} className="pl" />}
          {pts.map((p, i) => (
            <circle key={i} cx={p[0]} cy={p[1]} r={3.5} className="pd" />
          ))}
        </svg>
      )}
      <div className="legend">
        <span><i className="lg-col" />回答数（左）</span>
        <span><i className="lg-line" />正答率（右）</span>
      </div>
    </div>
  );
}

export function WeakList({ qs, onSolve }: { qs: Question[]; onSolve: (q: Question) => void }) {
  if (!qs.length) return <p className="empty">間違えた問題はまだありません。</p>;
  return (
    <ol className="weak">
      {qs.map((q) => (
        <li key={q.id}>
          <button onClick={() => onSolve(q)}>
            <span className="wk-t">{q.topic}</span>
            <span className="wk-q">
              <Rich text={q.question} />
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}

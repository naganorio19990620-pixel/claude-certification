import { useRef, useState } from 'react';
import type { Cert, Progress, Source } from '../types';
import { CERTS, qkey, questionsOf } from '../data';
import { daily, dailyPlan, domainStats, mergeProgress, migrate, stat, streak, weakest, EMPTY } from '../logic';
import { ExamPlan } from './ExamPlan';
import { DomainBars, Trend, WeakList } from './Charts';

type Props = {
  p: Progress;
  setP: (f: (p: Progress) => Progress) => void;
  chartCert: string;
  onChartCert: (id: string) => void;
  onOpen: (cert: Cert, s?: Source) => void;
  examDates: Record<string, string>;
  onExamDate: (cert: string, date: string | null) => void;
};

export const certLabel = (c: Cert) => `${c.track} ${c.level}`;

function summary(c: Cert, p: Progress) {
  const qs = questionsOf(c.id);
  const st = qs.map((q) => stat(p, qkey(q)));
  const right = st.filter((s) => s.last === true).length;
  const wrong = st.filter((s) => s.last === false).length;
  return { total: qs.length, seen: st.filter((s) => s.n).length, right, wrong, acc: right + wrong ? Math.round((right / (right + wrong)) * 100) : null };
}

export function Top({ p, setP, chartCert, onChartCert, onOpen, examDates, onExamDate }: Props) {
  const cert = CERTS.find((c) => c.id === chartCert) ?? CERTS[0];
  const qs = questionsOf(cert.id);
  const sum = summary(cert, p);
  const days = daily(p.log, `${cert.id}:`);
  const recent = days.reduce((a, d) => ({ n: a.n + d.n, ok: a.ok + d.ok }), { n: 0, ok: 0 });
  const today = days[days.length - 1];
  const weak = weakest(qs, p);

  return (
    <>
      <h1>Claude 認定資格 問題集</h1>
      <p className="lead">一問一答で解いて、すぐに解説を読む。記録はこの端末に保存されます。</p>

      <div className="certs">
        {CERTS.map((c) => {
          const s = summary(c, p);
          return (
            <div className={`cc${c.id === cert.id ? ' sel' : ''}`} key={c.id}>
              <button className="cc-body" onClick={() => onChartCert(c.id)} aria-pressed={c.id === cert.id}>
                <span className="cc-k">
                  {c.track} <b>{c.level}</b>
                </span>
                <span className="cc-code">{c.code ?? ' '}</span>
                <span className="cc-ring" aria-hidden="true" style={{ ['--v' as string]: s.total ? s.seen / s.total : 0 }} />
                <span className="cc-s">{s.total ? `${s.seen}/${s.total}問 ・ 正答率 ${s.acc ?? '—'}${s.acc === null ? '' : '%'}` : '問題を準備中'}</span>
              </button>
              <button className="btn pri sm cc-go" disabled={!s.total} onClick={() => onOpen(c)}>
                {s.total ? '解く' : '準備中'}
              </button>
            </div>
          );
        })}
      </div>

      <section className="dash">
        <h2>
          {cert.name}
          {cert.code && <small> {cert.code}</small>}
        </h2>
        {qs.length > 0 && (
          <ExamPlan
            key={cert.id}
            date={examDates[cert.id]}
            plan={examDates[cert.id] ? dailyPlan(qs, p, examDates[cert.id]) : null}
            onDate={(d) => onExamDate(cert.id, d)}
            onStart={() => onOpen(cert)}
          />
        )}
        <div className="tiles">
          <div className="tile"><span>解いた問題</span><b>{sum.seen}<small> / {sum.total}</small></b></div>
          <div className="tile"><span>正答率（直近）</span><b>{sum.acc ?? '—'}{sum.acc !== null && <small>%</small>}</b></div>
          <div className="tile"><span>今日の回答</span><b>{today.n}<small>問</small></b></div>
          <div className="tile"><span>連続学習</span><b>{streak(p.log, `${cert.id}:`)}<small>日</small></b></div>
        </div>
        {cert.exam && (
          <p className="sub exam">
            本番：{cert.exam.items}問{cert.exam.scored ? `（採点 ${cert.exam.scored}問）` : ''}・{cert.exam.minutes}分・合格 {cert.exam.passing}・{cert.price}・{cert.exam.languages}
            {cert.guide && ` ・ ${cert.guide}に準拠`}
          </p>
        )}
        {cert.estimated && <p className="note">この資格の出題分野は推定です。</p>}

        <div className="panels">
          <div className="panel">
            <h3>分野別の正答率</h3>
            {cert.domains.length ? <DomainBars cert={cert} stats={domainStats(qs, cert.domains.map((d) => d.id), p)} /> : <p className="empty">分野は準備中です。</p>}
          </div>
          <div className="panel">
            <h3>直近30日の学習</h3>
            <p className="sub">{recent.n ? `${recent.n}問に回答 ・ 正答率 ${Math.round((recent.ok / recent.n) * 100)}%` : 'まだ回答がありません'}</p>
            <Trend days={days} />
            <h3>苦手な問題</h3>
            <WeakList qs={weak} onSolve={(q) => onOpen(cert, { kind: 'ids', label: '苦手な問題', ids: [qkey(q)] })} />
            {weak.length > 1 && (
              <button className="btn sm" onClick={() => onOpen(cert, { kind: 'ids', label: '苦手な問題', ids: weak.map(qkey) })}>
                この{weak.length}問をまとめて復習
              </button>
            )}
          </div>
        </div>
      </section>

      <Backup p={p} setP={setP} />
    </>
  );
}

function Backup({ p, setP }: { p: Progress; setP: Props['setP'] }) {
  const [msg, setMsg] = useState('');
  const [sure, setSure] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ app: 'claude-certification', v: 1, progress: p })], { type: 'application/json' });
    const a = document.createElement('a');
    const d = new Date();
    a.href = URL.createObjectURL(blob);
    a.download = `claude-cert-record-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg('記録を書き出しました。別の端末で「読み込む」から取り込めます。');
  };

  const importJson = async (f: File) => {
    try {
      const raw = JSON.parse(await f.text());
      const incoming = migrate(raw?.progress ?? raw);
      setP((cur) => mergeProgress(cur, incoming));
      setMsg(`${Object.keys(incoming.q).length}問分の記録を取り込み、この端末の記録と合わせました。`);
    } catch {
      setMsg('読み込めませんでした。このアプリで書き出した JSON ファイルを選んでください。');
    }
  };

  return (
    <section>
      <h2>記録の引き継ぎ</h2>
      <p className="sub">スマホと PC で記録を合わせるときは、片方で書き出したファイルをもう片方で読み込みます。両方の記録は合算されます。</p>
      <div className="row">
        <button className="btn" onClick={exportJson}>書き出す</button>
        <button className="btn" onClick={() => file.current?.click()}>読み込む</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importJson(f); e.target.value = ''; }} />
        <button className="btn" onClick={() => { if (!sure) return setSure(true); setP(() => EMPTY); setSure(false); setMsg('学習記録を消しました。'); }}>
          {sure ? '本当に消す場合はもう一度押す' : '記録を消す'}
        </button>
      </div>
      {msg && <p className="sub" role="status">{msg}</p>}
    </section>
  );
}

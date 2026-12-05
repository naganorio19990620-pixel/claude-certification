import { useState } from 'react';
import type { Plan } from '../logic';

type Props = {
  date: string | undefined;
  plan: Plan | null;
  onDate: (d: string | null) => void;
  onStart: () => void;
};

const fmt = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  const w = '日月火水木金土'[new Date(y, m - 1, d).getDay()];
  return `${m}月${d}日（${w}）`;
};

/** 試験日の登録と、今日のノルマ */
export function ExamPlan({ date, plan, onDate, onStart }: Props) {
  const [editing, setEditing] = useState(!date);
  const [value, setValue] = useState(date ?? '');

  if (editing || !date || !plan) {
    return (
      <div className="plan">
        <form
          className="plan-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (value) {
              onDate(value);
              setEditing(false);
            }
          }}
        >
          <label htmlFor="exam-date">試験日</label>
          <input id="exam-date" type="date" value={value} onChange={(e) => setValue(e.target.value)} />
          <button className="btn pri sm" disabled={!value}>
            登録
          </button>
          {date && (
            <button type="button" className="btn sm" onClick={() => setEditing(false)}>
              やめる
            </button>
          )}
        </form>
        <p className="sub">試験日を登録すると、試験前日までに全問を正解できるよう、1日に解く問題数を逆算します。</p>
      </div>
    );
  }

  const left = Math.max(0, plan.target - plan.doneToday);
  const pct = plan.target ? Math.min(100, (plan.doneToday / plan.target) * 100) : 100;
  const done = plan.target > 0 && left === 0;
  return (
    <div className="plan">
      <div className="plan-top">
        <div className="plan-count">
          {plan.daysLeft > 0 ? (
            <>
              試験まで<b>{plan.daysLeft}</b>日
            </>
          ) : plan.daysLeft === 0 ? (
            <b>今日が試験日</b>
          ) : (
            <span>試験日を過ぎました</span>
          )}
          <small>{fmt(date)}</small>
        </div>
        <span className="plan-links">
          <button className="linkbtn" onClick={() => setEditing(true)}>
            変更
          </button>
          <button className="linkbtn" onClick={() => onDate(null)}>
            削除
          </button>
        </span>
      </div>
      {plan.daysLeft > 0 && (
        <>
          <div className="plan-goal">
            <span>
              今日のノルマ <b>{plan.target}</b>問
              {plan.reviewMode && <small>（全問正解済み・総復習）</small>}
            </span>
            <span className={done ? 'ok' : ''}>{done ? '達成' : `あと ${left}問`}</span>
          </div>
          <div className="meter big" role="img" aria-label={`今日 ${plan.doneToday} / ${plan.target}問`}>
            <i className="c" style={{ width: `${pct}%` }} />
          </div>
          <p className="sub">
            今日 {plan.doneToday}問に回答 ・ 未正解の問題 残り {plan.remainingNow}/{plan.total}問
            {!plan.reviewMode && ` ・ ${plan.remainingStart}問 ÷ ${plan.daysLeft}日`}
          </p>
          {!done && (
            <button className="btn pri" onClick={onStart}>
              今日の問題を解く
            </button>
          )}
        </>
      )}
    </div>
  );
}

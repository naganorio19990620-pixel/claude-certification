import type { LogEntry, Progress, QStat, Question } from './types';

export type Rng = () => number;
const key = (q: Pick<Question, 'cert' | 'id'>) => `${q.cert}:${q.id}`;

export function shuffle<T>(arr: readonly T[], rng: Rng = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const EMPTY: Progress = { q: {}, bm: [], log: [] };

export const stat = (p: Progress, k: string): QStat => p.q[k] ?? { n: 0, ok: 0, last: null };

/** 未回答 → 直近で不正解 → それ以外 の順に並べ、各グループ内はシャッフルする */
export function buildQueue(qs: readonly Question[], p: Progress, rng: Rng = Math.random): string[] {
  const groups: string[][] = [[], [], []];
  for (const q of qs) {
    const s = stat(p, key(q));
    groups[s.n === 0 ? 0 : s.last === false ? 1 : 2].push(key(q));
  }
  return groups.flatMap((g) => shuffle(g, rng));
}

export const isCorrect = (picked: readonly number[], answer: readonly number[]) =>
  picked.length === answer.length && picked.every((x) => answer.includes(x));

const LOG_MAX = 20000;

export function record(p: Progress, k: string, ok: boolean, t = Date.now()): Progress {
  const s = stat(p, k);
  return {
    q: { ...p.q, [k]: { n: s.n + 1, ok: s.ok + (ok ? 1 : 0), last: ok } },
    bm: p.bm,
    log: [...p.log, { t, k, ok }].slice(-LOG_MAX),
  };
}

export function toggleBookmark(p: Progress, k: string): Progress {
  return { ...p, bm: p.bm.includes(k) ? p.bm.filter((x) => x !== k) : [...p.bm, k] };
}

/** 選択の切り替え。multi は正解数まで選べる */
export function togglePick(q: Question, picked: readonly number[], ci: number): number[] {
  if (q.type !== 'multi') return [ci];
  if (picked.includes(ci)) return picked.filter((x) => x !== ci);
  return picked.length < q.answer.length ? [...picked, ci] : [...picked];
}

/** 旧形式(資格IDなしのキー、log なし)を現在の形式に直す */
export function migrate(raw: unknown): Progress {
  if (!raw || typeof raw !== 'object') return EMPTY;
  const r = raw as Partial<Progress>;
  const fix = (k: string) => (k.includes(':') ? k : `developer-f:${k}`);
  const q: Record<string, QStat> = {};
  for (const [k, v] of Object.entries(r.q ?? {})) if (v && typeof v.n === 'number') q[fix(k)] = v;
  const bm = Array.isArray(r.bm) ? r.bm.filter((x) => typeof x === 'string').map(fix) : [];
  const log = Array.isArray(r.log)
    ? r.log.filter((e): e is LogEntry => !!e && typeof e.t === 'number' && typeof e.k === 'string').map((e) => ({ ...e, k: fix(e.k) }))
    : [];
  return { q, bm, log };
}

/** 別の端末の記録と合わせる。回答ログは重複を除いて合算し、問題ごとの集計はログから作り直す */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const seen = new Set<string>();
  const log = [...a.log, ...b.log]
    .filter((e) => {
      const id = `${e.t}|${e.k}`;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .sort((x, y) => x.t - y.t)
    .slice(-LOG_MAX);
  const q: Record<string, QStat> = {};
  // ログが無い古い記録は、回数の多い方を採用する
  for (const src of [a, b])
    for (const [k, v] of Object.entries(src.q)) if (!q[k] || v.n > q[k].n) q[k] = { ...v };
  const fromLog: Record<string, QStat> = {};
  for (const e of log) {
    const s = fromLog[e.k] ?? { n: 0, ok: 0, last: null };
    fromLog[e.k] = { n: s.n + 1, ok: s.ok + (e.ok ? 1 : 0), last: e.ok };
  }
  for (const [k, v] of Object.entries(fromLog)) if (!q[k] || v.n >= q[k].n) q[k] = v;
  return { q, bm: [...new Set([...a.bm, ...b.bm])], log };
}

// ---------- グラフ用の集計 ----------

export type DomainStat = { id: string; total: number; seen: number; right: number; wrong: number };

/** 分野ごとに、直近の結果で正解・不正解の問題数を数える */
export function domainStats(qs: readonly Question[], domainIds: readonly string[], p: Progress): DomainStat[] {
  return domainIds.map((id) => {
    const inD = qs.filter((q) => q.domain === id);
    const st = inD.map((q) => stat(p, key(q)));
    return {
      id,
      total: inD.length,
      seen: st.filter((s) => s.n > 0).length,
      right: st.filter((s) => s.last === true).length,
      wrong: st.filter((s) => s.last === false).length,
    };
  });
}

export type Day = { date: string; n: number; ok: number };

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** 直近 days 日の、1日ごとの回答数と正解数(端末のローカル日付) */
export function daily(log: readonly LogEntry[], prefix: string, days = 30, now = new Date()): Day[] {
  const out: Day[] = [];
  const idx: Record<string, Day> = {};
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const day = { date: ymd(d), n: 0, ok: 0 };
    out.push(day);
    idx[day.date] = day;
  }
  for (const e of log) {
    if (!e.k.startsWith(prefix)) continue;
    const day = idx[ymd(new Date(e.t))];
    if (day) {
      day.n++;
      if (e.ok) day.ok++;
    }
  }
  return out;
}

/** 今日を含めて何日続けて回答しているか(今日まだなら昨日から数える) */
export function streak(log: readonly LogEntry[], prefix: string, now = new Date()): number {
  const days = new Set(log.filter((e) => e.k.startsWith(prefix)).map((e) => ymd(new Date(e.t))));
  let n = 0;
  let d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(ymd(d))) d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
  while (days.has(ymd(d))) {
    n++;
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
  }
  return n;
}

/** 苦手な問題: 直近で不正解を優先し、正答率の低い順 */
export function weakest(qs: readonly Question[], p: Progress, limit = 5): Question[] {
  return qs
    .map((q) => ({ q, s: stat(p, key(q)) }))
    .filter(({ s }) => s.n > 0 && s.ok < s.n)
    .sort((a, b) => Number(b.s.last === false) - Number(a.s.last === false) || a.s.ok / a.s.n - b.s.ok / b.s.n || b.s.n - a.s.n)
    .slice(0, limit)
    .map(({ q }) => q);
}

// ---------- 試験日からの逆算 ----------

export type Plan = {
  /** 今日を含めた、試験前日までの日数(試験日当日は数えない) */
  daysLeft: number;
  total: number;
  /** 今日の始まり時点で「直近で正解」になっていない問題数 */
  remainingStart: number;
  /** いま「直近で正解」になっていない問題数 */
  remainingNow: number;
  /** 今日のノルマ(今日のうちは変わらない) */
  target: number;
  /** 今日の回答数 */
  doneToday: number;
  /** 全問正解済みで、総復習の段階 */
  reviewMode: boolean;
};

export const REVIEW_PER_DAY = 10;

/** 'YYYY-MM-DD' を端末のローカル日付として読む(new Date('YYYY-MM-DD') は UTC 扱いになるため使わない) */
export function parseDate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function dailyPlan(qs: readonly Question[], p: Progress, exam: string, now = new Date()): Plan | null {
  const examDay = parseDate(exam);
  if (!examDay) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysLeft = Math.round((examDay.getTime() - today.getTime()) / 86400000);
  const keys = new Set(qs.map(key));
  // 今日より前のログだけで、各問題の直近の結果を再現する
  const lastBefore: Record<string, boolean> = {};
  let doneToday = 0;
  for (const e of p.log) {
    if (!keys.has(e.k)) continue;
    if (e.t < today.getTime()) lastBefore[e.k] = e.ok;
    else doneToday++;
  }
  const hasLog = new Set(p.log.map((e) => e.k));
  let remainingStart = 0;
  let remainingNow = 0;
  for (const q of qs) {
    const k = key(q);
    const now_ = stat(p, k).last === true;
    // ログの無い古い記録は、今の状態をそのまま使う
    const start = hasLog.has(k) ? lastBefore[k] === true : now_;
    if (!start) remainingStart++;
    if (!now_) remainingNow++;
  }
  const reviewMode = remainingStart === 0;
  const target = daysLeft <= 0 ? 0 : reviewMode ? REVIEW_PER_DAY : Math.ceil(remainingStart / daysLeft);
  return { daysLeft, total: qs.length, remainingStart, remainingNow, target, doneToday, reviewMode };
}

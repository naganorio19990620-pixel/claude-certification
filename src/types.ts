export type Question = {
  id: string;
  /** 読み込み時に付与する資格 ID */
  cert: string;
  domain: string;
  topic: string;
  type: 'single' | 'multi';
  scenario?: string;
  question: string;
  code?: string;
  choices: string[];
  /** 正解の選択肢のインデックス(0始まり)。multi は複数 */
  answer: number[];
  /** 選択肢ごとの「なぜ正解/不正解か」。choices と同じ長さ */
  why: string[];
  explanation: string;
  takeaway: string;
  /** 自作のインライン SVG と説明 */
  diagram?: { svg: string; caption: string };
  refs: { t: string; u: string }[];
};

export type Domain = {
  id: string;
  name: string;
  nameEn?: string;
  weight: number;
  file: string;
  topics: string;
};

export type Cert = {
  id: string;
  name: string;
  code?: string;
  level: string;
  track: string;
  audience: string;
  price: string;
  /** ready: 問題あり / preparing: 準備中 */
  status: 'ready' | 'preparing';
  estimated: boolean;
  verifiedAt: string;
  guide?: string;
  exam?: { items: number; scored: number | null; minutes: number; passing: string; languages: string };
  domains: Domain[];
};

export type QStat = { n: number; ok: number; last: boolean | null };
/** 回答ログ: t=時刻(ms), k=問題キー, ok=正誤 */
export type LogEntry = { t: number; k: string; ok: boolean };
export type Progress = { q: Record<string, QStat>; bm: string[]; log: LogEntry[] };

/** 何を出題するか */
export type Source =
  | { kind: 'all' }
  | { kind: 'domain'; id: string }
  | { kind: 'ids'; label: string; ids: string[] };

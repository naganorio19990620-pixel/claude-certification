export type Question = {
  id: string;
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
  weight: number;
  file: string;
  topics: string;
};

export type Meta = {
  exam: string;
  short: string;
  estimated: boolean;
  verifiedAt: string;
  domains: Domain[];
};

export type QStat = { n: number; ok: number; last: boolean | null };
export type Progress = { q: Record<string, QStat>; bm: string[] };

/** 何を出題するか */
export type Source =
  | { kind: 'all' }
  | { kind: 'domain'; id: string }
  | { kind: 'ids'; label: string; ids: string[] };

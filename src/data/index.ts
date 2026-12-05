import type { Cert, Question } from '../types';

// certs/<資格ID>/cert.json と、その資格の分野ファイルをまとめて読み込む
const certFiles = import.meta.glob<Cert>('./certs/*/cert.json', { eager: true, import: 'default' });
const qFiles = import.meta.glob<Omit<Question, 'cert'>[]>('./certs/*/d*-*.json', { eager: true, import: 'default' });

const ORDER = ['associate-f', 'developer-f', 'developer-p', 'architect-f', 'architect-p'];

export const CERTS: Cert[] = Object.values(certFiles).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

export const CERT: Record<string, Cert> = Object.fromEntries(CERTS.map((c) => [c.id, c]));

export const QUESTIONS: Question[] = CERTS.flatMap((c) =>
  c.domains.flatMap((d) => (qFiles[`./certs/${c.id}/${d.file}`] ?? []).map((q) => ({ ...q, cert: c.id }))),
);

/** 問題のキーは資格をまたいで一意になるよう「資格ID:問題ID」 */
export const qkey = (q: Pick<Question, 'cert' | 'id'>) => `${q.cert}:${q.id}`;

export const QBYKEY: Record<string, Question> = Object.fromEntries(QUESTIONS.map((q) => [qkey(q), q]));

export const questionsOf = (certId: string) => QUESTIONS.filter((q) => q.cert === certId);

export const domainOf = (q: Question) => CERT[q.cert]?.domains.find((d) => d.id === q.domain);

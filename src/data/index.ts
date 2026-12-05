import type { Meta, Question } from '../types';
import meta from './domains.json';

// 分野ファイルはまとめて読み込む。domains.json の file 名と対応させる
const files = import.meta.glob<Question[]>('./d*-*.json', { eager: true, import: 'default' });

export const META = meta as Meta;

export const QUESTIONS: Question[] = META.domains.flatMap((d) => files[`./${d.file}`] ?? []);

export const QID: Record<string, Question> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));

export const domainName = (id: string) => META.domains.find((d) => d.id === id)?.name ?? id;

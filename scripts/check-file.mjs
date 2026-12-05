// 1つの問題ファイルを検査する: node scripts/check-file.mjs <path> [期待する問題数]
// 問題を作るエージェントが、自分の担当ファイルだけを確認するために使う。
import { readFileSync } from 'node:fs';

const [path, want] = process.argv.slice(2);
const errs = [], warns = [];
let qs;
try { qs = JSON.parse(readFileSync(path, 'utf8')); } catch (e) { console.log('ERROR JSON を読めない: ' + e.message); process.exit(1); }
const len = (s) => [...String(s)].length;
const ids = new Set(), pos = [0, 0, 0, 0];
let multi = 0, diag = 0, longest = 0, sc = 0, nc = 0, sw = 0, nw = 0;
for (const q of qs) {
  const at = q.id ?? '(no id)';
  for (const k of ['id', 'domain', 'topic', 'type', 'question', 'choices', 'answer', 'why', 'explanation', 'takeaway', 'refs'])
    if (q[k] == null || q[k] === '' || (Array.isArray(q[k]) && !q[k].length)) errs.push(`${at}: ${k} が空`);
  if (ids.has(q.id)) errs.push(`${at}: ID 重複`); ids.add(q.id);
  const c = q.choices ?? [], a = q.answer ?? [];
  if (q.type === 'single' && (c.length !== 4 || a.length !== 1)) errs.push(`${at}: single は選択肢4つ・正解1つ`);
  if (q.type === 'multi') { multi++; if (c.length !== 5 || a.length !== 2) errs.push(`${at}: multi は選択肢5つ・正解2つ`); if (!q.question?.includes('2つ選べ')) errs.push(`${at}: multi の問題文に「2つ選べ」が無い`); }
  if (new Set(c).size !== c.length) errs.push(`${at}: 選択肢が重複`);
  if (q.why?.length !== c.length) errs.push(`${at}: why の数が選択肢と違う`);
  a.forEach((i) => { if (!(i >= 0 && i < c.length)) errs.push(`${at}: answer が範囲外`); else if (!String(q.why?.[i]).startsWith('正解。')) errs.push(`${at}: 正解の why は「正解。」で始める`); });
  q.why?.forEach((w, i) => { if (!a.includes(i) && String(w).startsWith('正解')) errs.push(`${at}: 不正解の why が「正解」で始まっている`); });
  if (q.diagram) {
    diag++;
    const s = q.diagram.svg ?? '';
    if (!/^<svg[\s>]/.test(s)) errs.push(`${at}: diagram.svg は <svg で始める`);
    if (/<script|<style|<foreignObject|\son\w+=/i.test(s)) errs.push(`${at}: diagram に禁止要素`);
    if (!s.includes('aria-label=')) errs.push(`${at}: svg に aria-label が無い`);
    if (!s.includes('viewBox=')) errs.push(`${at}: svg に viewBox が無い`);
    const opens = (s.match(/<(svg|g|defs|marker|text)\b/g) || []).length, closes = (s.match(/<\/(svg|g|defs|marker|text)>/g) || []).length;
    if (opens !== closes) errs.push(`${at}: svg のタグの開閉が合わない (${opens}/${closes})`);
    if (!q.diagram.caption) errs.push(`${at}: diagram.caption が空`);
  }
  for (const r of q.refs ?? []) if (!/^https:\/\//.test(r.u ?? '')) errs.push(`${at}: refs の URL が不正`);
  const L = c.map(len), R = a.map((i) => L[i]), W = L.filter((_, i) => !a.includes(i));
  R.forEach((v) => { sc += v; nc++; }); W.forEach((v) => { sw += v; nw++; });
  if (Math.max(...R) > Math.max(...W)) longest++;
  if (Math.max(...R) >= Math.max(...W) * 1.3) errs.push(`${at}: 正解(${Math.max(...R)}字)が誤答の最長(${Math.max(...W)}字)の1.3倍以上`);
  if (Math.max(...L) > Math.min(...L) * 1.6) warns.push(`${at}: 選択肢の長さの差が大きい (${Math.min(...L)}〜${Math.max(...L)}字)`);
  if (q.type === 'single' && a.length === 1) pos[a[0]]++;
}
const ratio = nc ? sc / nc / (sw / nw) : 0;
if (ratio >= 1.2) errs.push(`正解/誤答の平均文字数比 ${ratio.toFixed(2)} (1.2 未満にする)`);
if (qs.length >= 8 && longest > qs.length * 0.35) errs.push(`正解が最長の問題が多すぎる: ${longest}/${qs.length} (35% 以下にする)`);
const single = qs.length - multi;
if (single >= 12) pos.forEach((n, p) => { if (n / single < 0.15) warns.push(`正解位置 ${p} が少ない (${n}/${single})`); });
if (want && qs.length !== Number(want)) warns.push(`問題数 ${qs.length} (目標 ${want})`);
console.log(`問題数 ${qs.length} ・ 複数選択 ${multi} ・ 図 ${diag} ・ 正解位置 ${pos.join('/')} ・ 正解が最長 ${longest} ・ 平均比 ${ratio.toFixed(2)}`);
errs.forEach((e) => console.log('ERROR ' + e));
warns.forEach((w) => console.log('WARN  ' + w));
if (!errs.length) console.log(want && qs.length !== Number(want) ? 'OK (問題数は未達)' : 'OK');
process.exit(errs.length ? 1 : 0);

import { useEffect, useState } from 'react';
import type { Progress } from './types';

const KEY = 'ccdvf.v1';
const EMPTY: Progress = { q: {}, bm: [] };

function read(): Progress {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return v && typeof v === 'object' ? { q: v.q ?? {}, bm: v.bm ?? [] } : EMPTY;
  } catch {
    return EMPTY;
  }
}

/** 学習記録はこの端末のブラウザにだけ保存する */
export function useProgress() {
  const [p, setP] = useState<Progress>(read);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
    } catch {
      /* 保存できない環境でも動かす */
    }
  }, [p]);
  return [p, setP, () => setP(EMPTY)] as const;
}

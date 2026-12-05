import { useEffect, useState } from 'react';
import type { Progress } from './types';
import { EMPTY, migrate } from './logic';

const KEY = 'ccdvf.v1';

function read(): Progress {
  try {
    return migrate(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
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
  return [p, setP] as const;
}

const LAST = 'ccdvf.lastCert';
export const lastCert = () => {
  try {
    return localStorage.getItem(LAST);
  } catch {
    return null;
  }
};
export const setLastCert = (id: string) => {
  try {
    localStorage.setItem(LAST, id);
  } catch {
    /* noop */
  }
};

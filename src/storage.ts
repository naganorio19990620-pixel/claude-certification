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

const EXAM = 'ccdvf.examDates';

/** 資格ごとの試験日 { 資格ID: 'YYYY-MM-DD' } */
export function useExamDates() {
  const [dates, setDates] = useState<Record<string, string>>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(EXAM) ?? '{}');
      return v && typeof v === 'object' ? v : {};
    } catch {
      return {};
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(EXAM, JSON.stringify(dates));
    } catch {
      /* noop */
    }
  }, [dates]);
  const set = (cert: string, date: string | null) =>
    setDates((d) => {
      const n = { ...d };
      if (date) n[cert] = date;
      else delete n[cert];
      return n;
    });
  return [dates, set] as const;
}

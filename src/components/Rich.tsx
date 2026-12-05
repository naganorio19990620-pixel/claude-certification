import { Fragment } from 'react';

/** `code` 記法だけを <code> にする。それ以外はテキストとして扱う */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/`([^`]+)`/);
  return (
    <>
      {parts.map((s, i) => (i % 2 ? <code key={i}>{s}</code> : <Fragment key={i}>{s}</Fragment>))}
    </>
  );
}

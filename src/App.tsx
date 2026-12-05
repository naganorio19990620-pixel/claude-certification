import { useEffect, useState } from 'react';
import type { Source } from './types';
import { useProgress } from './storage';
import { Quiz } from './components/Quiz';
import { Review } from './components/Review';

type Route = 'quiz' | 'review';
const routeOf = (): Route => (location.hash === '#review' ? 'review' : 'quiz');
const keyOf = (s: Source) => (s.kind === 'all' ? 'all' : s.kind === 'domain' ? s.id : `ids:${s.label}:${s.ids.join(',')}`);

export function App() {
  const [route, setRoute] = useState<Route>(routeOf);
  const [source, setSource] = useState<Source>({ kind: 'all' });
  const [nonce, setNonce] = useState(0);
  const [p, setP, reset] = useProgress();

  useEffect(() => {
    const h = () => setRoute(routeOf());
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);

  const start = (s: Source) => {
    setSource(s);
    setNonce((n) => n + 1);
    location.hash = '#quiz';
    setRoute('quiz');
    window.scrollTo(0, 0);
  };

  return (
    <>
      <header>
        <div className="hd">
          <a className="brand" href="#quiz">
            CCDV-F <span>問題集</span>
          </a>
          <nav>
            <a href="#quiz" className={route === 'quiz' ? 'on' : ''}>
              問題
            </a>
            <a href="#review" className={route === 'review' ? 'on' : ''}>
              復習・記録
            </a>
          </nav>
        </div>
      </header>
      <main>
        {route === 'quiz' ? (
          <Quiz key={`${keyOf(source)}#${nonce}`} source={source} onSource={start} p={p} setP={setP} />
        ) : (
          <Review p={p} onStart={start} onReset={reset} />
        )}
      </main>
    </>
  );
}

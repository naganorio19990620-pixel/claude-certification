import { useEffect, useState } from 'react';
import type { Cert, Source } from './types';
import { CERT, CERTS } from './data';
import { lastCert, setLastCert, useExamDates, useProgress } from './storage';
import { Quiz } from './components/Quiz';
import { Review } from './components/Review';
import { Top, certLabel } from './components/Top';

type Route = { page: 'top' } | { page: 'quiz' | 'review'; cert: Cert };

// #/ … トップ、#/<資格ID> … 問題、#/<資格ID>/review … 復習
function parse(): Route {
  const [, id, sub] = location.hash.replace(/^#/, '').split('/');
  const cert = id ? CERT[id] : undefined;
  if (!cert) return { page: 'top' };
  return { page: sub === 'review' ? 'review' : 'quiz', cert };
}
const keyOf = (s: Source) => (s.kind === 'all' ? 'all' : s.kind === 'domain' ? s.id : `ids:${s.label}:${s.ids.join(',')}`);

export function App() {
  const [route, setRoute] = useState<Route>(parse);
  const [source, setSource] = useState<Source>({ kind: 'all' });
  const [nonce, setNonce] = useState(0);
  const [chartCert, setChartCert] = useState(() => {
    const id = lastCert();
    return id && CERT[id] ? id : (CERTS.find((c) => c.status === 'ready') ?? CERTS[0]).id;
  });
  const [p, setP] = useProgress();
  const [examDates, setExamDate] = useExamDates();

  useEffect(() => {
    const h = () => {
      setRoute(parse());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);

  const open = (cert: Cert, s: Source = { kind: 'all' }) => {
    setLastCert(cert.id);
    setChartCert(cert.id);
    setSource(s);
    setNonce((n) => n + 1);
    if (location.hash !== `#/${cert.id}`) location.hash = `#/${cert.id}`;
    setRoute({ page: 'quiz', cert });
    window.scrollTo(0, 0);
  };

  const inCert = route.page !== 'top' ? route.cert : null;

  return (
    <>
      <header className={route.page === 'top' ? 'wide' : undefined}>
        <div className="hd">
          <a className="brand" href="#/">
            Claude 認定資格 <span>問題集</span>
          </a>
          {inCert && (
            <nav>
              <a href={`#/${inCert.id}`} className={route.page === 'quiz' ? 'on' : ''} onClick={() => setSource({ kind: 'all' })}>
                問題
              </a>
              <a href={`#/${inCert.id}/review`} className={route.page === 'review' ? 'on' : ''}>
                復習
              </a>
            </nav>
          )}
        </div>
        {inCert && (
          <div className="crumb">
            <a href="#/">トップ</a> / {certLabel(inCert)}
            {inCert.code && ` (${inCert.code})`}
          </div>
        )}
      </header>
      <main className={route.page === 'top' ? 'wide' : undefined}>
        {route.page === 'top' && (
          <Top
            p={p}
            setP={setP}
            chartCert={chartCert}
            onChartCert={(id) => {
              setChartCert(id);
              setLastCert(id);
            }}
            onOpen={open}
            examDates={examDates}
            onExamDate={setExamDate}
          />
        )}
        {route.page === 'quiz' && (
          <Quiz key={`${route.cert.id}#${keyOf(source)}#${nonce}`} cert={route.cert} source={source} onSource={(s) => open(route.cert, s)} p={p} setP={setP} examDate={examDates[route.cert.id]} />
        )}
        {route.page === 'review' && <Review cert={route.cert} p={p} onStart={(s) => open(route.cert, s)} />}
      </main>
    </>
  );
}

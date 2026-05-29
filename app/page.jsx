'use client';

import dynamic from 'next/dynamic';

// The whole 3D experience is client-only (WebGL can't be server-rendered).
const Game = dynamic(() => import('@/components/Game'), {
  ssr: false,
  loading: () => (
    <div className="loading">
      <div className="loader-inner">
        <div className="logo">DRIVE&nbsp;FOLIO</div>
        <div className="bar"><span style={{ width: '15%' }} /></div>
        <div className="hint">Booting…</div>
      </div>
    </div>
  ),
});

export default function Page() {
  return <Game />;
}

/** Rapor kartlarının ortak parçaları: özet kutuları ve indirme düğmeleri */
import type { ReactNode } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';

export function Kpi({ rows }: { rows: [string, ReactNode][] }) {
  return <div className="rp-kpi">{rows.map(([a, b]) => <div key={a}><small>{a}</small><b className="num">{b}</b></div>)}</div>;
}
export function Indir({ onClick }: { onClick: (b: 'csv' | 'xlsx') => void }) {
  return <span className="rp-indir"><button className="btn sm" onClick={() => onClick('xlsx')}><FileSpreadsheet aria-hidden />Excel indir</button><button className="btn sm" onClick={() => onClick('csv')}><Download aria-hidden />CSV</button></span>;
}

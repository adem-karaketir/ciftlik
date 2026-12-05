import { ayGun, gebelikIlerleme } from '../domain/ureme';

/** Süre çubuğu: kilometre taşları işaretli (Bölüm 15.6) */
export function Cubuk({ oran, ton, taslar, toplam }: { oran: number; ton: 'ok' | 'warn' | 'danger'; taslar: { gun: number; ad: string }[]; toplam: number }) {
  return (
    <div className={`ur-cubuk ton-${ton}`} role="img" aria-label={`%${Math.round(Math.min(1, oran) * 100)} doldu`}>
      <span className="ur-dolan" style={{ width: `${Math.min(100, Math.max(0, oran * 100))}%` }} />
      {taslar.map((t) => <i key={t.ad} title={`${t.gun}. gün: ${t.ad}`} style={{ left: `${(t.gun / toplam) * 100}%` }} />)}
    </div>
  );
}

/** Gebelik çubuğu + dolan/kalan süre (Üreme sayfası ve hayvan detayı) */
export function GebelikCubugu({ tohum }: { tohum: Date }) {
  const g = gebelikIlerleme(tohum);
  return (
    <>
      <Cubuk oran={g.oran} ton={g.ton} taslar={g.taslar} toplam={g.toplam} />
      <small className="ur-sure"><span>Dolan: <b>{ayGun(g.dolan)}</b> ({g.gun} gün)</span><span>Kalan: <b>{g.kalanGun < 0 ? '—' : ayGun(g.kalan)}</b> ({Math.max(0, g.kalanGun)} gün)</span></small>
    </>
  );
}

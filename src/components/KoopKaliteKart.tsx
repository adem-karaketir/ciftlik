/**
 * Sürüm 4.17: Süt sayfasında kooperatifin girdiği süt tahlilleri (çiftçi yalnız okur).
 * Son tahlil, ayın ortalaması ve kooperatifin kurallarına göre kalite primi/kesintisi (₺/kg; personel görmez).
 */
import { useEffect, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { Card } from './ui';
import { useVeri } from '../data/VeriContext';
import { useKoopUyelik } from '../data/koopCiftci';
import { ciftciKalite, type KaliteVeri } from '../data/koopKalite';
import { ayKalite, kademeDurum, primHesap, VARSAYILAN_KURAL } from '../domain/kalite';
import { ayAnahtar } from '../domain/kooperatif';
import { ayAd, fmtD, nf, today } from '../lib/format';

export function KoopKaliteKart() {
  const { veri } = useVeri();
  const demo = veri.kaynak !== 'supabase';
  const farmId = veri.isletme.id;
  const d = useKoopUyelik(farmId, demo);
  const uye = d.durum === 'tamam' ? d.uyelikler[0]?.uyeId : undefined;
  const [k, setK] = useState<KaliteVeri | null>(null);
  useEffect(() => {
    if (!uye) { setK(null); return; }
    let iptal = false;
    ciftciKalite(farmId, demo, uye).then((x) => { if (!iptal) setK(x); }, () => { if (!iptal) setK(null); });
    return () => { iptal = true; };
  }, [uye, farmId, demo]);
  if (!uye || !k?.tahliller.length) return null;
  const son = k.tahliller[k.tahliller.length - 1];
  const T = today();
  const aylar = [ayAnahtar(T), ayAnahtar(new Date(T.getFullYear(), T.getMonth() - 1, 1))];
  const kural = k.kural ?? VARSAYILAN_KURAL;
  const satir = (ay: string) => {
    const o = ayKalite(k.tahliller, son.uyeId, ay);
    if (!o) return null;
    const p = k.kural && veri.isletme.rol !== 'personel' ? primHesap(o, k.kural) : null;
    const [y, a] = ay.split('-').map(Number);
    return <tr key={ay}><td>{ayAd(new Date(y, a - 1, 1))}</td><td className="num">{o.yag != null ? nf(o.yag, 2) : '–'}</td><td className="num">{o.protein != null ? nf(o.protein, 2) : '–'}</td>
      <td className={'num kq-' + (kademeDurum(o.shs, kural.shs) ?? '')}>{o.shs != null ? nf(o.shs, 0) : '–'}</td><td className={'num kq-' + (kademeDurum(o.bakteri, kural.bakteri) ?? '')}>{o.bakteri != null ? nf(o.bakteri, 0) : '–'}</td>
      {k.kural && veri.isletme.rol !== 'personel' && <td className="num"><b>{p ? (p.toplam > 0 ? '+' : '') + nf(p.toplam, 2) : '–'}</b></td>}</tr>;
  };
  const S = aylar.map(satir).filter(Boolean);
  return (
    <Card title="Süt kalitesi (kooperatif tahlili)" icon={FlaskConical}>
      <p className="muted" style={{ margin: '0 0 8px' }}>Son tahlil: <b>{fmtD(new Date(son.tarih + 'T00:00'))}</b>. Somatik hücre (SHS) ve bakteri bin/ml.</p>
      {S.length ? <table className="sut-gecmis koop-kalite">
        <thead><tr><th>Ay</th><th>Yağ %</th><th>Protein %</th><th>SHS</th><th>Bakteri</th>{k.kural && veri.isletme.rol !== 'personel' && <th>Prim ₺/kg</th>}</tr></thead>
        <tbody>{S}</tbody></table> : <p className="muted" style={{ margin: 0 }}>Bu ay ve geçen ay tahlil yok.</p>}
      <p className="muted" style={{ margin: '8px 0 0', fontSize: '.85em' }}>Yeşil iyi, kırmızı kesinti sınırının üstü. Somatik hücre yüksekse meme sağlığına (mastitis), bakteri yüksekse sağım ve tank temizliğine bakın.</p>
    </Card>
  );
}

/** Kooperatif özeti › "Yarın beklenen süt" (DENEME, yalnız örnek modda ve yöneticide). Hesap: domain/cevap/sutTahmin.ts */
import { useMemo } from 'react';
import { CalendarClock } from 'lucide-react';
import type { KoopSut, KoopUye } from '../domain/kooperatif';
import { sutTahmini } from '../domain/cevap/sutTahmin';
import { addDays, fmtD, fmtDs, isoD, nf, sutYaz, today } from '../lib/format';
import { Card } from './ui';

export function SutTahminKarti({ uyeler, sut }: { uyeler: KoopUye[]; sut: KoopSut[] }) {
  const gun = isoD(today()), t = useMemo(() => sutTahmini(sut, uyeler.filter((u) => u.aktif).map((u) => u.id), new Date(gun + 'T00:00')), [uyeler, sut, gun]);
  const atlanan = t.uyeler.reduce((n, u) => n + u.atlanan, 0);
  const yarin = fmtD(addDays(new Date(gun + 'T00:00'), 1));
  if (t.durum === 'yetersiz') return <Card title="Yarın beklenen süt (deneme)" icon={CalendarClock}><p className="muted" style={{ margin: 0 }}>Tahmin için en az birkaç haftalık süt kaydı gerekir.</p></Card>;
  return (
    <Card title="Yarın beklenen süt (deneme)" icon={CalendarClock}>
      <p className="sor-sonuc" style={{ margin: 0 }}>{yarin}: yaklaşık {sutYaz(Math.round(t.toplam))}</p>
      <p className="muted" style={{ margin: '4px 0 0' }}>{nf(t.uyeler.length)} üyenin kaydından.</p>
      <p className="muted" style={{ margin: '4px 0 0' }}>Geçmişteki yanılmalara göre {nf(Math.round(t.az))}–{nf(Math.round(t.cok))} L arasında.</p>
      <details className="sor-nasil"><summary>Bu tahmin ne kadar tutuyor?</summary>
        <p style={{ marginTop: 0 }}>Aynı hesap, bugün eldeki kayıtlarla geriye dönük olarak son {t.karne.gun} güne uygulandı; ortalama yanılma %{nf(t.karne.yanilma ?? 0, 1)}. Tahmin, her üyenin son 14 gününden yapılır; hava, bayram ve hastalık hesaba katılmaz. Kaydı unutulan gün, yanılmayı olduğundan büyük gösterebilir.{t.yetersizUye.length > 0 && ` Kaydı az olan ${t.yetersizUye.length} üye tahmine girmedi.`}{atlanan > 0 && ` Her gün süt veren üyelerin ${atlanan} günü yazılmamış görünüyor; sıfır sayılmadı.`}</p>
        <div style={{ overflowX: 'auto' }}><table className="koop-tablo sor-karne"><thead><tr><th>Gün</th><th>Tahmin</th><th>Gerçek</th></tr></thead><tbody>{[...t.karne.satirlar].reverse().slice(0, 7).map((s) => <tr key={s.tarih}><td>{fmtDs(new Date(s.tarih + 'T00:00'))}</td><td className="num">{nf(Math.round(s.tahmin))} L</td><td className="num">{nf(Math.round(s.gercek))} L</td></tr>)}</tbody></table></div>
      </details>
    </Card>
  );
}

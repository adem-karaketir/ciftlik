/**
 * Kooperatif süt kaydının geçmişi (Sürüm 3.79): kooperatif paneli ve çiftçinin Süt sayfası aynı listeyi gösterir.
 * Kooperatif tarafında değişikliği yapanın e-postası (çalışan hesabında kullanıcı adı) görünür; çiftçi tarafında yalnız "Kooperatif" yazar.
 */
import { History } from 'lucide-react';
import { fmtD, nf } from '../lib/format';
import { ITIRAZ_SEBEP, kisiAdi, type KoopGecmis, type KoopItiraz } from '../domain/kooperatif';

const saat = (z: string) => {
  const d = new Date(z);
  if (Number.isNaN(d.getTime())) return '';
  return fmtD(d) + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
};
const kg = (n?: number) => (n == null ? '–' : nf(n, Number.isInteger(n) ? 0 : 1) + ' kg');

interface Olay { zaman: string; tur: 'ilk' | 'duzelt' | 'sil' | 'itiraz' | 'cevap'; baslik: string; deger?: string; kim: string; not?: string }

/** Geçmiş ve itirazları zaman sırasıyla tek listede birleştirir */
export function gecmisOlaylari(gecmis: KoopGecmis[], itirazlar: KoopItiraz[], kooperatif: boolean): Olay[] {
  // Sürüm 3.91: kullanıcı adıyla açılmış çalışan hesabında kullanıcı adı görünür
  const kim = (g: KoopGecmis) => (kooperatif ? kisiAdi(g.yapan) ?? 'Kooperatif' : 'Kooperatif');
  const sirali = [...gecmis].sort((a, b) => a.zaman.localeCompare(b.zaman));
  const o: Olay[] = [];
  // Geçmiş tutulmaya başlamadan önce girilmiş kayıt: ilk değer ilk düzeltmenin eski kilosudur
  if (sirali.length && sirali[0].islem !== 'ekle' && sirali[0].eskiKg != null) o.push({ zaman: '', tur: 'ilk', baslik: 'İlk kayıt', deger: kg(sirali[0].eskiKg), kim: 'Kooperatif', not: 'Kayıt zamanı bilinmiyor' });
  for (const g of sirali) {
    // Sürüm 4.02: sabahın üstüne akşam sütü eklenmesi düzeltme değildir (eski → yeni günün toplamı)
    if (g.islem === 'ekle' && g.eskiKg != null) o.push({ zaman: g.zaman, tur: 'ilk', baslik: g.gerekce || 'Sağım eklendi', deger: `${kg(g.eskiKg)} → ${kg(g.yeniKg)}`, kim: kim(g) });
    else if (g.islem === 'ekle') o.push({ zaman: g.zaman, tur: 'ilk', baslik: o.some((x) => x.tur === 'ilk') ? 'Yeniden kaydedildi' : 'İlk kayıt', deger: kg(g.yeniKg), kim: kim(g) });
    else if (g.islem === 'duzelt') o.push({ zaman: g.zaman, tur: 'duzelt', baslik: 'Düzeltildi', deger: `${kg(g.eskiKg)} → ${kg(g.yeniKg)}`, kim: kim(g), not: g.gerekce ? 'Gerekçe: ' + g.gerekce : undefined });
    else o.push({ zaman: g.zaman, tur: 'sil', baslik: 'Silindi', deger: kg(g.eskiKg), kim: kim(g), not: g.gerekce ? 'Gerekçe: ' + g.gerekce : undefined });
  }
  for (const i of itirazlar) {
    o.push({ zaman: i.olusturma, tur: 'itiraz', baslik: 'İtiraz: ' + ITIRAZ_SEBEP[i.sebep], kim: kooperatif ? 'Üye' : 'Siz', not: i.aciklama });
    if (i.durum === 'dogru') o.push({ zaman: i.sonuc ?? i.olusturma, tur: 'cevap', baslik: 'Kooperatif cevabı: Kayıt doğru', kim: 'Kooperatif', not: i.cevap });
  }
  return o.sort((a, b) => (a.zaman || '0').localeCompare(b.zaman || '0'));
}

export function GecmisListesi({ gecmis, itirazlar = [], kooperatif }: { gecmis: KoopGecmis[]; itirazlar?: KoopItiraz[]; kooperatif: boolean }) {
  const o = gecmisOlaylari(gecmis, itirazlar, kooperatif);
  if (!o.length) return <p className="muted" style={{ margin: 0 }}>Bu kayıt girildiğinden beri değiştirilmedi.</p>;
  return (
    <ol className="koop-gecmis" aria-label="Kaydın geçmişi">
      {o.map((x, i) => (
        <li key={i} className={'koop-gecmis-' + x.tur}>
          <span className="koop-gecmis-nokta" aria-hidden />
          <div>
            <div className="koop-gecmis-ust"><b>{x.baslik}</b>{x.deger && <span className="num">{x.deger}</span>}</div>
            <small className="muted">{x.kim}{x.zaman ? ' • ' + saat(x.zaman) : ''}</small>
            {x.not && <small className="koop-gecmis-not">{x.not}</small>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Satırdaki küçük "düzeltildi" simgesi; yeni: çiftçi henüz görmedi (turuncu nokta) */
export function GecmisDugmesi({ etiket, yeni, onClick }: { etiket: string; yeni?: boolean; onClick: () => void }) {
  return (
    <button type="button" className="koop-gecmis-btn" aria-label={etiket + (yeni ? ' (yeni düzeltme)' : '')} title="Bu kayıt düzeltildi – geçmişi gör" onClick={onClick}>
      <History aria-hidden />{yeni && <span className="koop-gecmis-yeni" aria-hidden />}
    </button>
  );
}

/** Büyük dokunma alanlı tek seçim listesi (gerekçe ve itiraz sebebi) */
export function SecimListesi<T extends string>({ etiket, secenekler, deger, onChange }: { etiket: string; secenekler: { v: T; l: string }[]; deger: T | ''; onChange: (v: T) => void }) {
  return (
    <div className="koop-secim" role="radiogroup" aria-label={etiket}>
      {secenekler.map((x) => (
        <button key={x.v} type="button" role="radio" aria-checked={deger === x.v} className={deger === x.v ? 'secili' : ''} onClick={() => onChange(x.v)}>
          <span className="koop-secim-daire" aria-hidden />{x.l}
        </button>
      ))}
    </div>
  );
}

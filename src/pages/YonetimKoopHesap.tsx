/** Agrovia Yönetim › Kooperatifler: onay bekleyenin kontrolü ve kullanım süresi (Sürüm 5.31) */
import { useState, type ReactNode } from 'react';
import { Check, CircleAlert, X } from 'lucide-react';
import { MetinAlani, TarihAlani } from '../components/form';
import { Badge, KV, Note, Segmented, type Ton } from '../components/ui';
import { platformKoopSonuc, platformKoopSure, type KoopHesapSatiri } from '../data/koopOnay';
import { donemSonu, uzatmaBaslangic } from '../domain/abonelik';
import { KOOP_SURE_AD, type KoopOnay, type KoopSureDurum } from '../domain/koopOnay';
import { koopFiyatMetni, type KoopIstek } from '../domain/koopTeklif';
import { fmtD, nf, today } from '../lib/format';

const ONAY: Record<Exclude<KoopOnay, 'onayli'>, [string, Ton]> = { yok: ['Onay istemedi', 'neutral'], bekliyor: ['Onayınızı bekliyor', 'warn'], reddedildi: ['Düzeltme istendi', 'danger'] };
const SURE_TON: Record<KoopSureDurum, Ton> = { beta: 'ok', baslamadi: 'neutral', deneme: 'info', aktif: 'ok', gecikmede: 'warn', sona_erdi: 'danger' };

/** Listedeki satırın onay ve süre etiketleri (91. dosya yoksa boş) */
export function KoopHesapEtiketi({ h }: { h?: KoopHesapSatiri }) {
  if (!h) return null;
  if (h.onay !== 'onayli') { const [ad, ton] = ONAY[h.onay]; return <Badge ton={ton}>{ad}</Badge>; }
  return h.sure ? <span className="muted"><Badge ton={SURE_TON[h.sure.durum]}>{KOOP_SURE_AD[h.sure.durum]}</Badge>{h.sure.bitis && <> bitiş {fmtD(h.sure.bitis)}</>}</span> : null;
}

export function KoopOnayKarari({ id, ad, yer, eposta, h, kapat }: { id: string; ad: string; yer: string; eposta: string; h: KoopHesapSatiri; kapat: (mesaj: string) => void }) {
  const [ret, setRet] = useState(false);
  const [neden, setNeden] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const yolla = async (onay: boolean) => {
    if (!onay && neden.trim().length < 3) return setHata('Ne düzeltilmesi gerektiğini yazın; kooperatif bunu görür.');
    setBekle(true);
    const e = await platformKoopSonuc(id, onay, neden);
    setBekle(false);
    if (e) return setHata(e);
    kapat(onay ? `${ad} onaylandı` : 'Düzeltme istendi');
  };
  return (
    <div className="form">
      <KV rows={[['Kooperatif', ad], ['Yer', yer || '—'], ['Vergi numarası', <b className="num" key="v">{h.vergiNo}</b>], ['Yetkili', h.yetkiliAd ?? '—'],
        ['Telefon', h.telefon ? <a key="t" href={`tel:${h.telefon}`}>{h.telefon}</a> : '—'], ['E-posta', eposta || '—'], ['Gönderildi', h.gonderildi ? fmtD(h.gonderildi) : '—']]} />
      {h.ayniVergi && <Note ton="warn" icon={CircleAlert}>Bu vergi numarasını başka bir kooperatif de yazmış. Onaylamadan önce ikisine de bakın.</Note>}
      <p className="muted" style={{ margin: 0 }}>Agrovia numaranın yazımını kontrol etti, kime ait olduğunu bilmez. Kooperatiften vergi levhasını isteyip unvanı karşılaştırın.</p>
      {ret && <MetinAlani etiket="Ne düzeltilmeli?" deger={neden} onChange={(v) => { setNeden(v); setHata(''); }} cokSatir ipucu="Kooperatif bu yazıyı görür ve yeniden gönderir." otomatikOdak />}
      {hata && <p className="err" role="alert">{hata}</p>}
      {ret ? <><button className="btn block danger" disabled={bekle} onClick={() => void yolla(false)}>{bekle ? 'Gönderiliyor…' : 'Düzeltme iste'}</button><button className="btn block" onClick={() => { setRet(false); setHata(''); }}>Vazgeç</button></>
        : <><button className="btn primary block" disabled={bekle} onClick={() => void yolla(true)}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Onayla'}</button><button className="btn block" onClick={() => { setRet(true); setHata(''); }}><X aria-hidden />Onaylama, düzeltme iste</button></>}
    </div>
  );
}

/** Abone olmak isteyen kooperatifin seçtiği paket */
export function KoopIstekSatiri({ i }: { i: KoopIstek }) {
  return <p style={{ margin: '6px 0 0' }}><Badge ton="info">Abone olmak istiyor</Badge> {i.paket.ad}, {koopFiyatMetni(i.paket, i.donem).toLocaleLowerCase('tr')} (ortalama {nf(i.litre)} L){i.isteyen && ` • ${i.isteyen}`} • {fmtD(i.zaman)}</p>;
}

export function KoopSureFormu({ id, h, istek, kapat }: { id: string; h: KoopHesapSatiri; istek?: KoopIstek; kapat: (mesaj: string) => void }) {
  const bas = uzatmaBaslangic(h.sure?.bitis);
  const [durum, setDurum] = useState<'deneme' | 'aktif'>('aktif');
  const [bitis, setBitis] = useState(() => donemSonu(bas, istek?.donem ?? 'aylik'));
  const [not, setNot] = useState(h.not ?? '');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const kaydet = async () => {
    setBekle(true);
    const e = await platformKoopSure(id, durum, bitis, not);
    setBekle(false);
    if (e) return setHata(e);
    kapat('Kullanım süresi kaydedildi');
  };
  return (
    <div className="form">
      {istek && <KoopIstekSatiri i={istek} />}
      <KV rows={[['Şimdiki durum', h.sure ? KOOP_SURE_AD[h.sure.durum] : '—'], ['Bitiş', h.sure?.bitis ? fmtD(h.sure.bitis) : '—'], ...(h.telefon ? [['Telefon', <a key="t" href={`tel:${h.telefon}`}>{h.telefon}</a>] as [string, ReactNode]] : [])]} />
      <Segmented label="Tür" value={durum} onChange={setDurum} options={[{ v: 'aktif', l: 'Ücretli' }, { v: 'deneme', l: 'Ücretsiz deneme' }]} />
      <TarihAlani etiket="Bitiş tarihi" deger={bitis} onChange={setBitis} max={null} min={today()} ipucu={`Uzatma ${fmtD(bas)} tarihinden başlar`} />
      <div className="hizli-btn"><button type="button" className="btn sm" onClick={() => setBitis(donemSonu(bas, 'aylik'))}>+1 ay</button><button type="button" className="btn sm" onClick={() => setBitis(donemSonu(bas, 'yillik'))}>+1 yıl</button></div>
      <MetinAlani etiket="Not (yalnız siz görürsünüz)" deger={not} onChange={setNot} cokSatir />
      {hata && <p className="err" role="alert">{hata}</p>}
      <button className="btn primary block" onClick={() => void kaydet()} disabled={bekle}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>
    </div>
  );
}

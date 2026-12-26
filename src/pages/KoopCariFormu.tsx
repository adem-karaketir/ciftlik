/** Kooperatif cari kaydı: ödeme, tahsilat, avans, kesinti, devreden, düzeltme (Sürüm 5.29'da KoopFinans.tsx'ten ayrıldı) */
import { useState } from 'react';
import { Check, CircleAlert, Landmark } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { addDays, ayAd, fmtD, isoD, tl, today } from '../lib/format';
import { Note, Segmented } from '../components/ui';
import { MetinAlani, SayiAlani, TarihAlani, sayi, yaz } from '../components/form';
import { onayla } from '../components/Onay';
import { cariGonder, YAZILMADI } from '../components/cariGonder';
import { cariSorusu } from '../domain/odemeSorusu';
import { ayAnahtar } from '../domain/kooperatif';
import { bakiyeSoz, CARI_TUR_AD, type CariGirisTur, type FinansVeri, type UyeCari } from '../domain/koopPara';
import { paraHata } from '../data/koopPara';
import { sonucBelirsizMi } from '../data/tekSefer';
import { useKoop } from './koopBaglam';
import { CARI_FORM_ACIKLAMA, CARI_FORM_BASLIK } from './koopCariMetin';

const gun = (t: string) => fmtD(new Date(t + 'T00:00:00'));
const ayAdi = (a: string) => ayAd(new Date(Number(a.slice(0, 4)), Number(a.slice(5, 7)) - 1, 1));

export function CariFormu({ tur: ilkTur, uyeId: sabitUye, oneri, ozet, f, kapat }: { tur?: CariGirisTur; uyeId?: string; oneri?: number; ozet: UyeCari[]; f: FinansVeri; kapat: () => void }) {
  const { para, paraYenile, uyeler } = useKoop();
  const { toast } = useApp();
  const [tur, setTur] = useState<CariGirisTur>(ilkTur ?? 'odeme');
  const [uye, setUye] = useState(sabitUye ?? '');
  const [yon, setYon] = useState<'arti' | 'eksi'>('arti');
  const [tutar, setTutar] = useState(oneri ? yaz(oneri, 2) : '');
  const [tarih, setTarih] = useState(today());
  const [aciklama, setAciklama] = useState('');
  const [hata, setHata] = useState<Record<string, string>>({});
  const [bekle, setBekle] = useState(false);
  const aktif = uyeler.filter((u) => u.aktif);
  const toplu = uye === '*';
  const t = sayi(tutar, NaN);
  const isaretliMi = tur === 'acilis' || tur === 'duzeltme';
  const deger = isaretliMi && yon === 'eksi' ? -t : t;
  const x = ozet.find((o) => o.uye.id === uye);
  const etki = tur === 'odeme' || tur === 'avans' || tur === 'kesinti' ? -t : tur === 'tahsilat' ? t : deger;
  const yil = new Date().getFullYear();
  /** bir kez onaylanan tutar, kayıt hata verip yeniden denenince bir daha sorulmaz */
  const [onayli, setOnayli] = useState('');
  const gonder = async () => {
    const h: Record<string, string> = {};
    if (!uye) h.uye = 'Üyeyi seçin.';
    if (!(t > 0)) h.tutar = 'Tutarı yazın.';
    if ((tur === 'kesinti' || tur === 'duzeltme') && aciklama.trim().length < 3) h.aciklama = 'Açıklama yazın.';
    setHata(h); if (Object.keys(h).length) return;
    const soru = x && !toplu ? cariSorusu(tur, x.uye.ad, x.bakiye, t) : null;
    if (soru && soru !== onayli) { if (!(await onayla(soru, 'Evet, kaydet', true, 'Düzelteyim'))) return; setOnayli(soru); }
    const L = toplu ? aktif.map((u) => ({ uyeId: u.id, tutar: t })) : [{ uyeId: uye, tutar: deger }];
    setBekle(true);
    try {
      const n = await cariGonder(para, tur, isoD(tarih), aciklama.trim(), L);
      if (n == null) { toast(YAZILMADI); paraYenile(); kapat(); return; }
      toast(toplu ? `${n} üyeye ${CARI_TUR_AD[tur].toLocaleLowerCase('tr-TR')} yazıldı (${tl(t)})` : `${uyeler.find((u) => u.id === uye)?.ad ?? 'Üye'}: ${CARI_TUR_AD[tur].toLocaleLowerCase('tr-TR')} kaydedildi (${tl(Math.abs(t))})`);
      paraYenile(); kapat();
    } catch (e) { setHata({ genel: paraHata(e) }); if (sonucBelirsizMi(e)) paraYenile(); }
    setBekle(false);
  };
  return (
    <div className="form">
      {!ilkTur && <div className="field"><label htmlFor="c_tur">Kayıt türü</label>
        <select id="c_tur" className="inp" value={tur} onChange={(e) => { setTur(e.target.value as CariGirisTur); setHata({}); if (e.target.value !== 'kesinti' && uye === '*') setUye(''); }}>
          {(['odeme', 'tahsilat', 'avans', 'kesinti', 'acilis', 'duzeltme'] as CariGirisTur[]).map((k) => <option key={k} value={k}>{CARI_FORM_BASLIK[k]}</option>)}</select></div>}
      <p className="muted" style={{ margin: 0 }}>{CARI_FORM_ACIKLAMA[tur]}</p>
      {!sabitUye && <div className="field"><label htmlFor="c_uye">Üye</label>
        <select id="c_uye" className={'inp' + (hata.uye ? ' invalid' : '')} value={uye} onChange={(e) => { setUye(e.target.value); setHata({}); }}>
          <option value="">Üye seçin</option>{tur === 'kesinti' && <option value="*">Bütün aktif üyeler ({aktif.length})</option>}
          {aktif.map((u) => <option key={u.id} value={u.id}>{u.no} – {u.ad}</option>)}</select>
        {hata.uye && <span className="err" role="alert"><CircleAlert aria-hidden />{hata.uye}</span>}</div>}
      {isaretliMi && <div className="field"><span className="lbl">{tur === 'acilis' ? 'Önceki dönemde' : 'Yön'}</span>
        <Segmented label="Bakiye yönü" value={yon} onChange={setYon} options={tur === 'acilis' ? [{ v: 'arti', l: 'Üye alacaklıydı' }, { v: 'eksi', l: 'Üye borçluydu' }] : [{ v: 'arti', l: 'Üyenin lehine (+)' }, { v: 'eksi', l: 'Üyenin aleyhine (−)' }]} /></div>}
      <SayiAlani etiket={toplu ? 'Üye başı tutar' : 'Tutar'} birim="₺" deger={tutar} onChange={(v) => { setTutar(v); setHata({}); }} hata={hata.tutar} otomatikOdak={!!sabitUye}
        ipucu={tur === 'odeme' && oneri ? `Şimdi ödenecek: ${tl(oneri)}` : tur === 'tahsilat' && oneri ? `Üyenin borcu: ${tl(oneri)}` : undefined} />
      {tur === 'acilis' ? <small className="muted">Tarih: cari başlangıcı ({gun(f.baslangic)}).</small> : <TarihAlani etiket="Tarih" deger={tarih} onChange={setTarih} min={new Date(f.baslangic + 'T00:00:00') > addDays(today(), -366) ? new Date(f.baslangic + 'T00:00:00') : addDays(today(), -366)} />}
      <MetinAlani etiket={tur === 'kesinti' || tur === 'duzeltme' ? 'Açıklama' : 'Açıklama (isteğe bağlı)'} deger={aciklama} onChange={(v) => { setAciklama(v); setHata({}); }} hata={hata.aciklama}
        liste={tur === 'kesinti' ? [`${yil} yılı aidatı`, 'Süt analiz kesintisi', 'Nakliye kesintisi', 'Sigorta kesintisi'] : tur === 'odeme' ? [`${ayAdi(ayAnahtar(new Date(yil, new Date().getMonth() - 1, 1)))} süt ödemesi`, 'Banka havalesi', 'Elden ödeme'] : undefined}
        yerTutucu={tur === 'kesinti' ? 'ör. 2027 yılı aidatı' : undefined} />
      {x && t > 0 && <Note icon={Landmark}>Yeni bakiye: <b className="num">{tl(Math.round((x.bakiye + etki) * 100) / 100)}</b> ({bakiyeSoz(x.bakiye + etki)})</Note>}
      {toplu && t > 0 && <Note icon={Landmark}>{aktif.length} üyenin her birine {tl(t)} kesinti yazılır (toplam {tl(t * aktif.length)}).</Note>}
      {hata.genel && <Note ton="danger" icon={CircleAlert}>{hata.genel}</Note>}
      <button className="btn primary block" disabled={bekle} onClick={gonder}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>
    </div>
  );
}

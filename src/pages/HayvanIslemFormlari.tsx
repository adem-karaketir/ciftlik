/**
 * Hayvan işlem formları (Sürüm 4.59'da HayvanFormlar.tsx'ten ayrıldı): üreme olayı (kızgınlık, tohumlama, gebelik, doğum),
 * tedavi / ilaç ve sürüden çıkış.
 */
import { Baby, Check, CircleAlert, Info, LogOut, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { kategori, UREME_AYAR } from '../domain/hayvan';
import { addDays, diffDays, fmtD, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { Anahtar, MetinAlani, SayiAlani, TarihAlani, sayi } from '../components/form';
import { Note, Segmented } from '../components/ui';
import { BogaSecici } from '../components/BogaSecici';
import { hayvanAdi } from '../domain/kupeOku';
import type { Hayvan, UremeOlayTuru, YasamDurumu } from '../domain/types';
import { OLAY_AD } from './HayvanFormlar';

export function UremeFormu({ a, kapat, buzagiEkle, olay0, dogumAc }: { a: Hayvan; kapat: () => void; buzagiEkle: (dob: Date) => void; olay0?: UremeOlayTuru; dogumAc?: () => void }) {
  const { veri, yaz: y } = useVeri();
  const [maliyet, setMaliyet] = useState('');
  const { toast } = useApp();
  const kat = kategori(a);
  const turler: UremeOlayTuru[] = kat === 'Buzağı' || kat === 'Dana' || a.cins === 'E' ? ['sutten_kesme', 'veteriner_muayene']
    : ['kizginlik', 'tohumlama', 'gebelik_kontrol', 'dogum', 'kuruya_cikarma', 'yavru_atma', 'veteriner_muayene'];
  const [olay, setOlay] = useState<UremeOlayTuru>(olay0 && turler.includes(olay0) ? olay0 : turler[0]);
  const [tarih, setTarih] = useState(today());
  const [boga, setBoga] = useState('');
  const [yontem, setYontem] = useState<'suni' | 'dogal'>('suni');
  // Sürüm 4.15: sonuç boş başlar ve seçilmesi zorunludur; tohumlama kaydı olmayan hayvana "Gebe" yazılamaz
  const [sonuc, setSonuc] = useState<'gebe' | 'gebe_degil' | ''>('');
  const tohumVar = a.ureme?.d === 'tohum' || a.ureme?.d === 'gebe';
  // Sürüm 4.24: tohumlama kaydı olmayan (ör. yeni girilen) inek gebe çıktıysa tohumlama aynı formda, tek seferde girilir
  const [tohumT, setTohumT] = useState(() => addDays(today(), -60));
  const [tYontem, setTYontem] = useState<'suni' | 'dogal'>('suni');
  const [tBoga, setTBoga] = useState('');
  const birlikte = olay === 'gebelik_kontrol' && sonuc === 'gebe' && !tohumVar;
  const [not, setNot] = useState('');
  const [buzagi, setBuzagi] = useState(true);
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const S = UREME_AYAR;
  const kaydet = async () => {
    const m = olay === 'tohumlama' && maliyet.trim() ? sayi(maliyet) : undefined;
    if (m !== undefined && (Number.isNaN(m) || m <= 0)) { setHata('Masrafı TL olarak girin (ör. 850).'); return; }
    if (olay === 'gebelik_kontrol' && !sonuc) { setHata('Sonucu seçin: Gebe veya Gebe değil.'); return; }
    if (birlikte) {
      const g = diffDays(tohumT, tarih);
      if (g < 25) { setHata('Tohumlama tarihi gebelik kontrolünden en az 25 gün önce olmalı.'); return; }
      if (g > S.gebelik) { setHata('Tohumlama tarihi çok eski; gebelik süresini aşıyor. Tarihi kontrol edin.'); return; }
      const sonra = (a.olaylar ?? []).find((o) => (o.olay === 'kizginlik' || o.olay === 'dogum') && o.tarih > tohumT);
      if (sonra) { setHata(`Bu tarihten sonra ${fmtD(sonra.tarih)} günü ${sonra.olay === 'dogum' ? 'doğum' : 'kızgınlık'} kaydı var; tohumlama tarihi ondan sonra olmalı.`); return; }
    }
    setK(true);
    if (birlikte) {
      const e0 = await y.uremeEkle(a.id, { olay: 'tohumlama', tarih: tohumT, boga: tBoga, yontem: tYontem, notlar: 'Gebelik kontrolüyle birlikte girildi' });
      if (e0) { setK(false); setHata(e0); return; }
    }
    const e = await y.uremeEkle(a.id, { olay, tarih, boga: olay === 'tohumlama' ? boga : undefined, yontem: olay === 'tohumlama' ? yontem : undefined,
      sonuc: olay === 'gebelik_kontrol' && sonuc ? sonuc : undefined, notlar: not, maliyet: m });
    setK(false);
    if (e) { setHata(e); return; }
    toast(birlikte ? `Tohumlama ve gebelik kaydedildi; tahmini doğum ${fmtD(addDays(tohumT, S.gebelik))}` : `${OLAY_AD[olay]} kaydedildi`);
    kapat();
    if (olay === 'dogum' && buzagi) buzagiEkle(tarih);
  };
  return (
    <BottomSheet open title={`${hayvanAdi(a)} • Üreme kaydı`} onClose={kapat}>
      <div className="form">
        <div className="field"><label htmlFor="olay">Olay</label>
          <select id="olay" className="inp" value={olay} onChange={(e) => { setOlay(e.target.value as UremeOlayTuru); setHata(''); }} data-autofocus>
            {turler.map((t) => <option key={t} value={t}>{OLAY_AD[t]}</option>)}
          </select>
        </div>
        <TarihAlani etiket="Tarih" deger={tarih} onChange={setTarih} />
        {olay === 'tohumlama' && <>
          <div className="field"><span className="lbl">Yöntem</span><Segmented big label="Tohumlama yöntemi" value={yontem} onChange={(v) => { setYontem(v); setBoga(''); }} options={[{ v: 'suni', l: 'Suni tohumlama' }, { v: 'dogal', l: 'Boğa (doğal)' }]} /></div>
          {yontem === 'suni' ? <MetinAlani etiket="Sperma / boğa adı (isteğe bağlı)" deger={boga} onChange={setBoga} yerTutucu="Mogul (7HO2211)" />
            : <BogaSecici deger={boga} onChange={setBoga} />}
          {veri.isletme.rol !== 'personel' && <SayiAlani etiket="Masraf (isteğe bağlı)" birim="₺" deger={maliyet} onChange={setMaliyet} yerTutucu="850" ipucu="Sperma ve teknisyen ücreti; gelir-gidere tohumlama gideri olarak yazılır." />}
          <Note icon={Info}>Gebelik kontrolü yaklaşık {S.kontrolGun} gün sonra ({fmtD(addDays(tarih, S.kontrolGun))}). Tutmazsa {S.dongu} gün sonra kızgınlık beklenir.</Note>
        </>}
        {olay === 'gebelik_kontrol' && <div className="field"><span className="lbl">Sonuç</span>
          <Segmented big label="Gebelik kontrol sonucu" value={sonuc} onChange={(v) => { setSonuc(v); setHata(''); }} options={[{ v: 'gebe', l: 'Gebe' }, { v: 'gebe_degil', l: 'Gebe değil' }]} /></div>}
        {olay === 'gebelik_kontrol' && !tohumVar && sonuc !== 'gebe' && <Note icon={Info}>Bu hayvanın tohumlama kaydı yok. Gebe çıktıysa <b>Gebe</b>'yi seçin; tohumlama tarihini burada birlikte girersiniz.</Note>}
        {birlikte && <div className="stack" style={{ gap: 10 }} role="group" aria-label="Tohumlama bilgisi">
          <Note icon={Info}>Bu hayvanın tohumlama kaydı yok; tohumlama da bu kayıtla birlikte girilir. Tam tarihi bilmiyorsanız yaklaşık girin.</Note>
          <TarihAlani etiket="Tohumlama tarihi" deger={tohumT} onChange={(d) => { setTohumT(d); setHata(''); }} />
          <div className="field"><span className="lbl">Tohumlama yöntemi</span><Segmented big label="Tohumlama yöntemi" value={tYontem} onChange={(v) => { setTYontem(v); setTBoga(''); }} options={[{ v: 'suni', l: 'Suni tohumlama' }, { v: 'dogal', l: 'Boğa (doğal)' }]} /></div>
          {tYontem === 'suni' ? <MetinAlani etiket="Sperma / boğa adı (isteğe bağlı)" deger={tBoga} onChange={setTBoga} yerTutucu="Mogul (7HO2211)" />
            : <BogaSecici deger={tBoga} onChange={setTBoga} />}
          <Note icon={Baby}>Tahmini doğum: <b>{fmtD(addDays(tohumT, S.gebelik))}</b></Note>
        </div>}
        {olay === 'dogum' && dogumAc && <>
          <Note icon={Info}>Doğum; ikiz/üçüz yavru, ölü doğum, anne kaybı ve "henüz doğmadı" ertelemesiyle birlikte doğum ekranından kaydedilir.</Note>
          <button className="btn primary block" onClick={() => { kapat(); dogumAc(); }}><Baby aria-hidden />Doğum ekranını aç</button>
        </>}
        {olay === 'dogum' && !dogumAc && <>
          <Note icon={Info}>Doğumla birlikte inek "Sağmal" olur ve yeni laktasyon başlar.</Note>
          <Anahtar etiket="Ardından buzağıyı kaydet" acik={buzagi} onChange={setBuzagi} />
        </>}
        {olay === 'kuruya_cikarma' && <Note icon={Info}>İnek "Kuru" olarak işaretlenir; süt hesabından çıkar.</Note>}
        <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onChange={setNot} cokSatir />
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        {!(olay === 'dogum' && dogumAc) && <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>}
      </div>
    </BottomSheet>
  );
}

/* ---------- Tedavi / ilaç ---------- */
export function TedaviFormu({ a, kapat }: { a: Hayvan; kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const [maliyet, setMaliyet] = useState('');
  const { toast } = useApp();
  const [ilac, setIlac] = useState('');
  const [bas, setBas] = useState(today());
  const [gun, setGun] = useState('1');
  const [sutG, setSutG] = useState('');
  const [etG, setEtG] = useState('');
  const [not, setNot] = useState('');
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [k, setK] = useState(false);
  const g = Math.max(1, Math.round(sayi(gun, 1))), sg = Math.round(sayi(sutG)), eg = Math.round(sayi(etG));
  const bitis = addDays(bas, g - 1);
  const sutBitis = sg > 0 ? addDays(bitis, sg) : undefined, etBitis = eg > 0 ? addDays(bitis, eg) : undefined;
  const kaydet = async () => {
    const h: Record<string, string> = {};
    if (!ilac.trim()) h.ilac = 'İlaç veya tedavi adını girin.';
    if (Number.isNaN(sayi(gun, 1)) || g > 120) h.gun = 'Gün sayısını kontrol edin.';
    if (Number.isNaN(sg) || sg > 120) h.sut = 'Bekleme süresini gün olarak girin.';
    if (Number.isNaN(eg) || eg > 400) h.et = 'Bekleme süresini gün olarak girin.';
    const m = maliyet.trim() ? sayi(maliyet) : undefined;
    if (m !== undefined && (Number.isNaN(m) || m <= 0)) h.maliyet = 'Masrafı TL olarak girin.';
    setHatalar(h);
    if (Object.keys(h).length) return;
    setK(true);
    const e = await y.tedaviEkle(a.id, { ilac, baslangic: bas, bitis, sutBitis, etBitis, notlar: not, maliyet: maliyet.trim() ? sayi(maliyet) : undefined });
    setK(false);
    if (e) { setHatalar({ genel: e }); return; }
    toast('Tedavi kaydedildi');
    kapat();
  };
  return (
    <BottomSheet open title={`${hayvanAdi(a)} • Tedavi / ilaç`} onClose={kapat}>
      <div className="form">
        <MetinAlani etiket="İlaç / tedavi" deger={ilac} onChange={setIlac} hata={hatalar.ilac} yerTutucu="Mastitis tüpü" otomatikOdak
          liste={['Mastitis tüpü', 'Antibiyotik (enjeksiyon)', 'Ağrı kesici', 'Parazit ilacı', 'Vitamin', 'Aşı', 'Kuru dönem tüpü']} />
        <div className="grid2">
          <TarihAlani etiket="Başlangıç" deger={bas} onChange={setBas} />
          <SayiAlani etiket="Kaç gün sürecek" birim="gün" deger={gun} onChange={setGun} hata={hatalar.gun} />
        </div>
        <div className="grid2">
          <SayiAlani etiket="Süt bekleme" birim="gün" deger={sutG} onChange={setSutG} hata={hatalar.sut} ipucu="İlacın prospektüsünde yazar" />
          <SayiAlani etiket="Et bekleme" birim="gün" deger={etG} onChange={setEtG} hata={hatalar.et} />
        </div>
        <div className="ozet">
          <div><span>Tedavi bitişi</span><b>{fmtD(bitis)}</b></div>
          <div><span>Süt tanka katılabilir</span><b>{sutBitis ? fmtD(addDays(sutBitis, 1)) : 'Bekleme yok'}</b></div>
          {etBitis && <div><span>Kesime uygun</span><b>{fmtD(addDays(etBitis, 1))}</b></div>}
        </div>
        {veri.isletme.rol !== 'personel' && <SayiAlani etiket="Masraf (isteğe bağlı)" birim="₺" deger={maliyet} onChange={setMaliyet} hata={hatalar.maliyet} yerTutucu="650" ipucu="İlaç ve veteriner ücreti; gelir-gidere veteriner/ilaç gideri olarak yazılır." />}
        {sutBitis && <Note ton="warn" icon={Info}>{fmtD(sutBitis)} tarihine kadar bu ineğin sütü tanka katılmaz; süt ekranında uyarı çıkar.</Note>}
        <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onChange={setNot} cokSatir />
        {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/* ---------- Çıkış (satış / kesim / ölüm) ---------- */
/** silAc (Sürüm 4.44): yanlış girilmiş hayvanı kalıcı silme bu pencerenin en altından açılır (sahip ve yönetici) */
export function CikisFormu({ a, kapat, silAc }: { a: Hayvan; kapat: () => void; silAc?: () => void }) {
  const { veri, yaz: y } = useVeri();
  const [tutar, setTutar] = useState('');
  const { toast } = useApp();
  const [yasam, setYasam] = useState<Exclude<YasamDurumu, 'Aktif'>>('Satıldı');
  const [tarih, setTarih] = useState(today());
  const [neden, setNeden] = useState('');
  const [not, setNot] = useState('');
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const etBekleme = !!a.bekleme?.et && a.bekleme.et >= tarih && yasam !== 'Öldü';
  const nedenler = yasam === 'Satıldı' ? ['Verim düşüklüğü', 'Besi sonu', 'Damızlık satışı', 'Yaşlılık'] : yasam === 'Kesildi' ? ['Besi sonu', 'Verim düşüklüğü', 'Hastalık', 'Kısırlık'] : ['Hastalık', 'Doğum komplikasyonu', 'Kaza', 'Bilinmiyor'];
  const kaydet = async () => {
    const t = yasam !== 'Öldü' && tutar.trim() ? sayi(tutar) : undefined;
    if (t !== undefined && (Number.isNaN(t) || t <= 0)) { setHata('Tutarı TL olarak girin (ör. 60000).'); return; }
    setK(true);
    const e = await y.hayvanCikis(a.id, { yasam, tarih, neden, not, tutar: t });
    setK(false);
    if (e) { setHata(e); return; }
    toast(`${hayvanAdi(a)} arşive alındı (${yasam.toLocaleLowerCase('tr-TR')})`);
    kapat();
  };
  return (
    <BottomSheet open title={`${hayvanAdi(a)} • Çıkış`} onClose={kapat}>
      <div className="form">
        <Segmented big label="Çıkış türü" value={yasam} onChange={setYasam} options={[{ v: 'Satıldı', l: 'Satıldı' }, { v: 'Kesildi', l: 'Kesildi' }, { v: 'Öldü', l: 'Öldü' }]} />
        <TarihAlani etiket="Tarih" deger={tarih} onChange={setTarih} min={a.dob} />
        {yasam !== 'Öldü' && veri.isletme.rol !== 'personel' && <SayiAlani etiket={yasam === 'Satıldı' ? 'Satış tutarı (isteğe bağlı)' : 'Kesim geliri (isteğe bağlı)'} birim="₺" deger={tutar} onChange={setTutar} yerTutucu="60000" ipucu="Gelir-gidere gelir olarak yazılır." />}
        <MetinAlani etiket="Neden (isteğe bağlı)" deger={neden} onChange={setNeden} liste={nedenler} />
        <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onChange={setNot} cokSatir yerTutucu={yasam === 'Satıldı' ? 'Alıcı, fiyat…' : undefined} />
        {etBekleme && <Note ton="danger" icon={CircleAlert}>Bu hayvan {fmtD(a.bekleme!.et!)} tarihine kadar et bekleme süresinde ({a.bekleme!.ilac}). Kesim veya satış için uygun değil.</Note>}
        <Note icon={Info}>Hayvan silinmez, arşive taşınır; geçmiş kayıtları ve raporlardaki yeri korunur. Yanlışlıkla yaptıysanız arşivden geri alabilirsiniz.</Note>
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <button className="btn danger block" onClick={kaydet} disabled={k}><LogOut aria-hidden />{k ? 'Kaydediliyor…' : `${yasam} olarak kaydet`}</button>
        {silAc && veri.isletme.rol !== 'personel' && <div className="hayvan-sil-bag">
          <span className="muted">Hayvan yanlışlıkla veya iki kez mi girildi?</span>
          <button type="button" className="linkbtn tehlike" onClick={silAc}><Trash2 aria-hidden />Kalıcı olarak sil</button>
        </div>}
      </div>
    </BottomSheet>
  );
}

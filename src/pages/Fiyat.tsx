import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fiyatBolgesi } from '../domain/bolge';
import { Check, CircleAlert, Plus, Tag } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { FIYAT_KALEMLERI, fiyatOzet } from '../domain/fiyat';
import { diffDays, fmtD, fmtDs, nf, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { Alan, MetinAlani, SayiAlani, TarihAlani, sayi } from '../components/form';
import { Card, Note } from '../components/ui';
import { SayfaBanner } from '../components/Foto';
import type { FiyatKod } from '../domain/types';

/** Fiyat listesi: süt, yemler ve dana bıçak fiyatlarının güncel değeri ve geçmişi */
export function Fiyat() {
  const { veri } = useVeri();
  const [sp, setSp] = useSearchParams();
  const yonetici = veri.isletme.rol !== 'personel';
  const [form, setForm] = useState<FiyatKod | '' | null>(null);
  const T = today();

  useEffect(() => {
    const k = sp.get('ekle');
    if (k !== null) { if (yonetici) setForm((FIYAT_KALEMLERI.some((x) => x.kod === k) ? k : '') as FiyatKod | ''); setSp({}, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  const bolge = fiyatBolgesi(veri.isletme.konum, veri.isletme.ayar.ukonBolge);
  return (
    <>
      <SayfaBanner foto="fiyat" baslik="Fiyat listesi" alt="Süt, yem ve dana bıçak fiyatları">
        {yonetici && <button className="btn primary sm" onClick={() => setForm('')}><Plus aria-hidden />Fiyat gir</button>}</SayfaBanner>
      <div className="fiyat-izgara">
        {FIYAT_KALEMLERI.map((k) => {
          const o = fiyatOzet(veri.fiyatlar[k.kod], T);
          const gecmis = [...veri.fiyatlar[k.kod]].filter((e) => e.d <= T).reverse().slice(0, 5);
          return (
            <Card key={k.kod} title={k.ad} icon={Tag} right={yonetici ? <button className="linkbtn" onClick={() => setForm(k.kod)}>Yeni fiyat</button> : undefined}>
              {o ? <>
                <div className="tank-buyuk num">₺{nf(o.fiyat, 2)} <small className="muted" style={{ fontSize: 16 }}>{k.birim}{k.torbaKg ? ` • ${k.torbaKg} kg torba` : ''}</small></div>
                <div className="muted">{fmtD(o.tarih)} tarihinden beri{o.degisim ? <> • öncekine göre <b className="num">{o.degisim > 0 ? '+' : '−'}%{nf(Math.abs(o.degisim), 1)}</b></> : ''}</div>
                {k.kaynak && <div className="muted">{k.kaynak}</div>}
                {k.kod === 'dana' && <>
                  <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>Kombina ve kesimhane bıçak (karkas) fiyatıdır; peşin, %2 fire hariç. Canlı hayvan kg fiyatı değildir. UKON'un haftalık tablosundan her gün kendiliğinden kontrol edilir.</p>
                  <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}><b>Bölge: {bolge.bolge}</b> {bolge.konumdan ? `(işletme konumunuz: ${veri.isletme.konum?.il})` : <>– işletme konumu girilmediği için varsayılan. {yonetici && <Link to="/ayarlar?isletme=1">Konum gir</Link>}</>}</p>
                  {diffDays(o.tarih, T) > 10 && <Note ton="warn" icon={CircleAlert}>Son alınan veri: {fmtDs(o.tarih)}. UKON'da daha yeni tablo bulunamadı.</Note>}
                </>}
                {gecmis.length > 1 && <div className="glist" style={{ marginTop: 8 }}>
                  {gecmis.map((e) => (
                    <div key={e.d.getTime()} className="grow statik"><span className="g1"><b className="num">{fmtDs(e.d)}</b><small>{e.d.getFullYear()}</small></span>
                      <span className="g2"><small>{e.not ?? ''}</small></span><span className="g3 num" style={{ color: 'inherit' }}>₺{nf(e.p, 2)}</span><span /></div>
                  ))}
                </div>}
              </> : <span className="muted">Henüz fiyat girilmedi.</span>}
            </Card>
          );
        })}
      </div>
      {form !== null && <FiyatFormu kod0={form || undefined} kapat={() => setForm(null)} />}
    </>
  );
}

export function FiyatFormu({ kod0, kapat }: { kod0?: FiyatKod; kapat: () => void }) {
  const { veri, yaz: w } = useVeri();
  const { toast } = useApp();
  const [kod, setKod] = useState<FiyatKod>(kod0 ?? 'sut');
  const kalem = FIYAT_KALEMLERI.find((k) => k.kod === kod)!;
  const [tarih, setTarih] = useState(today());
  const [fiyat, setFiyat] = useState('');
  const [not, setNot] = useState('');
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const o = fiyatOzet(veri.fiyatlar[kod], today());
  const f = sayi(fiyat, NaN);
  const fark = o && f > 0 ? ((f - o.fiyat) / o.fiyat) * 100 : 0;

  const kaydet = async () => {
    if (Number.isNaN(f) || f <= 0) { setHata('Fiyatı girin.'); return; }
    if (kalem.birim === '₺/kg' && f > 2000) { setHata('Fiyat ₺/kg olarak girilmeli.'); return; }
    if (kalem.birim === '₺/torba' && f > 20000) { setHata('Torba fiyatı çok yüksek görünüyor.'); return; }
    setK(true);
    const e = await w.fiyatGir({ kod, fiyat: f, tarih, not });
    setK(false);
    if (e) { setHata(e); return; }
    toast(`${kalem.ad} fiyatı ₺${nf(f, 2)} olarak kaydedildi`);
    kapat();
  };
  return (
    <BottomSheet open title="Fiyat gir" onClose={kapat}>
      <div className="form">
        <Alan etiket="Ürün" id="fiyat-urun">
          <select id="fiyat-urun" className="inp" value={kod} onChange={(e) => { setKod(e.target.value as FiyatKod); setHata(''); }}>
            {FIYAT_KALEMLERI.map((x) => <option key={x.kod} value={x.kod}>{x.ad} ({x.birim})</option>)}
          </select>
        </Alan>
        {o && <div className="ozet num"><div><span>Şu anki fiyat ({fmtDs(o.tarih)})</span><b>₺{nf(o.fiyat, 2)}</b></div></div>}
        <SayiAlani etiket="Yeni fiyat" birim={kalem.birim} deger={fiyat} onChange={(v) => { setFiyat(v); setHata(''); }} hata={hata} otomatikOdak
          ipucu={kalem.torbaKg ? `${kalem.torbaKg} kg'lık torba fiyatı` : undefined} />
        <TarihAlani etiket="Geçerlilik tarihi" deger={tarih} onChange={setTarih} max={null} ipucu="Bu tarihten sonraki teslimat ve alımlarda bu fiyat önerilir." />
        {Math.abs(fark) >= 20 && <Note ton="warn" icon={CircleAlert}>Yeni fiyat şu ankinden %{nf(Math.abs(fark), 0)} {fark > 0 ? 'yüksek' : 'düşük'}. Doğru girdiğinizden emin olun.</Note>}
        <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onChange={setNot} yerTutucu="Ör. kooperatif duyurusu" />
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

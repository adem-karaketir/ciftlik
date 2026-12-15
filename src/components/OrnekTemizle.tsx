/**
 * Örnek verileri temizle (Sürüm 3.52; Bölüm 19.2, 40.2): yalnız işletme sahibi, yalnız gerçek hesapta.
 * Önce silinecek kayıt sayıları gösterilir; "SİL" yazılınca veritabanındaki ornek_veri_temizle işlemi çalışır.
 */
import { useEffect, useState } from 'react';
import { CircleAlert, Eraser, FileSpreadsheet, ShieldCheck, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useVeri } from '../data/VeriContext';
import { useApp } from '../state/AppContext';
import { nf } from '../lib/format';
import { BottomSheet } from './BottomSheet';
import { Card, Note, Segmented } from './ui';
import { MetinAlani } from './form';

type Kapsam = 'ornek' | 'hepsi';
export const TEMIZLE_AD: [string, string][] = [
  ['hayvan', 'Hayvan'], ['sut_gunu', 'Günlük süt kaydı'], ['inek_sut', 'İnek süt ölçümü'], ['teslimat', 'Süt teslimatı'], ['cari', 'Kooperatif cari hareketi'],
  ['yem', 'Yem kartı'], ['yem_hareket', 'Yem alımı / stok hareketi'], ['rasyon', 'Rasyon'], ['ureme', 'Üreme / doğum kaydı'], ['tedavi', 'Tedavi kaydı'],
  ['asi', 'Aşı kaydı'], ['gelir_gider', 'Gelir-gider kaydı'], ['gorev', 'Görev'], ['fiyat', 'Örnek fiyat kaydı'],
];
const KALAN = 'İşletme adı ve konumu, kullanıcılar ve personel hesapları, ayarlar (süt/yem takip yöntemi, tank kapasitesi, üreme süreleri), aşı listesi ve sizin girdiğiniz fiyatlar silinmez.';

/** Hata yazısı: dosya çalıştırılmamışsa ne yapılacağı söylenir */
export const temizleHata = (m: string) =>
  /ornek_veri_temizle|PGRST202|does not exist|schema cache/i.test(m) ? 'Bu işlem için önce Supabase\'te 20261223000001_ornek_temizle.sql dosyası çalıştırılmalı.' : m;

export function OrnekTemizleKarti() {
  const { veri, yenile } = useVeri();
  const [acik, setAcik] = useState(false);
  if (veri.kaynak !== 'supabase' || veri.isletme.rol !== 'sahip') return null;
  const ornekVar = veri.hayvanlar.some((a) => a.isDemo) || veri.koop.some((h) => h.isDemo);
  // Sürüm 4.40: örnek kayıt kalmamış ve sürüsü oturmuş (10'dan çok hayvan) işletmede kart hiç gösterilmez
  if (!ornekVar && veri.hayvanlar.length > 10) return null;
  return (
    <Card title="Örnek verileri temizle" icon={Eraser}>
      <p className="muted" style={{ marginTop: 0 }}>Gerçek kayıtlara başlamadan önce örnek hayvanları, süt, yem ve cari kayıtlarını silin. İsterseniz denerken girdiğiniz kayıtları da silip sıfırdan başlayabilirsiniz.</p>
      {ornekVar && <Note icon={CircleAlert} ton="warn">İşletmenizde örnek kayıtlar var.</Note>}
      <button className="btn block" style={{ color: 'var(--danger)' }} onClick={() => setAcik(true)}><Trash2 aria-hidden />Verileri temizle…</button>
      {acik && <TemizleFormu kapat={() => setAcik(false)} bitti={() => { setAcik(false); yenile(); }} />}
    </Card>
  );
}

function TemizleFormu({ kapat, bitti }: { kapat: () => void; bitti: () => void }) {
  const { veri } = useVeri();
  const app = useApp();
  const nav = useNavigate();
  const [kapsam, setKapsam] = useState<Kapsam>('ornek');
  const [sayi, setSayi] = useState<Record<string, number> | null>(null);
  const [hata, setHata] = useState('');
  const [onay, setOnay] = useState('');
  const [calisiyor, setCalisiyor] = useState(false);
  const cagir = (uygula: boolean) => supabase!.rpc('ornek_veri_temizle', { p_farm: veri.isletme.id, p_hepsi: kapsam === 'hepsi', p_uygula: uygula });

  useEffect(() => {
    let iptal = false;
    setSayi(null); setHata(''); setOnay('');
    cagir(false).then(({ data, error }) => { if (iptal) return; if (error) setHata(temizleHata(error.message)); else setSayi(data as Record<string, number>); });
    return () => { iptal = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kapsam]);

  const satirlar = sayi ? TEMIZLE_AD.filter(([k]) => (sayi[k] ?? 0) > 0) : [];
  const toplam = satirlar.reduce((t, [k]) => t + (sayi?.[k] ?? 0), 0);
  // "sil", "SİL" ve "SIL" kabul edilir (telefon klavyesine göre İ/I farkı).
  // Sürüm 4.40: "Bütün kayıtlar" silinirken işletme adının yazılması istenir (yanlışlıkla sürü silinmesin)
  const buyuk = (x: string) => x.trim().replace(/\s+/g, ' ').toLocaleUpperCase('tr-TR').replace(/İ/g, 'I');
  const onayMetni = kapsam === 'hepsi' && veri.isletme.ad.trim() ? veri.isletme.ad.trim() : 'SİL';
  const onayli = buyuk(onay) === buyuk(onayMetni);
  const sil = async () => {
    if (!onayli || !toplam) return;
    setCalisiyor(true);
    const { error } = await cagir(true);
    setCalisiyor(false);
    if (error) { setHata(temizleHata(error.message)); return; }
    app.toast(kapsam === 'hepsi' ? `Bütün kayıtlar silindi (${nf(toplam)} kayıt). Gerçek kayıtlarınızı girmeye başlayabilirsiniz.` : `Örnek veriler silindi (${nf(toplam)} kayıt).`);
    bitti();
  };

  return (
    <BottomSheet open title="Verileri temizle" onClose={kapat}>
      <div className="form">
        <Segmented label="Ne silinsin?" big value={kapsam} onChange={setKapsam} options={[{ v: 'ornek', l: 'Yalnız örnek veriler' }, { v: 'hepsi', l: 'Bütün kayıtlar' }]} />
        <p className="muted" style={{ margin: 0 }}>{kapsam === 'ornek'
          ? 'Uygulamayla gelen örnek kayıtlar ve örnek hayvanlara / yemlere bağlı kayıtlar silinir. Sizin girdiğiniz diğer kayıtlar kalır.'
          : 'Denerken sizin girdikleriniz dahil işletmenin bütün hayvan, süt, yem, cari, sağlık, gelir-gider ve görev kayıtları silinir; işlem geçmişi de sıfırlanır. Sıfırdan başlamak için.'}</p>
        {hata && <Note ton="warn" icon={CircleAlert}>{hata}</Note>}
        {!sayi && !hata && <p className="muted">Kayıtlar sayılıyor…</p>}
        {sayi && (toplam ? <div>
          <b>Silinecek kayıtlar ({nf(toplam)}):</b>
          <ul className="temizle-liste">{satirlar.map(([k, ad]) => <li key={k}><span>{ad}</span><b className="num">{nf(sayi[k])}</b></li>)}</ul>
        </div> : <Note icon={ShieldCheck}>Silinecek kayıt yok.</Note>)}
        <Note icon={ShieldCheck}>{KALAN}</Note>
        {toplam > 0 && <>
          <Note ton="warn" icon={CircleAlert}>Bu işlem geri alınamaz. İsterseniz önce Raporlar'dan Excel yedeği alın.</Note>
          <button className="btn block" onClick={() => nav('/rapor')}><FileSpreadsheet aria-hidden />Önce Excel yedeği al (Raporlar)</button>
          <MetinAlani etiket={`Onaylamak için "${onayMetni}" yazın`} deger={onay} onChange={setOnay} yerTutucu={onayMetni} />
          <button className="btn block primary" style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }} disabled={!onayli || calisiyor} onClick={sil}>
            <Trash2 aria-hidden />{calisiyor ? 'Siliniyor…' : `${nf(toplam)} kaydı kalıcı olarak sil`}</button>
        </>}
        <button className="btn block" onClick={kapat}>Vazgeç</button>
      </div>
    </BottomSheet>
  );
}

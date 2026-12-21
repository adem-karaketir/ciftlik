/**
 * Hayvana özel rasyon (Bölüm 25.4; Sürüm 4.49). Yalnız Ayarlar › Gelişmiş ayarlar'da "Hayvan bazlı" yem takibi açıkken görünür
 * (varsayılan kapalı). Özel rasyonu olmayan hayvan grubunun rasyonunu yer ("grup varsayılanı"); sahip/yönetici hayvana
 * ayrı rasyon verebilir ya da grup rasyonuna döndürebilir. Yeni rasyon bugünden geçerlidir; geçmiş tüketim değişmez.
 * Sürüm 4.53: formda grup rasyonundaki gibi "Eldeki yemlerle rasyon öner" (stoktaki yemler, ihtiyaç kontrolü, "Önerilen rasyonu kullan");
 * sağmal inekte hedef süt ineğin kendi ölçülen ortalamasından (yoksa sürünün), stok günü sürünün geri kalanının tüketimiyle hesaplanır.
 */
import { useMemo, useState } from 'react';
import { Check, CircleAlert, Pencil, RotateCcw, Utensils } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { useApp } from '../state/AppContext';
import { grupTuketimi, hayvaninRasyonu } from '../domain/yemOzet';
import { yemGrubu } from '../domain/hayvan';
import { hayvanGunlukSut, suruInekBasiSut } from '../domain/inekSut';
import type { Hayvan } from '../domain/types';
import { kgS, tl } from '../lib/format';
import { BottomSheet } from './BottomSheet';
import { SayiAlani, sayi, yaz } from './form';
import { Badge, Card, Note } from './ui';
import { onayla } from './Onay';
import { EnUcuzRasyon } from './RasyonOneriKutusu';

export function HayvanRasyonKarti({ a }: { a: Hayvan }) {
  const { veri, yaz: w } = useVeri();
  const { toast } = useApp();
  const [acik, setAcik] = useState(false);
  if (veri.isletme.ayar.yemTakip !== 'hayvan' || a.yasam !== 'Aktif') return null;
  const yonetici = veri.isletme.rol !== 'personel';
  const r = hayvaninRasyonu(a, veri.rasyon, veri.hayvanRasyon);
  const Y = new Map(veri.yemler.map((y) => [y.id, y]));
  const kalemler = Object.entries(r.kalem).filter(([, kg]) => kg > 0);
  const kg = kalemler.reduce((t, [, x]) => t + x, 0);
  const para = kalemler.reduce((t, [id, x]) => t + x * (Y.get(id)?.ortKgFiyat ?? 0), 0);
  const grubaDon = async () => {
    if (!(await onayla(`Özel rasyon kaldırılsın, hayvan ${r.grup} grubunun rasyonuna dönsün mü? Bugünden geçerli olur.`, 'Evet, gruba dön'))) return;
    const e = await w.hayvanRasyonKaydet(a.id, {});
    toast(e ?? `Grup rasyonuna dönüldü (${r.grup})`);
  };
  return (
    <Card title="Yem (rasyon)" icon={Utensils} right={yonetici && <button className="btn sm" onClick={() => setAcik(true)}><Pencil aria-hidden />{r.ozel ? 'Düzenle' : 'Özel rasyon ver'}</button>}>
      <p style={{ margin: '0 0 8px' }}>{r.ozel ? <Badge ton="ok">Hayvana özel</Badge> : <Badge>Grup varsayılanı</Badge>}{' '}
        <span className="muted">{r.ozel ? 'Bu hayvan kendi rasyonunu yiyor.' : `${r.grup} grubunun rasyonunu yiyor.`}</span></p>
      {kalemler.length ? <>
        <div className="ozet num">
          {kalemler.map(([id, x]) => <div key={id}><span>{Y.get(id)?.ad ?? 'Silinmiş yem'}</span><b>{kgS(x)} kg</b></div>)}
          <div><span>Günde toplam</span><b>{kgS(kg)} kg</b></div>
          {yonetici && para > 0 && <div><span>Günlük yem maliyeti (tahmini)</span><b>{tl(para, 0)}</b></div>}
        </div>
      </> : <p className="muted" style={{ margin: 0 }}>{r.ozel ? 'Rasyon boş.' : `${r.grup} grubuna rasyon girilmemiş.`}</p>}
      {yonetici && r.ozel && <button className="btn sm" style={{ marginTop: 10 }} onClick={() => void grubaDon()}><RotateCcw aria-hidden />Grup rasyonuna dön</button>}
      {acik && <HayvanRasyonFormu a={a} kapat={() => setAcik(false)} />}
    </Card>
  );
}

function HayvanRasyonFormu({ a, kapat }: { a: Hayvan; kapat: () => void }) {
  const { veri, yaz: w } = useVeri();
  const { toast } = useApp();
  const r = hayvaninRasyonu(a, veri.rasyon, veri.hayvanRasyon);
  const [d, setD] = useState<Record<string, string>>(() => Object.fromEntries(veri.yemler.map((y) => [y.id, yaz(r.kalem[y.id] ?? null, 2)])));
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const kalem = Object.fromEntries(Object.entries(d).map(([id, v]) => [id, sayi(v, 0)]));
  const toplam = Object.values(kalem).reduce((t, x) => t + (Number.isNaN(x) ? 0 : x), 0);
  const maliyet = veri.yemler.reduce((t, y) => t + (kalem[y.id] || 0) * y.ortKgFiyat, 0);
  // Öneri için: sağmal inekte ineğin kendi ölçülen sütü (yoksa sürünün inek başı ortalaması) ve sürünün geri kalanının günlük tüketimi
  const oneri = useMemo(() => {
    const aktif = veri.hayvanlar.filter((h) => h.yasam === 'Aktif');
    const kendi = r.grup === 'Sağmal İnek' ? hayvanGunlukSut(veri.inekSut, a.id) : null;
    const inekSut = r.grup === 'Sağmal İnek' ? kendi ?? suruInekBasiSut(veri.sut, aktif.filter((h) => yemGrubu(h) === 'Sağmal İnek').length) : undefined;
    const { gunluk } = grupTuketimi(veri.hayvanlar, veri.rasyon, veri.hayvanRasyon);
    const diger = Object.fromEntries(Object.entries(gunluk).map(([id, kg]) => [id, Math.max(0, kg - (r.kalem[id] ?? 0))]));
    return { inekSut, kendi: kendi != null, diger };
  }, [veri.hayvanlar, veri.inekSut, veri.sut, veri.rasyon, veri.hayvanRasyon, a.id, r.grup, r.kalem]);
  const aktar = (k: Record<string, number>) => { setD(Object.fromEntries(veri.yemler.map((y) => [y.id, yaz(k[y.id] ?? null, 2)]))); setHata(''); };
  const kaydetKalem = async (k: Record<string, number>, mesaj: string) => {
    const e = await w.hayvanRasyonKaydet(a.id, k);
    if (e) { setHata(e); return; }
    toast(mesaj);
    kapat();
  };
  const kaydet = async () => {
    if (Object.values(kalem).some((x) => Number.isNaN(x) || x < 0)) { setHata('Miktarları geçerli sayı olarak girin.'); return; }
    if (Object.values(kalem).some((x) => x > 80)) { setHata('Bir yem için günlük 80 kg üzeri girilemez.'); return; }
    if (!(toplam > 0)) { setHata('En az bir yemin miktarını girin. Grubun rasyonuna dönmek için kartta "Grup rasyonuna dön"e basın.'); return; }
    setK(true);
    await kaydetKalem(kalem, 'Hayvana özel rasyon kaydedildi (bugünden geçerli)');
    setK(false);
  };
  return (
    <BottomSheet open title={`${a.isim || a.kupe} • özel rasyon`} onClose={kapat}>
      <div className="form">
        <span className="muted">Bu hayvanın günde yediği miktarı girin (kg). {r.ozel ? '' : `Başlangıç olarak ${r.grup} grubunun rasyonu yazıldı; istediğiniz gibi değiştirin.`} Kullanılmayan yemleri boş bırakın.</span>
        {veri.yemler.length === 0 && <Note ton="warn" icon={CircleAlert}>Önce Yem sayfasından kullandığınız yemleri ekleyin.</Note>}
        {veri.yemler.length > 0 && <EnUcuzRasyon grup={r.grup} adet={1} inekSut={oneri.inekSut} acik0={false} mevcut={maliyet} aktar={aktar}
          hayvan={{ sutKendi: oneri.kendi }} digerTuketim={oneri.diger}
          kullan={(k) => kaydetKalem(k, 'Önerilen rasyon bu hayvana kaydedildi (bugünden geçerli)')} />}
        {veri.yemler.map((y, i) => (
          <SayiAlani key={y.id} etiket={y.ad} birim="kg/gün" deger={d[y.id] ?? ''} onChange={(v) => { setD({ ...d, [y.id]: v }); setHata(''); }} otomatikOdak={i === 0} yerTutucu="" />
        ))}
        <div className="ozet num" aria-live="polite">
          <div><span>Günlük toplam</span><b>{kgS(toplam)} kg</b></div>
          {veri.isletme.rol !== 'personel' && maliyet > 0 && <div><span>Günlük maliyet</span><b>{tl(maliyet, 2)}</b></div>}
        </div>
        <span className="muted">Yeni rasyon bugünden itibaren geçerli olur; stok her gün bu rasyona göre düşer. Geçmiş günlerin tüketimi değişmez.</span>
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Rasyonu kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

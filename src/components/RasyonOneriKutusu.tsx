/**
 * Rasyon önerisi kutusu ve besin özetleri (Sürüm 3.69 / 4.50; Sürüm 4.53'te Yem sayfasından ortak bileşene taşındı).
 * Yem sayfasında grup rasyonu için, hayvan sayfasında hayvana özel rasyon (Bölüm 25.4) için aynı kutu kullanılır:
 * yalnız stoktaki yemler, en ucuz dengeli rasyon, sade ihtiyaç kontrolü, stok günü ve "Önerilen rasyonu kullan".
 */
import { useEffect, useState } from 'react';
import { Calculator, Check, CircleAlert, Pencil } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { besinDegeri, HEDEF, rasyonBesin, type Durum, type RasyonBesin } from '../domain/besin';
import { enUcuzRasyon, IHTIYAC_AD, IHTIYAC_ONERI, SINIR_MESAJ, type OptimSonuc } from '../domain/rasyonOptim';
import type { YemGrubu } from '../domain/hayvan';
import { kgS, nf, sutYaz, tl } from '../lib/format';
import { Anahtar, SayiAlani, sayi, yaz } from './form';
import { Note } from './ui';

const f1 = (n: number, k = 1) => nf(n, k);

/** Rasyon kutusunda tek satır besin özeti */
/** yalnizUyari: yalnız hedefin dışındaki değerler (hepsi yeterliyse tek kelime) */
export function BesinSatiri({ b, yalnizUyari }: { b: RasyonBesin; yalnizUyari?: boolean }) {
  if (!(b.kmKg > 0)) return null;
  const d = b.durum;
  if (yalnizUyari) {
    if (!d) return null;
    const U = ([['Kuru madde', d.km], ['Enerji', d.nel], ['Protein', d.hp], ['Lif', d.ndf]] as [string, Durum][]).filter(([, x]) => x !== 'uygun');
    return <small className="besin-satir">{U.length ? U.map(([ad, x]) => <span key={ad} className={'bs d-' + x}>{ad} <b>{x === 'az' ? 'az' : 'fazla'}</b></span>) : <span className="bs d-uygun">Besin değerleri yeterli</span>}</small>;
  }
  const n = (x?: Durum) => (x ? ` d-${x}` : '');
  return (
    <small className="besin-satir num" aria-label={`Kuru madde ${f1(b.kmKg)} kilogram, enerji ${f1(b.nelYog, 1)} megajul, protein yüzde ${f1(b.hpYuzde)}`}>
      <span className={'bs' + n(d?.km)}>KM <b>{f1(b.kmKg)} kg</b></span>
      <span className={'bs' + n(d?.nel)}>Enerji <b>{f1(b.nelYog)} MJ/kg</b></span>
      <span className={'bs' + n(d?.hp)}>HP <b>%{f1(b.hpYuzde)}</b></span>
      <span className={'bs' + n(d?.ndf)}>Lif <b>%{nf(b.ndfYuzde, 0)}</b></span>
      {b.sut && <span className="bs sut">≈ <b>{sutYaz(Math.round(Math.min(b.sut.enerji, b.sut.protein)))}</b> süte yeter</span>}
    </small>
  );
}

/**
 * Rasyon önerisinde ihtiyaç kontrolü (Sürüm 4.50): teknik kısaltma yerine sade adlar, ihtiyacın ne kadarının karşılandığını
 * gösteren çubuk ve "Yeterli / Az / Fazla" durumu. Sayısal ayrıntı küçük yazıyla altta kalır.
 */
export function IhtiyacKontrol({ b, grup }: { b: RasyonBesin; grup: YemGrubu }) {
  if (!b.durum) return <BesinSatiri b={b} />;
  const h = HEDEF[grup], ih = b.ihtiyac;
  const oran = (v: number, alt: number) => (alt > 0 ? v / alt : 1);
  const S: { ad: string; acik: string; d: Durum; o: number; detay: string }[] = [
    { ad: 'Doyurma', acik: 'kuru madde', d: b.durum.km, o: oran(b.kmKg, (ih?.km ?? h.km)[0]), detay: `${f1(b.kmKg)} kg kuru madde` },
    { ad: 'Enerji', acik: ih ? `${nf(ih.sutKg, 0)} L süt için` : 'büyüme ve bakım için', d: b.durum.nel, o: ih ? oran(b.nelMJ, ih.nel) : oran(b.nelYog, h.nel[0]), detay: ih ? `${nf(b.nelMJ, 0)} / ${nf(ih.nel, 0)} MJ` : `${f1(b.nelYog)} MJ/kg` },
    { ad: 'Protein', acik: ih ? `${nf(ih.sutKg, 0)} L süt için` : 'gelişme için', d: b.durum.hp, o: ih ? oran(b.hpG, ih.hp) : oran(b.hpYuzde, h.hp[0]), detay: ih ? `${nf(b.hpG, 0)} / ${nf(ih.hp, 0)} g` : `%${f1(b.hpYuzde)}` },
    { ad: 'Kaba yem', acik: 'işkembe sağlığı', d: b.durum.kaba, o: oran(b.kabaPay * 100, h.kaba[0]), detay: `%${nf(b.kabaPay * 100, 0)} kaba` },
    // Sürüm 4.57: lif (NDF) ve mineral (kalsiyum, fosfor)
    { ad: 'Lif', acik: 'NDF, geviş ve süt yağı', d: b.durum.ndf, o: oran(b.ndfYuzde, h.ndf[0]), detay: `%${nf(b.ndfYuzde, 0)} NDF` },
  ];
  const M = b.mineral, md = M.durum;
  if (md) { const tekOran = md.ca === 'uygun' && md.p === 'uygun' && md.oran !== 'uygun';
    S.push({ ad: 'Mineral', acik: 'kalsiyum ve fosfor', d: md.ca === 'az' || md.p === 'az' ? 'az' : md.ca === 'fazla' || md.p === 'fazla' ? 'fazla' : md.oran,
      o: Math.min(oran(M.ca, h.ca[0]), oran(M.p, h.p[0])), detay: tekOran && M.oran != null ? `Ca/P oranı ${nf(M.oran, 1)}` : `Ca %${nf(M.ca, 2)} • P %${nf(M.p, 2)}` }); }
  const AD: Record<Durum, string> = { uygun: 'Yeterli', az: 'Az', fazla: 'Fazla' };
  return (
    <div className="ihtiyac" aria-label="İhtiyaç kontrolü">
      {S.map((x) => (
        <div key={x.ad} className={`ih d-${x.d}`}>
          <span className="ih-ik" aria-hidden>{x.d === 'uygun' ? <Check /> : <CircleAlert />}</span>
          <span className="ih-ad"><b>{x.ad}</b><small>{x.acik}</small></span>
          <span className="ih-cubuk" aria-hidden><i style={{ width: `${Math.min(100, Math.max(4, x.o * 100))}%` }} /></span>
          <span className="ih-sag"><b>{AD[x.d]}</b><small className="num">{x.detay}</small></span>
        </div>))}
      {(M.takviye.kirecG > 0 || M.takviye.dcpG > 0) && <small className="ih-min num" data-test="mineral-takviye">Kalsiyum/fosfor için baş başına günde <b>{[M.takviye.kirecG ? `${nf(M.takviye.kirecG, 0)} g mermer tozu` : '', M.takviye.dcpG ? `${nf(M.takviye.dcpG, 0)} g dikalsiyum fosfat` : ''].filter(Boolean).join(' + ')}</b> ekleyin (ya da bu kadar kalsiyum/fosfor veren mineral karışım).{M.bilinmeyen.length ? ' Mineral karışımınızın kalsiyum ve fosforu yem kartına girilmediği için hesaba katılmadı.' : ''}</small>}
      {b.sut && <small className="ih-sut num">Bu rasyon yaklaşık <b>{nf(Math.min(b.sut.enerji, b.sut.protein), 0)} L</b> süte yeter.</small>}
    </div>
  );
}

/**
 * En ucuz dengeli rasyon önerisi (Sürüm 3.69; 4.50: yalnız stoktaki yemler seçeneği, fiyatı bilinmeyen yem tahmini fiyatla,
 * stok kaç gün yeter, "Önerilen rasyonu kullan" ile tek dokunuşta kaydetme).
 */
export function EnUcuzRasyon({ grup, adet, inekSut, acik0, mevcut, aktar, kullan, aktarAd = 'Bu rasyonu forma aktar', baslik = true, hayvan, digerTuketim }: { grup: YemGrubu; adet: number; inekSut?: number; acik0: boolean; mevcut: number; aktar: (k: Record<string, number>) => void;
  /** verilirse "Önerilen rasyonu kullan" düğmesi çıkar ve öneri doğrudan kaydedilir */ kullan?: (k: Record<string, number>) => Promise<void>; aktarAd?: string; /** iç başlık (öneri penceresinde pencere başlığı yeterli) */ baslik?: boolean;
  /** Sürüm 4.53: tek hayvana öneri – inekSut o ineğin kendi ortalaması (yoksa sürünün); metinler hayvana göre */ hayvan?: { sutKendi: boolean };
  /** Sürüm 4.53: aynı stoktan başka hayvanların günlük tüketimi (yem id → kg); stok günü ve 7 gün kuralı bununla hesaplanır */ digerTuketim?: Record<string, number> }) {
  const { veri } = useVeri();
  const sagmal = grup === 'Sağmal İnek';
  const [acik, setAcik] = useState(acik0);
  const [sut, setSut] = useState(yaz(inekSut ? Math.round(inekSut) : 25));
  const [s, setS] = useState<OptimSonuc | null>(null);
  const [aktarildi, setAktarildi] = useState(false);
  const stokVar = veri.yemler.some((y) => y.kg > 0);
  const [eldeki, setEldeki] = useState(stokVar);
  const [kayit, setKayit] = useState(false);
  const ad = (id: string) => veri.yemler.find((y) => y.id === id)?.ad ?? '';
  const sutKg = sayi(sut, NaN);
  const hesapla = (el = eldeki) => { setAktarildi(false); setS(enUcuzRasyon(veri.yemler, grup, sagmal ? sutKg : undefined, { eldeki: el, fiyatsizTahmin: true, basSayisi: adet, digerTuketim })); };
  // açılışta (ör. Enerji hesabından gelince) hemen hesapla
  useEffect(() => { if (acik0) hesapla(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const b = s?.durum === 'tamam' ? rasyonBesin(s.kalem, veri.yemler, grup, sagmal ? sutKg : undefined) : null;
  const fiyatsiz = s?.disarida.filter((x) => x.neden === 'fiyat') ?? [];
  const besinsiz = s?.disarida.filter((x) => x.neden === 'besin') ?? [];
  const stoksuz = s?.disarida.filter((x) => x.neden === 'stok') ?? [];
  if (!acik) return <button type="button" className="btn block optim-dug" onClick={() => { setAcik(true); hesapla(); }}><Calculator aria-hidden />Eldeki yemlerle rasyon öner</button>;
  return (
    <div className="optim">
      {baslik && <div className="optim-bas"><Calculator aria-hidden /><b>Rasyon önerisi (en ucuz dengeli)</b></div>}
      <small className="muted">{sagmal ? 'Hedef süt için' : hayvan ? 'Bu hayvanın' : 'Bu grubun'} ihtiyacını karşılayan en ucuz rasyon; yemlerinizin fiyatı ve besin değeriyle hesaplanır.{hayvan && !sagmal ? ` İhtiyaç ${grup.toLocaleLowerCase('tr-TR')} değerleriyle hesaplanır.` : ''}</small>
      {sagmal && <div className="optim-sut">
        <SayiAlani etiket={hayvan ? 'Hedef süt (bu inek)' : 'Hedef süt (inek başına)'} birim="L/gün" deger={sut} onChange={(v) => { setSut(v); setS(null); }}
          ipucu={inekSut ? `${hayvan?.sutKendi ? 'Bu ineğin ölçülen günlük ortalaması' : 'Sürünün son 7 gün ortalaması'}: ${nf(inekSut, 1)} L` : 'Süt kaydı olmadığı için 25 L önerildi.'} />
        <button type="button" className="btn primary" onClick={() => hesapla()} disabled={!(sutKg >= 5 && sutKg <= 60)}>Hesapla</button>
      </div>}
      {stokVar && <Anahtar etiket="Yalnız stokta olan yemler" acik={eldeki} onChange={(v) => { setEldeki(v); hesapla(v); }}
        alt={eldeki ? 'Deponuzda olan yem, saman, silaj… ile kurulur.' : 'Stokta olmayan ama listenizdeki yemler de kullanılabilir (almanız gerekir).'} />}
      {s?.durum === 'yem-yok' && <Note ton="warn" icon={CircleAlert}>{eldeki ? 'Stokta besin değeri bilinen yem yok. Yem alımlarını girin ya da "Yalnız stokta olan yemler"i kapatın.' : 'Besin değeri bilinen yem yok. Yem sayfasından kullandığınız yemleri ekleyin.'}</Note>}
      {s?.durum === 'sinir' && <Note ton="warn" icon={CircleAlert}>{SINIR_MESAJ}</Note>}
      {s?.durum === 'yok' && <Note ton="warn" icon={CircleAlert}>
        <b>Elinizdeki yemlerle {sagmal ? `${nf(sutKg, 0)} litre süt için ` : ''}dengeli rasyon kurulamıyor.</b>{' '}
        {s.eksik?.length ? <>Yetmeyen: <b>{s.eksik.map((k) => IHTIYAC_AD[k]).join(' veya ')}</b>. {IHTIYAC_ONERI[s.eksik[0]]}</>
          : grup === 'Buzağı' ? 'Buzağı için başlangıç yemi (buzağı yemi) gerekir; ekleyip alımını fiyatıyla girin.' : 'Daha çok yem çeşidi gerekiyor (kaba yem, enerji ve protein kaynağı).'}
        {sagmal && ' Daha düşük bir süt hedefi de deneyebilirsiniz.'}
        {eldeki && ' "Yalnız stokta olan yemler"i kapatıp listenizdeki diğer yemlerle de deneyebilirsiniz.'}
      </Note>}
      {s?.durum === 'tamam' && b && <>
        <div className="oneri-ozet num" role="status">
          <span className={b.durum && Object.values(b.durum).every((d) => d === 'uygun') ? 'oo-ok' : 'oo-warn'}>{b.durum && Object.values(b.durum).every((d) => d === 'uygun') ? <Check aria-hidden /> : <CircleAlert aria-hidden />}
            {b.durum && Object.values(b.durum).every((d) => d === 'uygun') ? 'İhtiyacı karşılıyor' : 'Kontrol edin'}</span>
          <span><b>{Object.keys(s.kalem).length}</b> yem</span>
          <span><b>{tl(s.tl, 0)}</b> /baş/gün</span>
          {mevcut > s.tl + 0.5 && <span className="pos">{adet > 1 ? 'sürüde ' : ''}günde <b>{tl((mevcut - s.tl) * Math.max(1, adet), 0)}</b> tasarruf</span>}
        </div>
        {s.kisaStok && <Note ton="warn" icon={CircleAlert}>{hayvan ? 'Sürünün tüketimiyle birlikte stoktaki yemler en az 7 gün yetecek şekilde kurulamadı' : 'Stoktaki yemlerle her yem en az 7 gün yetecek şekilde kurulamadı'}; kırmızı işaretli yemi yakında almanız gerekir.</Note>}
        <div className="glist">
          {Object.entries(s.kalem).map(([id, kg]) => { const y = veri.yemler.find((x) => x.id === id)!; const th = s.tahmini.includes(id);
            const sinif = besinDegeri(y)?.sinif;
            const gun = adet > 0 && y.kg > 0 ? Math.floor(y.kg / (kg * adet + (digerTuketim?.[id] ?? 0))) : null; return (
            <div key={id} className="grow statik"><span className="g1"><b>{sinif && <i className={`yem-tur ${sinif}`} aria-hidden />}{ad(id)}</b><small className="num">{sinif === 'kaba' ? 'kaba yem · ' : sinif === 'kesif' ? 'kesif yem · ' : ''}{th ? 'fiyatı yok (tahmini)' : `${tl(y.ortKgFiyat, 2)} / kg`}</small></span>
              <span className="g2 num"><b>{kgS(kg)} kg</b><small>{y.kg > 0 ? (gun != null ? <span className={gun < 7 ? 'neg' : undefined}>stok ~{nf(gun)} gün</span> : `stok ${kgS(y.kg)} kg`) : <span className="neg">stokta yok</span>}</small></span></div>); })}
        </div>
        <div className="ozet num">
          <div><span>Baş başına maliyet{s.tahmini.length ? ' (yaklaşık)' : ''}</span><b>{tl(s.tl, 2)} / gün</b></div>
          {adet > 0 && !hayvan && <div><span>Grubun günlük yemi ({adet} baş)</span><b>{kgS(Object.values(s.kalem).reduce((t, x) => t + x, 0) * adet)} kg</b></div>}
          {mevcut > 0 && <div><span>Şu anki rasyon</span><b>{tl(mevcut, 2)} / gün</b></div>}
          {mevcut > 0 && Math.abs(mevcut - s.tl) >= 0.5 && <div><span>{mevcut > s.tl ? 'Tasarruf' : 'Fark'}</span><b className={mevcut > s.tl ? 'pos' : undefined}>{tl(Math.abs(mevcut - s.tl), 2)} / gün</b></div>}
          {mevcut > s.tl + 0.5 && adet > 0 && <div><span>{hayvan ? 'Aylık' : `${adet} hayvanda aylık`}</span><b className="pos">{tl((mevcut - s.tl) * 30 * adet, 0)}</b></div>}
        </div>
        <IhtiyacKontrol b={b} grup={grup} />
        {mevcut > 0 && mevcut < s.tl - 0.5 && <small className="muted">Şu anki rasyonunuz daha ucuz ama ihtiyacı karşılamıyor olabilir; "Enerji hesabı"na bakın.</small>}
        {s.tahmini.length > 0 && <small className="muted">Fiyatı bilinmeyen {s.tahmini.map(ad).join(', ')} için aynı türdeki yemlerin ortalama fiyatı varsayıldı; alımını fiyatıyla girince maliyet kesinleşir.</small>}
        {kullan && <button type="button" className="btn block primary" disabled={kayit} onClick={async () => { setKayit(true); await kullan(s.kalem); setKayit(false); }}><Check aria-hidden />{kayit ? 'Kaydediliyor…' : 'Önerilen rasyonu kullan'}</button>}
        <button type="button" className="btn block" onClick={() => { aktar(s.kalem); setAktarildi(true); }}><Pencil aria-hidden />{aktarildi ? 'Forma aktarıldı – kaydetmeyi unutmayın' : aktarAd}</button>
      </>}
      {fiyatsiz.length > 0 && <small className="muted">Fiyatı olmadığı için hesaba katılmadı: {fiyatsiz.map((x) => ad(x.id)).join(', ')}.</small>}
      {besinsiz.length > 0 && <small className="muted">Besin değeri bilinmediği için katılmadı: {besinsiz.map((x) => ad(x.id)).join(', ')}.</small>}
      {stoksuz.length > 0 && <small className="muted">Stokta olmadığı için katılmadı: {stoksuz.map((x) => ad(x.id)).join(', ')}.</small>}
      <small className="muted">Mineral, tuz ve vitamin ayrıca verilir (kalsiyum/fosfor eksikse ne kadar verileceği yukarıda yazar). Hesap ortalama besin değerleriyle yapılır; rasyonu değiştirirken 7–10 günde yavaş yavaş geçin.</small>
    </div>
  );
}

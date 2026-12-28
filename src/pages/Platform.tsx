/**
 * Platform yönetimi (Bölüm 2.3; Sürüm 3.59; 3.64'ten beri yönetim panelinin "İşletmeler" bölümü): yalnız platform yöneticisi görür.
 * Tüm işletmelerin abonelik durumu; havale/EFT ödemesi gelince aboneliği açma, uzatma, paket değiştirme, iptal.
 * İşletmelerin kendi kayıtlarını (hayvan, süt, para) GÖRMEZ; yalnız sayıları ve abonelik bilgisi gelir.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { aramaEslesir } from '../domain/hayvan';
import { Check, ChevronRight, RefreshCw, Search, Store } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { supabase } from '../lib/supabase';
import { hataMesaji } from '../data/yaz';
import { fmtD, nf, today } from '../lib/format';
import { Badge, EmptyState, KV, Segmented, type Ton } from '../components/ui';
import { MetinAlani, SayiAlani, sayi, TarihAlani } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { bitiyorMu, DONEM_AD, DURUM_AD, donemSonu, KAYIT_DURUM_AD, uzatmaBaslangic, type AbonelikDurum, type Donem, type Paket } from '../domain/abonelik';

export interface PlatformIsletme {
  id: string; ad: string; il?: string; olusturma: Date; sahipAd?: string; sahipEposta?: string; hayvan: number; kullanici: number;
  planKod?: string; kayitDurum?: string; durum: AbonelikDurum; bitis?: Date; donem?: Donem; notlar?: string; sonGiris?: Date;
}
type Suzgec = 'hepsi' | 'beta' | 'deneme' | 'aktif' | 'ucretsiz' | 'bitiyor' | 'sona_erdi';
const DURUM_TON: Record<AbonelikDurum, Ton> = { beta: 'ok', deneme: 'info', aktif: 'ok', ucretsiz: 'ok', gecikmede: 'warn', sona_erdi: 'danger' };


/** Yönetim paneli > İşletmeler: tüm işletmeler, abonelik durumu, havale ödemesiyle açma/uzatma */
export function PlatformIsletmeler({ paketler }: { paketler: Paket[] }) {
  const app = useApp();
  const [L, setL] = useState<PlatformIsletme[] | null>(null);
  const [hata, setHata] = useState('');
  const [q, setQ] = useState('');
  const [s, setS] = useState<Suzgec>('hepsi');
  const [sec, setSec] = useState<PlatformIsletme | null>(null);
  const yukle = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('platform_isletmeler');
    if (error) { setHata(hataMesaji(error)); setL([]); return; }
    setHata('');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setL(((data ?? []) as any[]).map((r) => ({ id: r.farm_id, ad: r.ad, il: r.il ?? undefined, olusturma: new Date(r.olusturma), sahipAd: r.sahip_ad ?? undefined, sahipEposta: r.sahip_eposta ?? undefined,
      hayvan: Number(r.hayvan ?? 0), kullanici: Number(r.kullanici ?? 0), planKod: r.plan_kod ?? undefined, kayitDurum: r.kayit_durum ?? undefined, durum: r.durum ?? 'aktif',
      bitis: r.bitis ? new Date(r.bitis) : undefined, donem: r.donem ?? undefined, notlar: r.notlar ?? undefined, sonGiris: r.son_giris ? new Date(r.son_giris) : undefined })));
  }, []);
  useEffect(() => { void yukle(); }, [yukle]);
  const say = useMemo(() => {
    const A = L ?? [];
    return { hepsi: A.length, beta: A.filter((x) => x.durum === 'beta').length, deneme: A.filter((x) => x.durum === 'deneme').length, aktif: A.filter((x) => x.durum === 'aktif').length,
      ucretsiz: A.filter((x) => x.durum === 'ucretsiz').length, bitiyor: A.filter((x) => bitiyorMu(x)).length, sona_erdi: A.filter((x) => x.durum === 'sona_erdi').length };
  }, [L]);
  const G = (L ?? []).filter((x) => (s === 'hepsi' || (s === 'bitiyor' ? bitiyorMu(x) : x.durum === s))
    && aramaEslesir(q, x.ad, x.il, x.sahipAd, x.sahipEposta));
  const planAd = (k?: string) => paketler.find((p) => p.kod === k)?.ad ?? k ?? '—';

  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>İşletmeler</h1>
        <button className="icon-btn" aria-label="Yenile" onClick={() => { setL(null); void yukle(); }}><RefreshCw aria-hidden /></button></div>
      <p className="muted" style={{ marginTop: 0 }}>Tüm işletmelerin abonelik durumu. İşletmelerin kayıtlarını göremezsiniz; yalnız sayılar ve abonelik bilgisi gelir.</p>
      {hata && <EmptyState icon={Store} title="Liste alınamadı" text={hata} />}
      <label className="search" htmlFor="pq"><Search aria-hidden /><input id="pq" type="search" placeholder="İşletme, il, sahip veya e-posta" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" /></label>
      <div style={{ margin: '10px 0', overflowX: 'auto' }}>
        <Segmented label="Durum süzgeci" value={s} onChange={setS} options={[
          { v: 'hepsi', l: `Tümü (${say.hepsi})` }, ...(say.beta ? [{ v: 'beta' as const, l: `Beta (${say.beta})` }] : []), { v: 'deneme', l: `Deneme (${say.deneme})` }, { v: 'aktif', l: `Aktif (${say.aktif})` },
          ...(say.ucretsiz ? [{ v: 'ucretsiz' as const, l: `Ücretsiz (${say.ucretsiz})` }] : []), { v: 'bitiyor', l: `Bitiyor (${say.bitiyor})` }, { v: 'sona_erdi', l: `Salt okunur (${say.sona_erdi})` }]} />
      </div>
      {L == null ? <p className="muted">Yükleniyor…</p> : !G.length ? <EmptyState icon={Store} title="İşletme yok" /> : (
        <div className="card platform-liste">
          {G.map((x) => (
            <button key={x.id} className="platform-satir" onClick={() => setSec(x)}>
              <div style={{ minWidth: 0, flex: 1 }}>
                <b>{x.ad}</b>{x.il && <span className="muted"> • {x.il}</span>}
                <div className="muted">{x.sahipAd ?? '—'}{x.sahipEposta ? ` • ${x.sahipEposta}` : ''}</div>
                <div className="muted">{nf(x.hayvan)} hayvan • {nf(x.kullanici)} kullanıcı • {planAd(x.planKod)}{x.bitis && x.planKod !== 'kurucu' ? ` • bitiş ${fmtD(x.bitis)}` : ''}</div>
              </div>
              <Badge ton={x.planKod === 'kurucu' ? 'earth' : DURUM_TON[x.durum]}>{x.planKod === 'kurucu' ? 'Kurucu' : DURUM_AD[x.durum]}</Badge>
              <ChevronRight aria-hidden />
            </button>
          ))}
        </div>
      )}
      <BottomSheet open={!!sec} title={sec ? sec.ad : ''} onClose={() => setSec(null)}>
        {sec && <AbonelikFormu x={sec} paketler={paketler} kapat={(m) => { setSec(null); if (m) { app.toast(m); void yukle(); } }} />}
      </BottomSheet>
    </>
  );
}

function AbonelikFormu({ x, paketler, kapat }: { x: PlatformIsletme; paketler: Paket[]; kapat: (mesaj?: string) => void }) {
  const [plan, setPlan] = useState(x.planKod && x.planKod !== 'deneme' ? x.planKod : 'kucuk');
  const [durum, setDurum] = useState<'deneme' | 'aktif' | 'iptal'>(x.kayitDurum === 'iptal' ? 'iptal' : 'aktif');
  const [donem, setDonem] = useState<Donem>(x.donem ?? 'aylik');
  const bas = uzatmaBaslangic(x.bitis);
  const [bitis, setBitis] = useState<Date>(() => donemSonu(bas, x.donem ?? 'aylik'));
  const [tutar, setTutar] = useState('');
  const [islem, setIslem] = useState('Ödeme alındı (havale/EFT)');
  const [not, setNot] = useState(x.notlar ?? '');
  const [k, setK] = useState(false);
  const [hata, setHata] = useState('');
  const kurucu = plan === 'kurucu';
  const kaydet = async () => {
    if (!supabase) return;
    const t = tutar.trim() ? sayi(tutar, NaN) : null;
    if (t != null && (!Number.isFinite(t) || t < 0)) { setHata('Tutarı rakamla girin.'); return; }
    setK(true);
    const son = kurucu ? null : new Date(bitis.getFullYear(), bitis.getMonth(), bitis.getDate(), 23, 59, 59);
    const { error } = await supabase.rpc('platform_abonelik_guncelle', { p_farm: x.id, p_plan: plan, p_durum: kurucu ? 'aktif' : durum, p_bitis: son?.toISOString() ?? null,
      p_donem: kurucu || durum === 'deneme' ? null : donem, p_notlar: not, p_tutar: t, p_islem: islem });
    setK(false);
    if (error) { setHata(hataMesaji(error)); return; }
    kapat('Abonelik güncellendi');
  };
  return (
    <div className="form">
      <KV rows={[['Şimdiki durum', `${paketler.find((p) => p.kod === x.planKod)?.ad ?? x.planKod ?? '—'} • ${x.kayitDurum ? KAYIT_DURUM_AD[x.kayitDurum] ?? x.kayitDurum : '—'}`],
        ['Bitiş', x.bitis ? fmtD(x.bitis) : '—'], ['Kayıt', fmtD(x.olusturma)], ['Son giriş', x.sonGiris ? fmtD(x.sonGiris) : '—'], ['Hayvan / kullanıcı', `${nf(x.hayvan)} / ${nf(x.kullanici)}`]]} />
      <div className="field">
        <label htmlFor="pf-plan">Paket</label>
        <select id="pf-plan" className="inp" value={plan} onChange={(e) => setPlan(e.target.value)}>
          {/* Ücretsiz paket elle verilmez: süresi biten ve 20 hayvanı aşmayan işletme kendiliğinden geçer */}
          {paketler.filter((p) => p.kod !== 'ucretsiz').sort((a, b) => a.sira - b.sira).map((p) => <option key={p.kod} value={p.kod}>{p.ad}{p.hayvanLimit != null ? ` (${p.hayvanLimit} hayvan)` : ''}</option>)}
        </select>
      </div>
      {!kurucu && <>
        <Segmented label="Durum" value={durum} onChange={setDurum} options={[{ v: 'aktif', l: 'Aktif' }, { v: 'deneme', l: 'Deneme' }, { v: 'iptal', l: 'İptal' }]} />
        {durum === 'iptal' && <p className="muted">İptal edilen abonelik bitiş tarihine kadar sürer; sonra 20 hayvana kadar olan işletme ücretsiz sürer, daha büyüğü salt okunur olur.</p>}
        {durum !== 'deneme' && <Segmented label="Dönem" value={donem} onChange={(v) => { setDonem(v); setBitis(donemSonu(bas, v)); }} options={[{ v: 'aylik', l: DONEM_AD.aylik }, { v: 'yillik', l: DONEM_AD.yillik }]} />}
        <TarihAlani etiket="Bitiş tarihi" deger={bitis} onChange={setBitis} max={null} min={today()} ipucu={`Uzatma ${fmtD(bas)} tarihinden başlar`} />
        <div className="hizli-btn">
          <button type="button" className="btn sm" onClick={() => setBitis(donemSonu(bas, 'aylik'))}>+1 ay</button>
          <button type="button" className="btn sm" onClick={() => setBitis(donemSonu(bas, 'aylik', 3))}>+3 ay</button>
          <button type="button" className="btn sm" onClick={() => setBitis(donemSonu(bas, 'yillik'))}>+1 yıl</button>
        </div>
        <SayiAlani etiket="Alınan tutar (isteğe bağlı)" deger={tutar} onChange={setTutar} birim="₺" yerTutucu="" />
      </>}
      <MetinAlani etiket="İşlem" deger={islem} onChange={setIslem} liste={['Ödeme alındı (havale/EFT)', 'Paket değişti', 'Süre uzatıldı (hediye)', 'Abonelik iptal edildi', 'Kurucu işletme']} />
      <MetinAlani etiket="Not (işletme sahibi de görebilir)" deger={not} onChange={setNot} cokSatir />
      {hata && <p className="err" role="alert">{hata}</p>}
      <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
    </div>
  );
}

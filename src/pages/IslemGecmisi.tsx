import { useCallback, useEffect, useMemo, useState } from 'react';
import { kupeKisa } from '../domain/kupeOku';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CircleAlert, ClipboardList, Heart, History, Milk, PawPrint, Settings, Syringe, Tag, Undo2, Wallet, Wheat, type LucideIcon } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { islemleriGetir } from '../data/kaynak';
import { anlamli, islemMetni, type DenetimSatiri, type IslemTur } from '../domain/islem';
import { supabase } from '../lib/supabase';
import { diffDays, today } from '../lib/format';
import { Anahtar, Alan } from '../components/form';
import { Card, EmptyState, Note } from '../components/ui';

/** İşlem geçmişi – kim, ne zaman, ne yaptı (yalnız işletme sahibi; Sürüm 3.17) */
const IKON: Record<IslemTur, LucideIcon> = { hayvan: PawPrint, ureme: Heart, saglik: Syringe, sut: Milk, yem: Wheat, finans: Wallet, fiyat: Tag, gorev: ClipboardList, ayar: Settings };
const ADET = 100;

const gunBasligi = (d: Date) => {
  const g = new Date(d); g.setHours(0, 0, 0, 0);
  const f = diffDays(g, today());
  return f === 0 ? 'Bugün' : f === 1 ? 'Dün' : g.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: g.getFullYear() === today().getFullYear() ? undefined : 'numeric' });
};

export function IslemGecmisi() {
  const nav = useNavigate();
  const { veri } = useVeri();
  const sahip = veri.isletme.rol === 'sahip';
  const [kisi, setKisi] = useState('');
  const [otomatik, setOtomatik] = useState(false);
  const [L, setL] = useState<DenetimSatiri[]>([]);
  const [bitti, setBitti] = useState(false);
  const [bekle, setBekle] = useState(true);
  const [hata, setHata] = useState('');
  // Pasifleştirilmiş kullanıcıların adı da görünsün diye sahibin kullanıcı listesi kullanılır
  const [adlar, setAdlar] = useState<Record<string, string>>(() => Object.fromEntries(veri.uyeler.map((u) => [u.id, u.ad])));
  useEffect(() => {
    if (!sahip || veri.kaynak !== 'supabase' || !supabase) return;
    void supabase.rpc('personel_listesi', { p_farm: veri.isletme.id }).then(({ data }) => {
      if (data) setAdlar((a) => ({ ...a, ...Object.fromEntries((data as { user_id: string; ad_soyad: string | null; kullanici_adi: string | null }[])
        .map((k) => [k.user_id, k.ad_soyad || k.kullanici_adi || 'Kullanıcı'])) }));
    });
  }, [sahip, veri.kaynak, veri.isletme.id]);

  const getir = useCallback(async (once?: Date) => {
    setBekle(true); setHata('');
    try {
      const yeni = await islemleriGetir(veri, { once, kisi: kisi || undefined, adet: ADET });
      setL((eski) => (once ? [...eski, ...yeni] : yeni));
      setBitti(yeni.length < ADET);
    } catch (e) { setHata((e as Error).message); }
    setBekle(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [veri.kaynak, veri.isletme.id, kisi]);
  useEffect(() => { if (sahip) void getir(); }, [getir, sahip]);

  const baglam = useMemo(() => ({
    kupe: (id: string) => { const a = veri.hayvanlar.find((h) => h.id === id); return a ? kupeKisa(a.kupe) + (a.isim ? ` (${a.isim})` : '') : undefined; },
    yem: (id: string) => veri.yemler.find((y) => y.id === id)?.ad,
  }), [veri.hayvanlar, veri.yemler]);
  const satirlar = useMemo(() => L.filter(anlamli).map((r) => ({ r, m: islemMetni(r, baglam) })).filter((x) => otomatik || !x.m.otomatik), [L, baglam, otomatik]);
  const gruplar = useMemo(() => {
    const G: { baslik: string; L: typeof satirlar }[] = [];
    for (const x of satirlar) {
      const b = gunBasligi(x.r.zaman);
      if (G[G.length - 1]?.baslik !== b) G.push({ baslik: b, L: [] });
      G[G.length - 1].L.push(x);
    }
    return G;
  }, [satirlar]);
  const kim = (id: string | null) => (id ? adlar[id] ?? 'Ayrılmış kullanıcı' : 'Sistem');

  return (
    <>
      <div className="page-title">
        <button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button>
        <h1 style={{ flex: 1 }}>İşlem geçmişi</h1>
      </div>
      {!sahip ? <Note ton="info" icon={CircleAlert}>İşlem geçmişini yalnız işletme sahibi görür.</Note> : <>
        <p className="muted" style={{ marginTop: 0 }}>Kim, ne zaman, ne yaptı. Kayıtlar silinemez ve değiştirilemez.</p>
        <Card>
          <div className="form">
            <Alan etiket="Kişi" id="ig-kisi">
              <select id="ig-kisi" className="inp" value={kisi} onChange={(e) => setKisi(e.target.value)}>
                <option value="">Herkes</option>
                {Object.entries(adlar).map(([id, ad]) => <option key={id} value={id}>{ad}{id === veri.benId ? ' (ben)' : ''}</option>)}
              </select>
            </Alan>
            <Anahtar etiket="Otomatik işlemleri de göster" acik={otomatik} onChange={setOtomatik} alt="Günlük yem tüketimi, yem alımının cari borcu, tekrarlayan görevin yenisi" />
          </div>
        </Card>
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        {gruplar.map((g) => (
          <section key={g.baslik} className="ig-gun">
            <h2 className="ig-gun-baslik">{g.baslik}</h2>
            <Card>
              <ul className="ig-liste">{g.L.map(({ r, m }) => {
                const I = m.geriAlma ? Undo2 : IKON[m.tur];
                return (
                  <li key={r.id} className={`ig${m.geriAlma ? ' geri' : ''}`}>
                    <span className={`ig-ikon ${m.tur}`} aria-hidden><I /></span>
                    <span className="ig-govde">
                      <span className="ig-baslik">{m.baslik}</span>
                      {m.detay && <span className="ig-detay">{m.detay}</span>}
                      <span className="ig-alt"><b>{kim(r.kullanici)}</b> • {r.zaman.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}{m.otomatik ? ' • otomatik' : ''}</span>
                    </span>
                  </li>);
              })}</ul>
            </Card>
          </section>
        ))}
        {!bekle && !hata && !satirlar.length && <Card><EmptyState icon={History} title="Kayıt yok" text={kisi ? 'Bu kişinin işlemi bulunamadı.' : 'Henüz işlem yapılmamış.'} /></Card>}
        {bekle ? <p className="muted" aria-busy="true">Yükleniyor…</p>
          : !bitti && L.length > 0 && <button className="btn block" onClick={() => void getir(L[L.length - 1].zaman)}>Daha eski kayıtlar</button>}
      </>}
    </>
  );
}

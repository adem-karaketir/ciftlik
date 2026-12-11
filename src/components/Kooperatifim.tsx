/**
 * Çiftçinin kooperatif bağlantısı (Sürüm 3.77): Ayarlar > Kooperatifim kartı ve Süt sayfasındaki
 * "Kooperatifin kaydettiği süt" kartı. Kooperatifin girdiği süt kendiliğinden karneye yazılmaz;
 * çiftçi "karneye aktar" diyerek eksik günleri süt teslimatı olarak ekler (aynı gün iki kez yazılmaz).
 */
import { useEffect, useMemo, useState } from 'react';
import { Building2, Check, CircleAlert, KeyRound, Link2, Unlink, Download } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { koopAyril, koopBaglan, koopCiftciHata, koopGelenSut, useKoopUyelik } from '../data/koopCiftci';
import { karneyeEksikler, type KoopGelen } from '../domain/kooperatif';
import { fiyatTarihte } from '../domain/fiyat';
import { fmtD, fmtDs, isoD, nf, tl } from '../lib/format';
import { Badge, Card, Note } from './ui';
import { BottomSheet } from './BottomSheet';
import { MetinAlani } from './form';

export function KooperatifimKart() {
  const { veri } = useVeri();
  const { toast } = useApp();
  const demo = veri.kaynak !== 'supabase';
  const d = useKoopUyelik(veri.isletme.id, demo);
  const sahip = veri.isletme.rol === 'sahip';
  const [kod, setKod] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const [ayril, setAyril] = useState<string | null>(null);
  const baglan = async () => {
    setBekle(true); const r = await koopBaglan(kod, demo); setBekle(false);
    if (r.hata) return setHata(r.hata);
    setKod(''); toast(`Kooperatife bağlandınız: ${r.kooperatif ?? ''}. Kooperatifin girdiği süt Süt sayfasında görünür.`);
  };
  return (
    <Card title="Kooperatifim" icon={Building2}>
      {d.durum === 'bekle' ? <p className="muted" style={{ margin: 0 }}>Yükleniyor…</p>
        : d.durum === 'ek-yok' ? <p className="muted" style={{ margin: 0 }}>Kooperatifinize davet koduyla bağlanma yakında açılacak. Bağlanınca kooperatifin sizin için girdiği süt burada görünecek.</p>
        : d.durum === 'hata' ? <Note ton="warn" icon={CircleAlert}>{d.mesaj}</Note>
        : d.uyelikler.length ? <div className="form">
          {d.uyelikler.map((u) => (
            <div key={u.uyeId} className="koop-uyelik">
              <Link2 aria-hidden /><span><b>{u.kooperatif}</b><small className="muted">{[u.ilce, u.il].filter(Boolean).join(' / ')} • Üye no {u.uyeNo}</small></span>
              <Badge ton="ok">Bağlı</Badge>
              {sahip && <button className="btn sm ghost" onClick={() => setAyril(u.uyeId)}><Unlink aria-hidden />Kaldır</button>}
            </div>))}
          <small className="muted">Kooperatifin sizin için girdiği günlük süt Süt sayfasında görünür; "karneye aktar" ile teslimatlarınıza eklersiniz. Kooperatif sizin hayvan, süt veya para kayıtlarınızı göremez.</small>
        </div>
        : <div className="form">
          <p className="muted" style={{ margin: 0 }}>Kooperatifiniz Agrovia kullanıyorsa size bir <b>davet kodu</b> verir (ör. K7M-4PX). Kodu yazınca kooperatifin sizin için girdiği süt kendi uygulamanızda görünür.</p>
          {sahip ? <>
            <MetinAlani etiket="Davet kodu" deger={kod} onChange={(v) => { setKod(v.toUpperCase()); setHata(''); }} hata={hata} yerTutucu="K7M-4PX" />
            <button className="btn primary block" disabled={bekle || kod.replace(/[^A-Za-z0-9]/g, '').length < 6} onClick={baglan}><KeyRound aria-hidden />{bekle ? 'Bağlanıyor…' : 'Kooperatife bağlan'}</button>
          </> : <small className="muted">Kooperatife bağlanmayı çiftlik sahibi yapar.</small>}
        </div>}
      <BottomSheet open={!!ayril} title="Kooperatif bağlantısı kaldırılsın mı?" onClose={() => setAyril(null)}>
        <div className="form">
          <p style={{ margin: 0 }}>Kooperatifin girdiği süt artık uygulamanızda görünmez. Karneye daha önce aktardığınız teslimatlar silinmez. İsterseniz aynı kodla yeniden bağlanabilirsiniz.</p>
          <button className="btn block danger" onClick={async () => { const e = await koopAyril(ayril!, demo); setAyril(null); toast(e ?? 'Kooperatif bağlantısı kaldırıldı'); }}><Unlink aria-hidden />Evet, kaldır</button>
          <button className="btn block" onClick={() => setAyril(null)}>Vazgeç</button>
        </div>
      </BottomSheet>
    </Card>
  );
}

/** Süt sayfası: kooperatifin bu çiftlik için girdiği son kayıtlar ve karneye aktarma */
export function KoopGelenSutKart() {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const demo = veri.kaynak !== 'supabase';
  const d = useKoopUyelik(veri.isletme.id, demo);
  const bagli = d.durum === 'tamam' && d.uyelikler.length > 0;
  const [gelen, setGelen] = useState<KoopGelen[] | null>(null);
  const [hata, setHata] = useState('');
  const [sor, setSor] = useState(false);
  const [bekle, setBekle] = useState(false);
  useEffect(() => {
    if (!bagli) { setGelen(null); return; }
    let iptal = false;
    koopGelenSut(veri.isletme.id, demo).then((g) => { if (!iptal) { setGelen(g); setHata(''); } }, (e) => { if (!iptal) setHata(koopCiftciHata(e)); });
    return () => { iptal = true; };
  }, [bagli, veri.isletme.id, demo]);
  const teslimT = useMemo(() => veri.teslimatlar.map((t) => isoD(t.d)), [veri.teslimatlar]);
  const eksik = useMemo(() => karneyeEksikler(gelen ?? [], teslimT), [gelen, teslimT]);
  const fiyatli = eksik.map((g) => ({ ...g, bf: g.fiyat ?? fiyatTarihte(veri.fiyatlar.sut, new Date(g.tarih)) ?? null }));
  const aktarilir = fiyatli.filter((g) => g.bf != null && g.bf > 0);
  if (!bagli) return null;
  const son = [...(gelen ?? [])].sort((a, b) => b.tarih.localeCompare(a.tarih)).slice(0, 7);
  const yonetici = veri.isletme.rol !== 'personel';
  const aktar = async () => {
    setBekle(true);
    let n = 0;
    for (const g of aktarilir) {
      const e = await y.teslimEt({ tarih: new Date(g.tarih), teslimKg: g.kg, kabulKg: g.kg, bf: g.bf! });
      if (e) { setBekle(false); setSor(false); return toast(`${n} gün aktarıldı; sonra hata: ${e}`); }
      n++;
    }
    setBekle(false); setSor(false);
    toast(`${n} günlük kooperatif sütü karneye aktarıldı`);
  };
  return (
    <Card title="Kooperatifin kaydettiği süt" icon={Building2}>
      {hata ? <Note ton="warn" icon={CircleAlert}>{hata}</Note> : gelen == null ? <p className="muted" style={{ margin: 0 }}>Yükleniyor…</p> : !gelen.length
        ? <p className="muted" style={{ margin: 0 }}>{d.durum === 'tamam' ? d.uyelikler[0].kooperatif : 'Kooperatif'} henüz sizin için süt kaydı girmedi.</p> : <>
        <table className="sut-gecmis num koop-gelen"><thead><tr><th>Tarih</th><th>Süt (kg)</th><th>Karnede</th></tr></thead>
          <tbody>{son.map((g) => <tr key={g.tarih}><td>{fmtDs(new Date(g.tarih))}</td><td>{nf(g.kg, 1)}</td>
            <td>{teslimT.includes(g.tarih) ? <span className="ok"><Check aria-hidden /> Var</span> : <span className="muted">Yok</span>}</td></tr>)}</tbody></table>
        {eksik.length > 0 && yonetici ? <button className="btn earth block" onClick={() => setSor(true)}><Download aria-hidden />Eksik {eksik.length} günü karneye aktar</button>
          : !eksik.length ? <small className="muted">Kooperatifin kaydettiği bütün günler karnenizde var.</small> : null}
      </>}
      <BottomSheet open={sor} title="Karneye aktar" onClose={() => setSor(false)}>
        <div className="form">
          <div className="ozet num">
            <div><span>Gün</span><b>{aktarilir.length}</b></div>
            <div><span>Toplam süt</span><b>{nf(aktarilir.reduce((t, g) => t + g.kg, 0), 1)} kg</b></div>
            <div><span>Kooperatif alacağı</span><b className="pos">+{tl(aktarilir.reduce((t, g) => t + g.kg * g.bf!, 0), 2)}</b></div>
          </div>
          <span className="muted">Her gün, kooperatifin kaydettiği kilo ve o ayın kooperatif fiyatıyla (yoksa fiyat listenizdeki süt fiyatıyla) süt teslimatı olarak eklenir ve tanktan düşülür. Kendi girdiğiniz teslimatların olduğu günler atlanır.</span>
          {fiyatli.length > aktarilir.length && <Note ton="warn" icon={CircleAlert}>{fiyatli.length - aktarilir.length} günün fiyatı yok ({fiyatli.filter((g) => g.bf == null).map((g) => fmtD(new Date(g.tarih))).join(', ')}). Fiyat listesine süt fiyatı ekleyince aktarılabilir.</Note>}
          <button className="btn earth block" disabled={bekle || !aktarilir.length} onClick={aktar}><Download aria-hidden />{bekle ? 'Aktarılıyor…' : `${aktarilir.length} günü aktar`}</button>
        </div>
      </BottomSheet>
    </Card>
  );
}

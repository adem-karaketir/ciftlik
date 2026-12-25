/**
 * Sürüm 5.23: e-Devlet listesinden eklenen dişilerin eksik bilgileri (isim, foto, son doğum, gebelik, sağmal/kuru).
 * Hayvanlar tek tek açılır; her biri "Sıradaki hayvan" denince kaydedilir, yarıda bırakılıp sonra sürdürülebilir. Bilinmeyen boş kalır.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, CircleAlert } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { AsiDurumu } from './AsiGetir';
import { MetinAlani } from './form';
import { Note } from './ui';
import { useVeri } from '../data/VeriContext';
import { useApp } from '../state/AppContext';
import { addDays, diffDays, fmtD, isoD, today, yasStr } from '../lib/format';
import { UREME_AYAR, uremeBilgi } from '../domain/hayvan';
import { kupeKisa } from '../domain/kupeOku';
import { dogumHatasi, duveSayilir, eksikHayvanlar, gebelikHatasi, laktOnerisi, tohumGunu, yarimHatasi, yavruDogumu, type TamamlaGirdi } from '../domain/tamamla';
import type { Hayvan } from '../domain/types';

const GEBELIK = [['gebe', 'Gebe'], ['tohum', 'Tohumlandı'], ['bos', 'Boş']] as const;
const tarih = (v: string) => { if (!v) return undefined; const [y, m, g] = v.split('-').map(Number); return new Date(y, m - 1, g); };

function TarihKutusu({ id, etiket, deger, onChange, hatali }: { id: string; etiket: string; deger?: Date; onChange: (d?: Date) => void; hatali?: boolean }) {
  return <>
    <label htmlFor={id} className="et-soru">{etiket}</label>
    <input id={id} type="date" lang="tr" className={'inp' + (hatali ? ' invalid' : '')} aria-invalid={hatali || undefined} max={isoD(today())} value={deger ? isoD(deger) : ''} onChange={(e) => onChange(tarih(e.target.value))} />
    {deger && <small className="muted">{deger.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</small>}
  </>;
}

function Kart({ a, son, kaydedildi, sonraki }: { a: Hayvan; son: boolean; kaydedildi: () => void; sonraki: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const T = today();
  const yavru = useMemo(() => yavruDogumu(a, veri.hayvanlar), [a, veri.hayvanlar]);
  const [g, setG] = useState<TamamlaGirdi>(() => ({ isim: a.isim, sonDogum: yavru }));
  const [duve, setDuve] = useState(() => duveSayilir(a, veri.hayvanlar, T));
  const [foto, setFoto] = useState<File | null>(null);
  const [onizleme, setOnizleme] = useState('');
  const [k, setK] = useState(false);
  const [hata, setHata] = useState('');
  useEffect(() => { if (!foto) return; const u = URL.createObjectURL(foto); setOnizleme(u); return () => URL.revokeObjectURL(u); }, [foto]);
  const degis = (p: Partial<TamamlaGirdi>) => { setHata(''); setG((o) => ({ ...o, ...p })); };
  const inek = !duve && !g.dogurmadi;
  const gec: TamamlaGirdi = inek ? g : { ...g, sonDogum: undefined, lakt: undefined };
  const dh = dogumHatasi(a, gec, T), gh = gebelikHatasi(a, gec, T), oneri = inek && !dh && !gh ? laktOnerisi(gec, T) : null, lakt = g.lakt ?? oneri?.lakt;
  const t = !gh ? tohumGunu(gec, T) : undefined, dogum = t && g.gebelik === 'gebe' ? addDays(t, UREME_AYAR.gebelik) : undefined, kuru = dogum && addDays(dogum, -UREME_AYAR.kuruOnce);
  const id = (x: string) => `et-${x}-${a.id}`;

  const kaydet = async () => {
    const isim = g.isim?.trim() && g.isim.trim() !== a.isim ? g.isim.trim() : undefined;
    const girdi: TamamlaGirdi = { ...gec, isim, lakt: inek ? lakt : undefined };
    const bilgi = !!(isim || girdi.sonDogum || girdi.gebelik || girdi.lakt);
    if (!bilgi && !foto) { sonraki(); return; }
    const yarim = yarimHatasi(girdi, T);
    if (dh || gh || yarim) { setHata(yarim); return; }
    setK(true); setHata('');
    if (bilgi) { const e = await y.hayvanTamamla(a.id, girdi); if (e) { setK(false); setHata(e); return; } }
    const fh = foto ? await y.fotoYukle(a.id, foto) : null;
    setK(false);
    if (fh && !bilgi) { setHata('Fotoğraf yüklenemedi: ' + fh); return; }
    // Bilgi kaydedildikten sonra kart kapanır; yoksa yeniden basınca aynı doğum ikinci kez yazılır
    kaydedildi();
    if (fh) toast('Bilgiler kaydedildi ama fotoğraf yüklenemedi: ' + fh);
    sonraki();
  };

  return <div className="et-ic">
    <div className="et-ust">
      <label className="et-foto">{onizleme ? <img src={onizleme} alt="Seçilen fotoğraf" /> : <><Camera aria-hidden /><span>Foto ekle</span></>}
        <input type="file" accept="image/*" aria-label="Foto ekle" onChange={(e) => { const f = e.target.files?.[0]; if (f) setFoto(f); e.target.value = ''; }} /></label>
      <MetinAlani etiket="İsmi" deger={g.isim ?? ''} onChange={(v) => degis({ isim: v })} yerTutucu="Boş kalabilir" />
    </div>
    {duve
      ? <button type="button" className="btn ghost sm" onClick={() => setDuve(false)}>Bu hayvan doğurdu</button>
      : <div className="et-bolum">
        {!g.dogurmadi && <><TarihKutusu id={id('dogum')} etiket="En son ne zaman doğurdu?" deger={g.sonDogum} onChange={(d) => degis({ sonDogum: d, lakt: undefined })} hatali={!!dh} />
          {yavru && g.sonDogum?.getTime() === yavru.getTime() && <small className="muted">Sürüdeki yavrusunun doğum tarihinden alındı.</small>}</>}
        {dh && <p className="et-hata" role="alert">{dh}</p>}
        {!yavru && !g.sonDogum && <button type="button" className="btn" aria-pressed={!!g.dogurmadi} onClick={() => degis({ dogurmadi: !g.dogurmadi, lakt: undefined })}>Daha hiç doğurmadı</button>}
      </div>}
    <div className="et-bolum" role="group" aria-label="Şu an gebe mi?">
      <b className="et-soru">Şu an gebe mi?</b>
      <small className="muted">Tohumlandı ama tuttu mu belli değilse "Tohumlandı"yı seçin.</small>
      <div className="et-uc">{GEBELIK.map(([v, l]) => <button key={v} type="button" className="btn" aria-pressed={g.gebelik === v} onClick={() => degis({ gebelik: g.gebelik === v ? undefined : v, ay: undefined, tohum: undefined, lakt: undefined })}>{l}</button>)}</div>
    </div>
    {g.gebelik === 'gebe' && <div className="et-bolum" role="group" aria-label="Karnındaki kaç aylık?">
      <b className="et-soru">Karnındaki kaç aylık?</b>
      <div className="et-ay">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <button key={n} type="button" className="btn" aria-label={`${n} aylık`} aria-pressed={!g.tohum && g.ay === n} onClick={() => degis({ ay: n, tohum: undefined, lakt: undefined })}>{n}</button>)}</div>
      <TarihKutusu id={id('tohum')} etiket="Tohumlama tarihini biliyorsanız onu yazın" deger={g.tohum} onChange={(d) => degis({ tohum: d, lakt: undefined })} hatali={!!gh} />
    </div>}
    {g.gebelik === 'tohum' && <div className="et-bolum"><TarihKutusu id={id('tohum')} etiket="Ne zaman tohumlandı?" deger={g.tohum} onChange={(d) => degis({ tohum: d })} hatali={!!gh} /></div>}
    {gh && <p className="et-hata" role="alert">{gh}</p>}
    {dogum && <p className="et-sonuc">{g.tohum ? 'Beklenen' : 'Yaklaşık'} doğum: <b>{fmtD(dogum)}</b>{inek && kuru && kuru > T && <><br />Kuruya çıkarma: <b>{fmtD(kuru)}</b></>}</p>}
    {inek && <div className="et-bolum" role="group" aria-label="Sağılıyor mu?">
      <b className="et-soru">Sağılıyor mu?</b>
      {oneri && <small className="muted">{oneri.neden} Değilse değiştirin.</small>}
      <div className="et-iki">{(['Sağmal', 'Kuru'] as const).map((v) => <button key={v} type="button" className="btn" aria-pressed={lakt === v} onClick={() => degis({ lakt: g.lakt === v ? undefined : v })}>{v === 'Kuru' ? 'Kuruda' : v}</button>)}</div>
    </div>}
    {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
    <button type="button" className="btn primary block" disabled={k || !!dh || !!gh} onClick={kaydet}>{k ? 'Kaydediliyor…' : son ? 'Kaydet ve bitir' : 'Kaydet, sıradaki hayvan'}</button>
  </div>;
}

/** eklenen: toplu kayıttan hemen sonra açıldıysa eklenen hayvanlar (önce "şimdi yazmak ister misiniz?" sorulur); yoksa bütün eksikler */
export function EksikTamamla({ eklenen, kapat }: { eklenen?: string[]; kapat: () => void }) {
  const { veri } = useVeri();
  const { toast } = useApp();
  // Liste açılışta sabitlenir: kaydedilen hayvan "eksik" olmaktan çıkar ama özetiyle listede kalır
  const [liste] = useState(() => eksikHayvanlar(veri.hayvanlar).map((a) => a.id).filter((id) => !eklenen || eklenen.includes(id)));
  // Eklenenlerin hepsi erkek, buzağı ya da küçük dişiyse sorulacak bir şey yoktur
  const bos = !!eklenen && !liste.length;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (bos) { toast(`${eklenen.length} hayvan sürüye eklendi`); kapat(); } }, [bos]);
  const L = liste.map((id) => veri.hayvanlar.find((a) => a.id === id)).filter((a): a is Hayvan => !!a);
  const [basla, setBasla] = useState(!eklenen);
  const [acik, setAcik] = useState<string | null>(L[0]?.id ?? null);
  const [tamam, setTamam] = useState<Set<string>>(new Set());
  const ref = useRef<HTMLUListElement>(null);
  const T = today(), duveSay = L.filter((a) => duveSayilir(a, veri.hayvanlar, T)).length, inekSay = L.length - duveSay;
  const sayi = [inekSay && `${inekSay} inek`, duveSay && `${duveSay} düve`].filter(Boolean).join(' ve ');

  const sonraki = (i: number) => {
    const s = L.slice(i + 1).find((a) => !tamam.has(a.id));
    if (!s) { toast('Bilgiler kaydedildi'); kapat(); return; }
    setAcik(s.id);
    requestAnimationFrame(() => { const e = ref.current?.querySelector<HTMLElement>(`[data-id="${s.id}"]`); e?.scrollIntoView({ block: 'start' }); e?.querySelector('button')?.focus({ preventScroll: true }); });
  };
  const ozet = (a: Hayvan) => {
    const u = uremeBilgi(a);
    return [a.lakt, u?.durum === 'Gebe' ? `Gebe, ${Math.max(1, Math.round(u.gun / 30.4))} aylık` : u?.durum].filter(Boolean).join(' • ');
  };

  if (bos) return null;
  if (eklenen && !basla) return <BottomSheet open title={`${eklenen.length} hayvan eklendi`} onClose={kapat}>
    <div className="et-yigin">
      <p style={{ margin: 0 }}>e-Devlet listesinde ineğin <b>ne zaman doğurduğu</b>, <b>gebe olup olmadığı</b> ve <b>sağılıp sağılmadığı</b> yazmaz. {sayi} için şimdi yazmak ister misiniz?</p>
      <p className="muted" style={{ margin: 0 }}>Bunları yazınca Agrovia doğum ve kuruya çıkarma günlerini hatırlatır. Bildiklerinizi yazın, gerisi boş kalabilir.</p>
      <AsiDurumu />
      <button type="button" className="btn primary block" onClick={() => setBasla(true)}>{L.length} hayvanı tamamla</button>
      <button type="button" className="btn block" onClick={kapat}>Sonra yazarım</button>
    </div>
  </BottomSheet>;

  return <BottomSheet open title="Eksikleri tamamla" onClose={kapat}>
    <div className="et-yigin">
      <div className="et-say" role="status"><span>{L.length} hayvandan <b className="num">{tamam.size}</b> tanesi yazıldı</span><progress max={L.length || 1} value={tamam.size} aria-label="Tamamlanan hayvanlar" /></div>
      <ul className="et-liste" ref={ref}>
        {L.map((a, i) => <li key={a.id} data-id={a.id} className={tamam.has(a.id) ? 'tamam' : ''}>
          <button type="button" className="et-bas" aria-expanded={acik === a.id} disabled={tamam.has(a.id)} onClick={() => setAcik(acik === a.id ? null : a.id)}>
            <img src={a.foto} alt="" loading="lazy" />
            <span><b className="num">{a.isim ? `${a.isim}, ` : ''}{kupeKisa(a.kupe)}</b><small className="muted">{a.irk}, {yasStr(a.dob)}{diffDays(a.dob, T) < 730 ? ', düve' : ''}</small>
              {tamam.has(a.id) && ozet(a) && <small className="et-ozet">{ozet(a)}</small>}</span>
            {tamam.has(a.id) ? <span className="et-tik"><Check aria-hidden />Tamam</span> : <span className="muted">Yazılmadı</span>}
          </button>
          {acik === a.id && !tamam.has(a.id) && <Kart a={a} son={!L.slice(i + 1).some((x) => !tamam.has(x.id))} kaydedildi={() => setTamam((s) => new Set(s).add(a.id))} sonraki={() => sonraki(i)} />}
        </li>)}
      </ul>
      <button type="button" className="btn block" onClick={kapat}>Kalanları sonra yazarım</button>
    </div>
  </BottomSheet>;
}

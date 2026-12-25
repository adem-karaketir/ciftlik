/** Sürüm 5.21: süt toplayıcının internetsiz sırası – Kooperatif.tsx kabuğunun kullandığı kanca (saklama ve gönderme kuralları data/koopBekleyen.ts'te) */
import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { baglantiDurumu, bekleyenAyarla, gonderiliyorAyarla, internetGelince, sorunluAyarla } from '../lib/baglanti';
import { tekrarci } from '../lib/tekrar';
import { supabase } from '../lib/supabase';
import { kayitNo, koopBekleyenEkle, koopBekleyenGonder, koopBekleyenKat, koopBekleyenler, koopBekleyenSil, koopTaslakOku, koopTaslakYaz, koopYazilmislariKaldir, koopYenidenSirala, sagimIsle, sutIsle, yokIsle, type KoopBekleyen, type KoopSunucu, type SunucuSutu, type Taslak, type YeniKayit } from '../data/koopBekleyen';
import { koopSutKaydet } from '../data/koopKaynak';
import { koopKopyaIsle } from '../data/koopKopya';
import { sagimKaydetRpc, sutYokYaz, toplamaGetir, type KoopSagim } from '../data/koopSagim';
import type { KoopSut } from '../domain/kooperatif';

export interface KoopKuyruk {
  /** bekleyenler ve kabul edilmeyenler (neden dolu) */
  liste: KoopBekleyen[];
  /** Telefona yazar ve internet varsa hemen gönderir. telefonda: hâlâ sırada bekleyen sayısı; null: telefonda yer yok, hiçbiri alınmadı */
  kaydet: (L: YeniKayit[]) => Promise<{ yazilan: KoopBekleyen[]; telefonda: number; /** sunucunun kabul etmediği */ reddedilen: number; /** telefona sığmayanlar: kutularında kalır */ alinmayan: YeniKayit[] } | null>;
  ayir: (L: YeniKayit[]) => boolean;
  sil: (x: KoopBekleyen) => Promise<string | null>;
  yeniden: (x: KoopBekleyen) => Promise<void>;
  taslak: Taslak; taslakYaz: (f: (t: Taslak) => Taslak) => void;
  kat: (s: SunucuSutu) => SunucuSutu;
  /** Sunucudan bu açılışta veri geldi mi; kopyaZamani: gösterilen telefondaki kopyanın saati; listeYok: ne sunucudan ne telefondan liste gelebildi */
  taze: boolean; kopyaZamani: number | null; listeYok: boolean;
}

const bekle = (ms: number) => new Promise<void>((c) => setTimeout(c, ms));

type Ayarla<T> = Dispatch<SetStateAction<T>>;

/** Sunucuya geçen kayıtlar setSut / setSagim / setSutYok ile ekrana işlenir. tazele: internet geri gelince üyelik, liste ve süt yeniden alınır */
export function useKoopKuyruk({ kim, koopId, acik, sagim, setSut, setSagim, setSutYok, tazele, haber }: { kim: string; koopId: string; acik: boolean; sagim: KoopSagim[];
  setSut: Ayarla<KoopSut[]>; setSagim: Ayarla<KoopSagim[]>; setSutYok: Ayarla<Set<string>>; tazele: () => void; /** arkada biten gönderim (Kaydet'in kendi cevabı ayrıca yazılır) */ haber: (yazilan: number, reddedilen: number) => void }) {
  const [liste, setListe] = useState<KoopBekleyen[]>([]);
  const [taslak, setTaslak] = useState<Taslak>({});
  const ref = useRef({ sagim, tazele, haber });
  ref.current = { sagim, tazele, haber };
  /** Kaydet düğmesi cevabı beklerken aynı sonuç iki kez söylenmez */
  const dugmede = useRef(false);
  const uygula = useCallback((L: KoopBekleyen[]) => {
    const once = ref.current.sagim;
    setSut((x) => sutIsle(x, once, L)); setSagim((x) => sagimIsle(x, L)); setSutYok((x) => yokIsle(x, L));
    return koopKopyaIsle(L);
  }, [setSut, setSagim, setSutYok]);
  const oku = useCallback(() => {
    const L = acik ? koopBekleyenler(kim, koopId) : [];
    setListe(L);
    if (acik) { const s = L.filter((x) => x.neden).length; bekleyenAyarla(L.length - s); sorunluAyarla(s); }
    return L;
  }, [acik, kim, koopId]);
  const zamanlayici = useRef<ReturnType<typeof tekrarci> | null>(null);
  const yolda = useRef<Promise<KoopBekleyen[]> | null>(null);
  const gonder = useCallback((): Promise<KoopBekleyen[]> => {
    if (!acik) return Promise.resolve([]);
    // Yoldaki gönderim eklenen kaydı görmemiş olabilir: bitince bir kez daha bakılır
    if (yolda.current) return yolda.current.then(() => (koopBekleyenler(kim, koopId).some((x) => !x.neden) && baglantiDurumu().cevrimici && !yolda.current ? gonder() : []));
    if (!koopBekleyenler(kim, koopId).some((x) => !x.neden)) return Promise.resolve([]);
    const s: KoopSunucu = {
      kimim: async () => (await supabase?.auth.getSession())?.data.session?.user.id ?? null,
      duzen: async () => (await toplamaGetir(koopId, false)).toplama,
      sut: (tarih, L) => koopSutKaydet(koopId, tarih, L),
      sagim: (tarih, v, L) => sagimKaydetRpc(koopId, tarih, v, L),
      yok: (uyeId, tarih, v) => sutYokYaz(koopId, uyeId, tarih, v, true, false),
    };
    gonderiliyorAyarla(true);
    const is = koopBekleyenGonder(kim, koopId, s).then(async (r) => {
      // "Kaydedildi" telefondaki liste de yazılınca söylenir: uygulama hemen kapanırsa kutu boş görünmesin (Sürüm 5.25)
      if (r?.yazilan.length) await uygula(r.yazilan);
      if (r && !dugmede.current && r.yazilan.length + r.reddedilen) ref.current.haber(r.yazilan.length, r.reddedilen);
      if (!r || r.kaldi) zamanlayici.current?.kur(); else zamanlayici.current?.birak();
      return r?.yazilan ?? [];
    }).catch(() => [] as KoopBekleyen[]).finally(() => { yolda.current = null; gonderiliyorAyarla(false); oku(); });
    yolda.current = is;
    return is;
  }, [acik, kim, koopId, oku, uygula]);
  useEffect(() => {
    if (!acik) return;
    const t = zamanlayici.current = tekrarci(() => { if (baglantiDurumu().cevrimici) void gonder(); });
    setTaslak(koopTaslakOku(kim, koopId));
    oku();
    void gonder();
    const depo = (e: StorageEvent) => { if (e.key?.startsWith('agrovia_koop')) oku(); };
    const donus = () => { if (document.visibilityState === 'visible') { oku(); if (baglantiDurumu().cevrimici) void gonder(); } };
    const geldi = internetGelince(() => { void gonder().then(() => ref.current.tazele()); });
    window.addEventListener('storage', depo);
    document.addEventListener('visibilitychange', donus);
    return () => { t.kapat(); zamanlayici.current = null; geldi(); window.removeEventListener('storage', depo); document.removeEventListener('visibilitychange', donus); bekleyenAyarla(0); sorunluAyarla(0); };
  }, [acik, kim, koopId, gonder, oku]);

  const kaydet = useCallback<KoopKuyruk['kaydet']>(async (L) => {
    const alinmayan = koopBekleyenEkle(kim, koopId, L);
    if (alinmayan.length === L.length) return null;
    oku();
    const no = new Set(L.map(kayitNo));
    let yazilan: KoopBekleyen[] = [];
    // Çekim zayıfsa düğme uzun süre beklemesin: kayıt zaten telefonda, gönderim arkada sürer
    dugmede.current = true;
    if (baglantiDurumu().cevrimici) await Promise.race([gonder().then((Y) => { yazilan = Y.filter((x) => no.has(kayitNo(x))); }), bekle(10_000)]);
    dugmede.current = false;
    zamanlayici.current?.kur(true);
    const K = koopBekleyenler(kim, koopId).filter((x) => no.has(kayitNo(x))), reddedilen = K.filter((x) => x.neden).length;
    return { yazilan, telefonda: K.length - reddedilen, reddedilen, alinmayan };
  }, [kim, koopId, oku, gonder]);
  const ayir = useCallback((L: YeniKayit[]) => { const t = !koopBekleyenEkle(kim, koopId, L).length; oku(); return t; }, [kim, koopId, oku]);
  const sil = useCallback(async (x: KoopBekleyen) => {
    const r = await koopBekleyenSil(kim, koopId, kayitNo(x));
    oku();
    return r === 'silindi' ? null : r === 'gonderiliyor' ? 'Silinmedi: kayıt şu an gönderiliyor. Az sonra yeniden bakın.' : 'Telefondan silinemedi; kayıt yerinde duruyor.';
  }, [kim, koopId, oku]);
  const yeniden = useCallback(async (x: KoopBekleyen) => { koopYenidenSirala(kim, koopId, kayitNo(x)); oku(); await gonder(); }, [kim, koopId, oku, gonder]);
  const taslakRef = useRef(taslak);
  taslakRef.current = taslak;
  const taslakYaz = useCallback((f: (t: Taslak) => Taslak) => {
    const y = f(taslakRef.current);
    koopTaslakYaz(kim, koopId, taslakRef.current, y);
    taslakRef.current = y; setTaslak(y);
  }, [kim, koopId]);
  const kat = useCallback((s: SunucuSutu) => koopBekleyenKat(s, liste), [liste]);
  /** Sunucudan taze veri geldi: aynı miktarla kayıtlı olanlar telefondan kalkar */
  const tazeGeldi = useCallback((s: SunucuSutu) => { if (acik && koopYazilmislariKaldir(kim, koopId, s)) oku(); }, [acik, kim, koopId, oku]);
  return useMemo(() => ({ kuyruk: { liste, kaydet, ayir, sil, yeniden, taslak, taslakYaz, kat }, tazeGeldi }), [liste, kaydet, ayir, sil, yeniden, taslak, taslakYaz, kat, tazeGeldi]);
}

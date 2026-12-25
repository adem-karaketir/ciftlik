/** Yalnız testler için: milk_days (sürümlü), cow_milk_records ve ilgili işlevleri bellekte taklit eden küçük sunucu (Sürüm 4.92; 4.93'te SQL ile aynı kural) */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { r1 } from '../lib/format';
type Satir = Record<string, any>;
export interface SahteAyar { surumluVar: boolean; /** 76. dosya çalıştırılmış */ kural76: boolean; /** 78 ve 79. dosya çalıştırılmış */ kural79: boolean; /** 82. dosya çalıştırılmış */ kural82: boolean; /** 89. dosya çalıştırılmış */ kural89: boolean; /** bir istekte dönen en çok satır */ satirSiniri: number; hata: { message: string; code?: string } | null; /** yazıldıktan sonra cevap kaybolur */ cevapKaybi: boolean; /** okuma ile yazma arasına giren başka telefon */ araya: (() => void) | null }

export function sahteSunucu() {
  const gun: Satir[] = [], olcum: Satir[] = [], tedavi: Satir[] = [], cagri: string[] = [];
  const ayar: SahteAyar = { surumluVar: true, kural76: true, kural79: true, kural82: true, kural89: true, satirSiniri: 1000, hata: null, cevapKaybi: false, araya: null };
  const VARSAYILAN = { sabah_l: null, aksam_l: null, toplam_l: 0, buzagi_l: 0, harici_l: 0, dokulen_l: 0, ilacli_l: 0, tek_giris: false, ilacli_ayri_onay: false, notlar: null };
  const gunBul = (t: string) => gun.find((x) => x.tarih === t);
  const gunYaz = (s: Satir) => { const e = gunBul(s.tarih); if (e) Object.assign(e, s, { version: e.version + 1 }); else gun.push({ ...VARSAYILAN, ...s, version: 1 }); };
  const olcumYaz = (L: Satir[]) => L.forEach((s) => { const y = { ...s, litre: s.litre == null ? null : r1(s.litre) }, e = olcum.find((x) => x.animal_id === s.animal_id && x.tarih === s.tarih && x.sagim === s.sagim); if (e) Object.assign(e, y); else olcum.push(y); });
  const bitir = (data: any = null) => { if (ayar.cevapKaybi) { ayar.cevapKaybi = false; return { data: null, error: { message: 'TypeError: Failed to fetch' } }; } return { data, error: null }; };
  /** 76. dosyadaki kural (kural76) ya da 54. dosyanın eski kuralı. SQL ile aynılığı supabase/tests/kayit_kaybi_2_testleri.sql'deki aynı örneklerle denetlenir. */
  const inekYaz = (a: Satir, onayli: number | null = ayar.kural79 ? null : 0) => {
    const t = a.p_tarih, e = gunBul(t);
    const say = () => { const L = olcum.filter((x) => x.tarih === t && x.litre != null), top = (f: (x: Satir) => boolean): number | null => (L.some(f) ? r1(L.filter(f).reduce((n, x) => n + x.litre, 0)) : null);
      return { n: L.length, sabah: top((x) => x.sagim === 'sabah'), aksam: top((x) => x.sagim === 'aksam'), tek: top((x) => x.sagim === 'tek') ?? 0, ilacli: top((x) => x.ilacli) ?? 0 }; };
    const o = say(), kayitli = (id: string) => olcum.find((x) => x.animal_id === id && x.tarih === t && x.sagim === a.p_sagim)?.litre ?? null;
    const degisti = a.p_olcumler.some((x: Satir) => kayitli(x.animal_id) !== (x.litre ?? null));
    const tedavili = (id: string) => ayar.kural76 && tedavi.some((x) => x.animal_id === id && x.baslangic <= t && x.sut_bekleme_bitis >= t);
    olcumYaz(a.p_olcumler.map((x: Satir) => ({ ...x, ilacli: !!x.ilacli || tedavili(x.animal_id), tarih: t, sagim: a.p_sagim })));
    const y = say(), ortak = { tarih: t, buzagi_l: a.p_buzagi, harici_l: a.p_harici, dokulen_l: a.p_dokulen, ilacli_ayri_onay: a.p_ilacli_onay, notlar: a.p_not };
    if (!ayar.kural76) {
      const eski = (s: 'sabah' | 'aksam') => y[s] ?? (e && !e.tek_giris ? e[s + '_l'] : null), sabah = eski('sabah'), aksam = eski('aksam');
      const d = { sabah, aksam, toplam: r1((sabah ?? 0) + (aksam ?? 0) + y.tek), ilacli: y.n ? y.ilacli : e?.ilacli_l ?? 0 };
      gunYaz({ ...ortak, sabah_l: d.sabah, aksam_l: d.aksam, toplam_l: d.toplam, ilacli_l: d.ilacli, tek_giris: false });
      return d;
    }
    const tekEski = !!e && (e.tek_giris || (e.sabah_l == null && e.aksam_l == null && e.toplam_l > 0 && Math.abs(e.toplam_l - o.tek) > 0.05));
    let toplu = false, kalan = false;
    const yeni = (s: 'sabah' | 'aksam') => {
      const k = !e || tekEski ? null : e[s + '_l'], elle = k != null && (o[s] == null || Math.abs(k - o[s]!) > 0.05);
      if (elle && !(a.p_sagim === s && degisti && y[s] != null)) { kalan ||= k > 0; return k; }
      toplu ||= elle && k > 0 && y[s] != null;
      return y[s];
    };
    const sabah = yeni('sabah'), aksam = yeni('aksam'), tek = tekEski && (!degisti || !y.n), ei = e?.ilacli_l ?? 0;
    toplu ||= tekEski && !tek && e!.toplam_l > 0;
    const d = { sabah, aksam, toplam: tek ? e!.toplam_l : r1((sabah ?? 0) + (aksam ?? 0) + y.tek), ilacli: Math.max(!toplu ? r1(y.ilacli + Math.max(0, ei - o.ilacli)) : kalan ? Math.max(y.ilacli, ei) : y.ilacli, Math.min(ei, onayli ?? ei)), tek, kural: ayar.kural79 ? 79 : 76 };
    gunYaz({ ...ortak, sabah_l: sabah, aksam_l: aksam, toplam_l: d.toplam, ilacli_l: d.ilacli, tek_giris: tek });
    return d;
  };
  const olcumIlacli = (t: string) => r1(olcum.filter((x) => x.tarih === t && x.ilacli).reduce((n, x) => n + (x.litre ?? 0), 0));
  /** 79. dosyanın milk_days tetikleyicisi: onaysız azalan ilaçlı süt eski miktarında kalır, sığmıyorsa hata */
  const koru = (e: Satir, v: Satir): any => {
    if (!ayar.kural79 || v.ilacli_l == null || v.ilacli_l >= e.ilacli_l) return null;
    const y = { ...e, ...v };
    return y.toplam_l < y.buzagi_l + y.harici_l + y.dokulen_l + e.ilacli_l ? { code: 'P0001', message: `Bu gün için ${e.ilacli_l} L ilaçlı süt ayrılmış; ayrılan süt günün toplamını aşıyor.` } : (v.ilacli_l = e.ilacli_l, null);
  };
  /** 81. dosya: yeni günün ilaçlı sütü ölçümlerdekinin altında kalmaz */
  const yeniGun = (v: Satir): any => {
    const o = olcumIlacli(v.tarih), y = { ...VARSAYILAN, ...v };
    if (!ayar.kural79 || o <= y.ilacli_l) return null;
    return y.toplam_l < y.buzagi_l + y.harici_l + y.dokulen_l + o ? { code: 'P0001', message: `Bu günün inek ölçümlerinde ${o} L ilaçlı süt var.` } : (v.ilacli_l = o, null);
  };
  const girdi = () => { const f = ayar.araya; ayar.araya = null; f?.(); };
  const sorgu = (t: string) => {
    const kosul: [string, any][] = [];
    let aralik: [number, number] = [0, Infinity], say = false;
    let is: 'oku' | 'insert' | 'update' | 'upsert' = 'oku', veri: any = null;
    const uy = (x: Satir) => kosul.every(([k, v]) => k === 'farm_id' || x[k] === v);
    const kos = () => {
      cagri.push(`${t}:${is}`);
      if (is === 'oku') { const L = (t === 'milk_days' ? gun : olcum).filter(uy); return { data: L.slice(aralik[0], Math.min(aralik[1] + 1, aralik[0] + ayar.satirSiniri)).map((x) => ({ ...x })), error: null, count: say ? L.length : null }; }
      girdi();
      if (ayar.hata) return { data: null, error: ayar.hata };
      if (t === 'cow_milk_records') { // 82. dosya: ilaçlı ölçüm var olan güne de işler; sığmıyorsa hiçbir şey yazılmaz
        const L: Satir[] = Array.isArray(veri) ? veri : [veri], eski = olcum.map((x) => ({ ...x }));
        olcumYaz(L);
        if (ayar.kural82) for (const g of new Set(L.map((x) => x.tarih as string))) {
          const e = gunBul(g), y: Satir | null = e ? { ...e } : null, h = y && yeniGun(y);
          if (h) { olcum.length = 0; olcum.push(...eski); return { data: null, error: h }; }
          if (e && y!.ilacli_l > e.ilacli_l) gunYaz({ tarih: g, ilacli_l: y!.ilacli_l });
        }
        return bitir();
      }
      if (is === 'upsert') { const e = gunBul(veri.tarih), h = yeniGun(veri) ?? (e && koru(e, veri)); if (h) return { data: null, error: h }; gunYaz(veri); return bitir(); }
      if (is === 'insert') { if (gunBul(veri.tarih)) return { data: null, error: { code: '23505', message: 'duplicate key' } }; const h = yeniGun(veri); if (h) return { data: null, error: h }; gunYaz(veri); return bitir(); }
      const L = gun.filter(uy); for (const x of L) { const h = koru(x, veri); if (h) return { data: null, error: h }; } if (ayar.kural82) for (const x of L) { const y = { ...x, ...veri }, h = yeniGun(y); if (h) return { data: null, error: h }; if (y.ilacli_l > (veri.ilacli_l ?? x.ilacli_l)) veri.ilacli_l = y.ilacli_l; } L.forEach((x) => gunYaz({ tarih: x.tarih, ...veri })); return bitir(L.map((x) => ({ id: x.tarih })));
    };
    const q: any = {
      select: (_s?: string, o?: { count?: string }) => { say = !!o?.count; return q; }, limit: () => q, order: () => q, range: (a: number, b: number) => { aralik = [a, b]; return q; }, eq: (k: string, v: any) => { kosul.push([k, v]); return q; },
      insert: (v: any) => { is = 'insert'; veri = v; return q; }, update: (v: any) => { is = 'update'; veri = v; return q; }, upsert: (v: any) => { is = 'upsert'; veri = v; return q; },
      then: (f: any, r: any) => Promise.resolve().then(kos).then(f, r),
    };
    return q;
  };
  const rpc = async (fn: string, a: Satir) => {
    cagri.push(fn);
    if (fn === 'inek_sut_kaydet_surumlu' || fn === 'inek_sut_kaydet_onayli') {
      const onayli = fn === 'inek_sut_kaydet_onayli';
      if (!ayar.surumluVar || (onayli && !ayar.kural79)) return { data: null, error: { code: 'PGRST202', message: 'Could not find the function' } };
      girdi();
      if (ayar.hata) return { data: null, error: ayar.hata };
      if ((gunBul(a.p_tarih)?.version ?? 0) !== a.p_surum) return { data: null, error: { code: 'PT409', message: 'değişti' } };
      return bitir(onayli ? inekYaz(a, a.p_ilacli) : inekYaz(a));
    }
    if (fn === 'gun_sut_kaydet_onayli' && ayar.kural79) {
      girdi();
      if (ayar.hata) return { data: null, error: ayar.hata };
      if ((gunBul(a.p_tarih)?.version ?? 0) !== a.p_surum) return { data: null, error: { code: 'PT409', message: 'değişti' } };
      if (r1(a.p_ilacli) < olcumIlacli(a.p_tarih)) return { data: null, error: { code: 'P0001', message: 'Önce ineklerin ölçümünü düzeltin.' } };
      gunYaz({ tarih: a.p_tarih, sabah_l: a.p_sabah, aksam_l: a.p_aksam, toplam_l: a.p_toplam, buzagi_l: a.p_buzagi, harici_l: a.p_harici, dokulen_l: a.p_dokulen, ilacli_l: a.p_ilacli, tek_giris: a.p_tek, ilacli_ayri_onay: a.p_ilacli_onay, notlar: a.p_not });
      return bitir(gunBul(a.p_tarih)!.version);
    }
    if (fn === 'gun_sut_sil' && ayar.kural89) {
      girdi();
      if (ayar.hata) return { data: null, error: ayar.hata };
      const i = gun.findIndex((x) => x.tarih === a.p_tarih);
      if (i < 0 || Math.abs(gun[i].toplam_l - a.p_toplam) > 0.05) return { data: null, error: { code: 'PT409', message: 'Bu günün kaydı bu arada değişti ya da silindi.' } };
      gun.splice(i, 1);
      const n = olcum.filter((x) => x.tarih === a.p_tarih).length;
      for (let j = olcum.length - 1; j >= 0; j--) if (olcum[j].tarih === a.p_tarih) olcum.splice(j, 1);
      return bitir(n);
    }
    if (fn === 'inek_sut_kaydet') { girdi(); if (ayar.hata) return { data: null, error: ayar.hata }; return bitir(inekYaz(a)); }
    return { data: null, error: { code: 'PGRST202', message: 'yok' } };
  };
  const sifirla = () => { gun.length = 0; olcum.length = 0; cagri.length = 0; tedavi.length = 0; Object.assign(ayar, { surumluVar: true, kural76: true, kural79: true, kural82: true, kural89: true, satirSiniri: 1000, hata: null, cevapKaybi: false, araya: null }); };
  return { istemci: { from: sorgu, rpc } as any, gun, olcum, tedavi, cagri, ayar, gunYaz, olcumYaz, inekYaz, sifirla };
}

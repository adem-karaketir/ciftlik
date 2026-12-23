/** Yalnız testler için: milk_days (sürümlü), cow_milk_records ve ilgili işlevleri bellekte taklit eden küçük sunucu (Sürüm 4.92) */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Satir = Record<string, any>;
export interface SahteAyar { surumluVar: boolean; hata: { message: string; code?: string } | null; /** yazıldıktan sonra cevap kaybolur */ cevapKaybi: boolean; /** okuma ile yazma arasına giren başka telefon */ araya: (() => void) | null }

export function sahteSunucu() {
  const gun: Satir[] = [], olcum: Satir[] = [], cagri: string[] = [];
  const ayar: SahteAyar = { surumluVar: true, hata: null, cevapKaybi: false, araya: null };
  const VARSAYILAN = { sabah_l: null, aksam_l: null, toplam_l: 0, buzagi_l: 0, harici_l: 0, dokulen_l: 0, ilacli_l: 0, tek_giris: false, ilacli_ayri_onay: false, notlar: null };
  const gunBul = (t: string) => gun.find((x) => x.tarih === t);
  const gunYaz = (s: Satir) => { const e = gunBul(s.tarih); if (e) Object.assign(e, s, { version: e.version + 1 }); else gun.push({ ...VARSAYILAN, ...s, version: 1 }); };
  const olcumYaz = (L: Satir[]) => L.forEach((s) => { const e = olcum.find((x) => x.animal_id === s.animal_id && x.tarih === s.tarih && x.sagim === s.sagim); if (e) Object.assign(e, s); else olcum.push({ ...s }); });
  const bitir = (data: any = null) => { if (ayar.cevapKaybi) { ayar.cevapKaybi = false; return { data: null, error: { message: 'TypeError: Failed to fetch' } }; } return { data, error: null }; };
  const inekYaz = (a: Satir) => {
    olcumYaz(a.p_olcumler.map((o: Satir) => ({ ...o, tarih: a.p_tarih, sagim: a.p_sagim })));
    const L = olcum.filter((x) => x.tarih === a.p_tarih && x.litre != null), e = gunBul(a.p_tarih);
    const top = (s: string) => (L.some((x) => x.sagim === s) ? L.filter((x) => x.sagim === s).reduce((t, x) => t + x.litre, 0) : e && !e.tek_giris ? (s === 'sabah' ? e.sabah_l : e.aksam_l) : null);
    const sabah = top('sabah'), aksam = top('aksam');
    gunYaz({ tarih: a.p_tarih, sabah_l: sabah, aksam_l: aksam, toplam_l: (sabah ?? 0) + (aksam ?? 0), buzagi_l: a.p_buzagi, harici_l: a.p_harici, dokulen_l: a.p_dokulen, ilacli_l: 0, tek_giris: false, ilacli_ayri_onay: a.p_ilacli_onay, notlar: a.p_not });
  };
  const girdi = () => { const f = ayar.araya; ayar.araya = null; f?.(); };
  const sorgu = (t: string) => {
    const kosul: [string, any][] = [];
    let is: 'oku' | 'insert' | 'update' | 'upsert' = 'oku', veri: any = null;
    const uy = (x: Satir) => kosul.every(([k, v]) => k === 'farm_id' || x[k] === v);
    const kos = () => {
      cagri.push(`${t}:${is}`);
      if (is === 'oku') return { data: (t === 'milk_days' ? gun : olcum).filter(uy).map((x) => ({ ...x })), error: null };
      girdi();
      if (ayar.hata) return { data: null, error: ayar.hata };
      if (t === 'cow_milk_records') { olcumYaz(veri); return bitir(); }
      if (is === 'upsert') { gunYaz(veri); return bitir(); }
      if (is === 'insert') { if (gunBul(veri.tarih)) return { data: null, error: { code: '23505', message: 'duplicate key' } }; gunYaz(veri); return bitir(); }
      const L = gun.filter(uy); L.forEach((x) => gunYaz({ tarih: x.tarih, ...veri })); return bitir(L.map((x) => ({ id: x.tarih })));
    };
    const q: any = {
      select: () => q, limit: () => q, eq: (k: string, v: any) => { kosul.push([k, v]); return q; },
      insert: (v: any) => { is = 'insert'; veri = v; return q; }, update: (v: any) => { is = 'update'; veri = v; return q; }, upsert: (v: any) => { is = 'upsert'; veri = v; return q; },
      then: (f: any, r: any) => Promise.resolve().then(kos).then(f, r),
    };
    return q;
  };
  const rpc = async (fn: string, a: Satir) => {
    cagri.push(fn);
    if (fn === 'inek_sut_kaydet_surumlu') {
      if (!ayar.surumluVar) return { data: null, error: { code: 'PGRST202', message: 'Could not find the function' } };
      girdi();
      if (ayar.hata) return { data: null, error: ayar.hata };
      if ((gunBul(a.p_tarih)?.version ?? 0) !== a.p_surum) return { data: null, error: { code: 'PT409', message: 'değişti' } };
      inekYaz(a); return bitir();
    }
    if (fn === 'inek_sut_kaydet') { girdi(); if (ayar.hata) return { data: null, error: ayar.hata }; inekYaz(a); return bitir(); }
    return { data: null, error: { code: 'PGRST202', message: 'yok' } };
  };
  const sifirla = () => { gun.length = 0; olcum.length = 0; cagri.length = 0; Object.assign(ayar, { surumluVar: true, hata: null, cevapKaybi: false, araya: null }); };
  return { istemci: { from: sorgu, rpc } as any, gun, olcum, cagri, ayar, gunYaz, olcumYaz, inekYaz, sifirla };
}

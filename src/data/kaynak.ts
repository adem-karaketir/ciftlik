/**
 * Veri kaynakları: örnek veri (deneme modu) veya Supabase. Ekranlar yalnız `Veri` biçimini bilir.
 */
import { DEMO_FIYAT, DEMO_HAYVANLAR, DEMO_KOOP, DEMO_RASYON, DEMO_SUT, DEMO_TANK, DEMO_YEMLER, KG_L } from './demo';
import { cowArt, IRK_DESEN } from './cowArt';
import { supabase } from '../lib/supabase';
import { isoD, today } from '../lib/format';
import { uremeTuret } from '../domain/ureme';
import type { FiyatKaydi, FiyatKod, Hayvan, KoopHareket, SutGun, Tedavi, Teslimat, UremeOlay, Yem } from '../domain/types';

export type Rol = 'sahip' | 'yonetici' | 'personel';
export interface Veri {
  kaynak: 'demo' | 'supabase';
  isletme: { id: string; ad: string; rol: Rol };
  hayvanlar: Hayvan[];
  sut: Record<string, SutGun | null>;
  teslimatlar: Teslimat[];
  fiyatlar: Record<FiyatKod, FiyatKaydi[]>;
  koop: KoopHareket[];
  yemler: Yem[];
  rasyon: Record<string, Record<string, number>>;
  tank: { litre: number; kapasite: number; sayim?: Date };
  kgL: number;
}

export function demoVeri(isletmeAdi: string): Veri {
  const teslimatlar: Teslimat[] = DEMO_KOOP.filter((h) => h.tur === 'sut').reverse()
    .map((h) => ({ id: 'd' + h.id, d: h.d, teslimKg: h.mik ?? 0, kabulKg: h.mik ?? 0, bf: h.bf ?? 0, tutar: h.tutar, kgL: KG_L, isDemo: true }));
  return { kaynak: 'demo', isletme: { id: 'demo', ad: isletmeAdi, rol: 'sahip' }, hayvanlar: DEMO_HAYVANLAR, sut: DEMO_SUT, teslimatlar, fiyatlar: DEMO_FIYAT,
    koop: DEMO_KOOP, yemler: DEMO_YEMLER, rasyon: DEMO_RASYON, tank: { ...DEMO_TANK }, kgL: KG_L };
}

/** 'YYYY-AA-GG' → yerel tarih (saat dilimi kayması olmadan) */
export const tarih = (s: string) => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const tarihV = (s: string | null | undefined) => (s ? tarih(s) : undefined);
const num = (v: unknown) => (v == null ? 0 : Number(v));
const numN = (v: unknown) => (v == null ? null : Number(v));
export const URUN_KOD: Record<string, FiyatKod> = { sut: 'sut', sut_yemi: 'sutyem', besi_yemi: 'besiyem', buzagi_yemi: 'buzyem', dana_bicak: 'dana' };
const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 1000; };
export const hayvanFoto = (id: string, irk: string, dob: Date) => cowArt(IRK_DESEN[irk] ?? 'melez', hash(id), (today().getTime() - dob.getTime()) / 86400000 < 200);

export class YetkiHatasi extends Error {}

/** Hayvanın üreme durumu, son doğumu ve sağlık işareti kayıtlardan türetilir (Bölüm 15.2, 12.3) */
export function hayvanTuret(h: Omit<Hayvan, 'ureme' | 'sonDogum' | 'sutKesildi' | 'bekleme' | 'foto' | 'saglik'> & { saglikKolon: Hayvan['saglik'] }, T = today()): Hayvan {
  const { saglikKolon, ...a } = h;
  const olaylar = a.olaylar ?? [];
  const u = a.cins === 'D' ? uremeTuret(olaylar, a.dob, T)
    : { kayit: undefined, sonDogum: undefined, sutKesildi: olaylar.find((o) => o.olay === 'sutten_kesme')?.tarih };
  const ted = a.tedaviler ?? [];
  const b = ted.filter((t) => t.sutBitis && t.sutBitis >= T).sort((x, y) => y.sutBitis!.getTime() - x.sutBitis!.getTime())[0];
  const tedavide = ted.some((t) => t.baslangic <= T && (t.bitis ?? t.baslangic) >= T);
  return {
    ...a, ureme: u.kayit, sonDogum: u.sonDogum, sutKesildi: u.sutKesildi,
    saglik: b ? 'Bekleme' : tedavide ? 'Tedavide' : saglikKolon === 'Tedavide' && ted.length ? 'Sağlıklı' : saglikKolon,
    bekleme: b ? { sut: b.sutBitis!, et: b.etBitis ?? b.sutBitis!, ilac: b.ilac } : undefined,
    foto: hayvanFoto(a.id, a.irk, a.dob),
  };
}

export async function supabaseVeri(): Promise<Veri> {
  const sb = supabase!;
  const hata = (e: { message: string } | null, ne: string) => { if (e) throw new Error(`${ne} yüklenemedi: ${e.message}`); };
  const { data: kul } = await sb.auth.getUser();
  if (!kul.user) throw new YetkiHatasi('Oturum bulunamadı. Lütfen yeniden giriş yapın.');
  const { data: uye, error: e0 } = await sb.from('farm_members').select('farm_id, rol, farms(ad)').eq('user_id', kul.user.id).eq('aktif', true).limit(1).maybeSingle();
  hata(e0, 'İşletme üyeliği');
  if (!uye) throw new YetkiHatasi('Bu hesap henüz bir işletmeye bağlı değil. İşletme sahibinden sizi eklemesini isteyin.');
  const farm = uye.farm_id as string;
  const farmAd = (uye.farms as unknown as { ad: string } | null)?.ad ?? 'İşletme';
  const rol = uye.rol as Rol;
  const T = today();

  const [hay, olay, ted, sut, tes, fiy, koop, yem, ras, ayar, tank] = await Promise.all([
    sb.from('animals').select('id, kupe, kupe_gecici, isim, cinsiyet, dogum_tarihi, dogum_tahmini, irk, yasam, laktasyon, saglik, anne_id, amac, giris, notlar, cikis_tarihi, cikis_nedeni, cikis_notu, foto_yolu, is_demo').eq('farm_id', farm),
    sb.from('breeding_events').select('id, animal_id, olay, tarih, sonuc, boga, yontem, notlar').eq('farm_id', farm).order('tarih'),
    sb.from('treatments').select('id, animal_id, ilac, baslangic, bitis, sut_bekleme_bitis, et_bekleme_bitis, notlar').eq('farm_id', farm).order('baslangic', { ascending: false }),
    sb.from('milk_days').select('tarih, sabah_l, aksam_l, toplam_l, satisa_ayrilan_l, buzagi_l, harici_l, ilacli_l, dokulen_l, tek_giris, ilacli_ayri_onay, notlar').eq('farm_id', farm).order('tarih', { ascending: false }).limit(800),
    sb.from('milk_deliveries').select('id, tarih, teslim_kg, kabul_kg, kg_l, birim_fiyat, tutar, is_demo').eq('farm_id', farm).order('tarih', { ascending: false }).order('created_at', { ascending: false }).limit(120),
    sb.from('price_entries').select('urun, fiyat, gecerlilik, aciklama').eq('farm_id', farm).order('gecerlilik'),
    // Sınırlı personel cariyi göremez (RLS boş döner); sorgu yine de güvenli
    rol === 'personel' ? Promise.resolve({ data: [], error: null }) : sb.from('coop_ledger').select('tarih, tur, aciklama, miktar, birim, birim_fiyat, tutar, yem_urunu').eq('farm_id', farm).order('tarih').limit(5000),
    sb.from('v_feed_stock').select('feed_id, ad, grup, torba_kg, balya_kg, fiyat_urunu, stok_kg').eq('farm_id', farm),
    sb.from('rations').select('grup_adi, hedef, bitis, ration_items(feed_id, kg_bas_gun)').eq('farm_id', farm).eq('hedef', 'grup').is('bitis', null),
    sb.from('farm_settings').select('kg_l, tank_kapasite_l').eq('farm_id', farm).maybeSingle(),
    sb.from('v_tank').select('*').eq('farm_id', farm).maybeSingle(),
  ]);
  [[hay, 'Hayvanlar'], [olay, 'Üreme olayları'], [ted, 'Tedaviler'], [sut, 'Süt kayıtları'], [tes, 'Teslimatlar'], [fiy, 'Fiyatlar'], [koop, 'Kooperatif hareketleri'],
    [yem, 'Yem stokları'], [ras, 'Rasyonlar'], [ayar, 'Ayarlar'], [tank, 'Tank']].forEach(([r, ad]) => hata((r as { error: { message: string } | null }).error, ad as string));

  const olaylar = new Map<string, UremeOlay[]>();
  (olay.data ?? []).forEach((o) => { const L = olaylar.get(o.animal_id) ?? []; L.push({ id: o.id, olay: o.olay, tarih: tarih(o.tarih), sonuc: o.sonuc, boga: o.boga, yontem: o.yontem, notlar: o.notlar }); olaylar.set(o.animal_id, L); });
  const tedaviler = new Map<string, Tedavi[]>();
  (ted.data ?? []).forEach((t) => { const L = tedaviler.get(t.animal_id) ?? []; L.push({ id: t.id, ilac: t.ilac, baslangic: tarih(t.baslangic), bitis: tarihV(t.bitis), sutBitis: tarihV(t.sut_bekleme_bitis), etBitis: tarihV(t.et_bekleme_bitis), notlar: t.notlar ?? undefined }); tedaviler.set(t.animal_id, L); });
  const hayvanlar: Hayvan[] = (hay.data ?? []).map((r) => hayvanTuret({
    id: r.id, kupe: r.kupe, isim: r.isim ?? '', cins: r.cinsiyet, dob: tarih(r.dogum_tarihi), dogumTahmini: r.dogum_tahmini, irk: r.irk, yasam: r.yasam,
    lakt: r.laktasyon ?? undefined, saglikKolon: r.saglik, anne: r.anne_id ?? undefined, amac: r.amac ?? undefined, kupeGecici: r.kupe_gecici, isDemo: r.is_demo,
    giris: r.giris, notlar: r.notlar ?? undefined, cikis: r.cikis_tarihi ? { tarih: tarih(r.cikis_tarihi), neden: r.cikis_nedeni ?? undefined, not: r.cikis_notu ?? undefined } : undefined,
    olaylar: olaylar.get(r.id) ?? [], tedaviler: tedaviler.get(r.id) ?? [], fotoYolu: r.foto_yolu ?? undefined,
  }, T));
  // Yüklenmiş fotoğraflar: herkese kapalı depodan süreli (12 saat) bağlantı alınır
  const yollar = hayvanlar.filter((a) => a.fotoYolu).map((a) => a.fotoYolu!);
  if (yollar.length) {
    const { data: imzali } = await sb.storage.from('hayvan-foto').createSignedUrls(yollar, 60 * 60 * 12);
    const bag = new Map((imzali ?? []).filter((x) => x.signedUrl).map((x) => [x.path, x.signedUrl]));
    hayvanlar.forEach((a) => { const u = a.fotoYolu && bag.get(a.fotoYolu); if (u) a.foto = u; });
  }
  const sutGun: Record<string, SutGun | null> = {};
  (sut.data ?? []).forEach((m) => {
    sutGun[isoD(tarih(m.tarih))] = { total: num(m.toplam_l), sold: num(m.satisa_ayrilan_l), calf: num(m.buzagi_l), ext: num(m.harici_l), ilacli: num(m.ilacli_l), dokulen: num(m.dokulen_l),
      sabah: numN(m.sabah_l), aksam: numN(m.aksam_l), tek: m.tek_giris, ilacliOnay: m.ilacli_ayri_onay, not: m.notlar ?? undefined };
  });
  const teslimatlar: Teslimat[] = (tes.data ?? []).map((t) => ({ id: t.id, d: tarih(t.tarih), teslimKg: num(t.teslim_kg), kabulKg: num(t.kabul_kg), bf: num(t.birim_fiyat), tutar: num(t.tutar), kgL: num(t.kg_l), isDemo: t.is_demo }));
  const fiyatlar = { sut: [], sutyem: [], besiyem: [], buzyem: [], dana: [] } as Record<FiyatKod, FiyatKaydi[]>;
  (fiy.data ?? []).forEach((p) => { const k = URUN_KOD[p.urun]; if (k) fiyatlar[k].push({ d: tarih(p.gecerlilik), p: num(p.fiyat), not: p.aciklama ?? undefined }); });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const koopL: KoopHareket[] = ((koop.data ?? []) as any[]).map((h, i) => ({ id: i + 1, d: tarih(h.tarih), tur: h.tur, ac: h.aciklama, tutar: num(h.tutar),
    mik: h.miktar == null ? undefined : num(h.miktar), birim: h.birim ?? undefined, bf: h.birim_fiyat == null ? undefined : num(h.birim_fiyat), yemKod: h.yem_urunu ? URUN_KOD[h.yem_urunu] : undefined }));
  const yemler: Yem[] = (yem.data ?? []).map((y) => ({ id: y.feed_id, ad: y.ad, grup: y.grup, kg: num(y.stok_kg), torbaKg: y.torba_kg ?? undefined, balyaKg: y.balya_kg ?? undefined,
    fiyatKod: y.fiyat_urunu ? URUN_KOD[y.fiyat_urunu] : undefined, ortKgFiyat: 0 }));
  const rasyon: Record<string, Record<string, number>> = {};
  (ras.data ?? []).forEach((r) => { rasyon[r.grup_adi!] = Object.fromEntries(((r.ration_items as unknown as { feed_id: string; kg_bas_gun: number }[]) ?? []).map((i) => [i.feed_id, num(i.kg_bas_gun)])); });
  return {
    kaynak: 'supabase', isletme: { id: farm, ad: farmAd, rol }, hayvanlar, sut: sutGun, teslimatlar, fiyatlar, koop: koopL, yemler, rasyon,
    tank: { litre: Math.round(num(tank.data?.tank_l) * 10) / 10, kapasite: num(ayar.data?.tank_kapasite_l) || 1500, sayim: tank.data?.tank_sayim_zamani ? new Date(tank.data.tank_sayim_zamani) : undefined },
    kgL: num(ayar.data?.kg_l) || 1.03,
  };
}

/**
 * Veri kaynakları: örnek veri (deneme modu) veya Supabase. Ekranlar yalnız `Veri` biçimini bilir.
 */
import { DEMO_FIYAT, DEMO_HAYVANLAR, DEMO_KOOP, DEMO_RASYON, DEMO_SUT, DEMO_TANK, DEMO_YEMLER, KG_L } from './demo';
import { cowArt, IRK_DESEN } from './cowArt';
import { supabase } from '../lib/supabase';
import { isoD, today } from '../lib/format';
import { uremeTuret } from '../domain/ureme';
import type { FiyatKaydi, FiyatKod, Hayvan, KoopHareket, SutGun, UremeOlay, Yem } from '../domain/types';

export type Rol = 'sahip' | 'yonetici' | 'personel';
export interface Veri {
  kaynak: 'demo' | 'supabase';
  isletme: { id: string; ad: string; rol: Rol };
  hayvanlar: Hayvan[];
  sut: Record<string, SutGun | null>;
  fiyatlar: Record<FiyatKod, FiyatKaydi[]>;
  koop: KoopHareket[];
  yemler: Yem[];
  rasyon: Record<string, Record<string, number>>;
  tank: { litre: number; kapasite: number };
  kgL: number;
}

export function demoVeri(isletmeAdi: string): Veri {
  return { kaynak: 'demo', isletme: { id: 'demo', ad: isletmeAdi, rol: 'sahip' }, hayvanlar: DEMO_HAYVANLAR, sut: DEMO_SUT, fiyatlar: DEMO_FIYAT,
    koop: DEMO_KOOP, yemler: DEMO_YEMLER, rasyon: DEMO_RASYON, tank: DEMO_TANK, kgL: KG_L };
}

/** 'YYYY-AA-GG' → yerel tarih (saat dilimi kayması olmadan) */
const tarih = (s: string) => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const num = (v: unknown) => (v == null ? 0 : Number(v));
const URUN_KOD: Record<string, FiyatKod> = { sut: 'sut', sut_yemi: 'sutyem', besi_yemi: 'besiyem', buzagi_yemi: 'buzyem', dana_bicak: 'dana' };
const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 1000; };

export class YetkiHatasi extends Error {}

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
  const T = today();

  const [hay, olay, ted, sut, fiy, koop, yem, ras, ayar, tank] = await Promise.all([
    sb.from('animals').select('id, kupe, kupe_gecici, isim, cinsiyet, dogum_tarihi, irk, yasam, laktasyon, saglik, anne_id, amac, foto_yolu, is_demo').eq('farm_id', farm),
    sb.from('breeding_events').select('animal_id, olay, tarih, sonuc, boga').eq('farm_id', farm).order('tarih'),
    sb.from('treatments').select('animal_id, ilac, bitis, sut_bekleme_bitis, et_bekleme_bitis').eq('farm_id', farm),
    sb.from('milk_days').select('tarih, toplam_l, satisa_ayrilan_l, buzagi_l, harici_l, ilacli_l, dokulen_l').eq('farm_id', farm).order('tarih', { ascending: false }).limit(800),
    sb.from('price_entries').select('urun, fiyat, gecerlilik, aciklama').eq('farm_id', farm).order('gecerlilik'),
    sb.from('coop_ledger').select('tarih, tur, aciklama, miktar, birim, birim_fiyat, tutar, yem_urunu').eq('farm_id', farm).order('tarih').limit(5000),
    sb.from('v_feed_stock').select('feed_id, ad, grup, torba_kg, balya_kg, fiyat_urunu, stok_kg').eq('farm_id', farm),
    sb.from('rations').select('grup_adi, hedef, bitis, ration_items(feed_id, kg_bas_gun)').eq('farm_id', farm).eq('hedef', 'grup').is('bitis', null),
    sb.from('farm_settings').select('kg_l, tank_kapasite_l').eq('farm_id', farm).maybeSingle(),
    sb.from('v_tank').select('tank_l').eq('farm_id', farm).maybeSingle(),
  ]);
  [[hay, 'Hayvanlar'], [olay, 'Üreme olayları'], [ted, 'Tedaviler'], [sut, 'Süt kayıtları'], [fiy, 'Fiyatlar'], [koop, 'Kooperatif hareketleri'],
    [yem, 'Yem stokları'], [ras, 'Rasyonlar'], [ayar, 'Ayarlar'], [tank, 'Tank']].forEach(([r, ad]) => hata((r as { error: { message: string } | null }).error, ad as string));

  const olaylar = new Map<string, UremeOlay[]>();
  (olay.data ?? []).forEach((o) => { const L = olaylar.get(o.animal_id) ?? []; L.push({ olay: o.olay, tarih: tarih(o.tarih), sonuc: o.sonuc, boga: o.boga }); olaylar.set(o.animal_id, L); });
  const hayvanlar: Hayvan[] = (hay.data ?? []).map((r) => {
    const dob = tarih(r.dogum_tarihi);
    const u = r.cinsiyet === 'D' ? uremeTuret(olaylar.get(r.id) ?? [], dob, T) : { kayit: undefined, sonDogum: undefined, sutKesildi: (olaylar.get(r.id) ?? []).find((o) => o.olay === 'sutten_kesme')?.tarih };
    const b = (ted.data ?? []).filter((t) => t.animal_id === r.id && t.sut_bekleme_bitis && tarih(t.sut_bekleme_bitis) >= T)
      .sort((a, c) => (a.sut_bekleme_bitis! < c.sut_bekleme_bitis! ? 1 : -1))[0];
    return {
      id: r.id, kupe: r.kupe, isim: r.isim ?? '', cins: r.cinsiyet, dob, irk: r.irk, yasam: r.yasam, lakt: r.laktasyon ?? undefined,
      ureme: u.kayit, sonDogum: u.sonDogum, sutKesildi: u.sutKesildi, saglik: b ? 'Bekleme' : r.saglik,
      bekleme: b ? { sut: tarih(b.sut_bekleme_bitis!), et: tarih(b.et_bekleme_bitis ?? b.sut_bekleme_bitis!), ilac: b.ilac } : undefined,
      anne: r.anne_id ?? undefined, amac: r.amac ?? undefined, kupeGecici: r.kupe_gecici, isDemo: r.is_demo,
      foto: cowArt(IRK_DESEN[r.irk] ?? 'melez', hash(r.id), diffGunKucuk(dob, T)),
    } as Hayvan;
  });
  const sutGun: Record<string, SutGun | null> = {};
  (sut.data ?? []).forEach((m) => { sutGun[isoD(tarih(m.tarih))] = { total: num(m.toplam_l), sold: num(m.satisa_ayrilan_l), calf: num(m.buzagi_l), ext: num(m.harici_l), ilacli: num(m.ilacli_l), dokulen: num(m.dokulen_l) }; });
  const fiyatlar = { sut: [], sutyem: [], besiyem: [], buzyem: [], dana: [] } as Record<FiyatKod, FiyatKaydi[]>;
  (fiy.data ?? []).forEach((p) => { const k = URUN_KOD[p.urun]; if (k) fiyatlar[k].push({ d: tarih(p.gecerlilik), p: num(p.fiyat), not: p.aciklama ?? undefined }); });
  const koopL: KoopHareket[] = (koop.data ?? []).map((h, i) => ({ id: i + 1, d: tarih(h.tarih), tur: h.tur, ac: h.aciklama, tutar: num(h.tutar),
    mik: h.miktar == null ? undefined : num(h.miktar), birim: h.birim ?? undefined, bf: h.birim_fiyat == null ? undefined : num(h.birim_fiyat), yemKod: h.yem_urunu ? URUN_KOD[h.yem_urunu] : undefined }));
  const yemler: Yem[] = (yem.data ?? []).map((y) => ({ id: y.feed_id, ad: y.ad, grup: y.grup, kg: num(y.stok_kg), torbaKg: y.torba_kg ?? undefined, balyaKg: y.balya_kg ?? undefined,
    fiyatKod: y.fiyat_urunu ? URUN_KOD[y.fiyat_urunu] : undefined, ortKgFiyat: 0 }));
  const rasyon: Record<string, Record<string, number>> = {};
  (ras.data ?? []).forEach((r) => { rasyon[r.grup_adi!] = Object.fromEntries(((r.ration_items as unknown as { feed_id: string; kg_bas_gun: number }[]) ?? []).map((i) => [i.feed_id, num(i.kg_bas_gun)])); });
  return {
    kaynak: 'supabase', isletme: { id: farm, ad: farmAd, rol: uye.rol as Rol }, hayvanlar, sut: sutGun, fiyatlar, koop: koopL, yemler, rasyon,
    tank: { litre: Math.round(num(tank.data?.tank_l)), kapasite: num(ayar.data?.tank_kapasite_l) || 1500 }, kgL: num(ayar.data?.kg_l) || 1.03,
  };
}
const diffGunKucuk = (dob: Date, T: Date) => (T.getTime() - dob.getTime()) / 86400000 < 200;

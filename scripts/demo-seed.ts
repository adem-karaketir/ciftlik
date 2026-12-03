/**
 * Örnek veri setini (src/data/demo.ts) Supabase'e yüklenecek SQL'e çevirir.
 * Tüm kayıtlar is_demo = true olarak işaretlenir; "Demo verilerini temizle" yalnız bunları siler (Bölüm 40.2).
 * Kullanım: npm run seed:demo  → supabase/seed/demo.sql
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { DEMO_FIYAT, DEMO_HAYVANLAR, DEMO_KOOP, DEMO_RASYON, DEMO_SUT, DEMO_YEMLER, KG_L } from '../src/data/demo';
import { addDays, isoD, today } from '../src/lib/format';
import type { FiyatKod } from '../src/domain/types';

const FARM = '0a000000-0000-4000-8000-000000000001';
const q = (v: unknown): string => (v == null ? 'null' : typeof v === 'number' ? String(v) : typeof v === 'boolean' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const d = (x: Date) => q(isoD(x));
const hayvanId = (n: number) => `0b000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const yemId = (n: number) => `0c000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const URUN: Record<FiyatKod, string> = { sut: 'sut', sutyem: 'sut_yemi', besiyem: 'besi_yemi', buzyem: 'buzagi_yemi', dana: 'dana_bicak' };
const T = today();
const L: string[] = [];
L.push('-- Agrovia örnek veri seti (otomatik üretildi: ' + new Date().toISOString() + ')', 'begin;');
L.push(`insert into public.farms (id, ad) values (${q(FARM)}, 'Yeşilova Çiftliği') on conflict (id) do nothing;`);
L.push(`update public.farm_settings set kg_l = ${KG_L} where farm_id = ${q(FARM)};`);
L.push(`delete from public.milk_deliveries where farm_id = ${q(FARM)} and is_demo; -- yeniden yükleme için`);
L.push(`delete from public.coop_ledger where farm_id = ${q(FARM)} and is_demo; -- yeniden yükleme için (kapalı ay yoksa)`);

// Hayvanlar: önce annesi olmayanlar, sonra yavrular (anne_id yabancı anahtarı)
const sirali = [...DEMO_HAYVANLAR].sort((a, b) => (a.anne ? 1 : 0) - (b.anne ? 1 : 0));
for (const a of sirali) {
  const saglik = a.saglik;
  L.push(`insert into public.animals (id, farm_id, kupe, kupe_gecici, isim, cinsiyet, dogum_tarihi, irk, yasam, laktasyon, saglik, anne_id, amac, is_demo) values (${q(hayvanId(Number(a.id)))}, ${q(FARM)}, ${q(a.kupe)}, ${a.kupeGecici ? 'true' : 'false'}, ${q(a.isim)}, ${q(a.cins)}, ${d(a.dob)}, ${q(a.irk)}, ${q(a.yasam)}, ${q(a.lakt ?? null)}, ${q(saglik)}, ${a.anne ? q(hayvanId(Number(a.anne))) : 'null'}, ${q(a.amac ?? null)}, true) on conflict (farm_id, kupe) do nothing;`);
}
// Üreme olayları: durum olaylardan türetilir
const ev = (aid: string, olay: string, t: Date, sonuc: string | null = null, boga: string | null = null) =>
  L.push(`insert into public.breeding_events (farm_id, animal_id, olay, tarih, sonuc, boga, yontem, is_demo) values (${q(FARM)}, ${q(hayvanId(Number(aid)))}, ${q(olay)}, ${d(t)}, ${q(sonuc)}, ${q(boga)}, ${olay === 'tohumlama' ? "'suni'" : 'null'}, true);`);
for (const a of DEMO_HAYVANLAR) {
  if (a.sonDogum) ev(a.id, 'dogum', a.sonDogum);
  const u = a.ureme;
  if (!u) continue;
  if (u.d === 'gebe') { ev(a.id, 'tohumlama', u.t, null, u.baba ?? null); const k = addDays(u.t, 40); if (k <= T) ev(a.id, 'gebelik_kontrol', k, 'gebe'); }
  if (u.d === 'tohum') ev(a.id, 'tohumlama', u.t, null, u.baba ?? null);
  if (u.d === 'bos' && u.sorunlu) { const base = u.kizginlik ?? T; [84, 63, 42].forEach((g) => ev(a.id, 'tohumlama', addDays(base, -g), 'tutmadi')); }
  if (u.d === 'bos' && u.kizginlik) ev(a.id, 'kizginlik', u.kizginlik);
  if (a.sutKesildi) ev(a.id, 'sutten_kesme', a.sutKesildi);
}
// Tedaviler ve bekleme süreleri
for (const a of DEMO_HAYVANLAR) {
  if (a.bekleme) L.push(`insert into public.treatments (farm_id, animal_id, ilac, baslangic, sut_bekleme_bitis, et_bekleme_bitis, is_demo) values (${q(FARM)}, ${q(hayvanId(Number(a.id)))}, ${q(a.bekleme.ilac)}, ${d(addDays(T, -3))}, ${d(a.bekleme.sut)}, ${d(a.bekleme.et)}, true);`);
  else if (a.saglik === 'Tedavide') L.push(`insert into public.treatments (farm_id, animal_id, ilac, baslangic, bitis, is_demo) values (${q(FARM)}, ${q(hayvanId(Number(a.id)))}, 'Antibiyotik (enjeksiyon)', ${d(addDays(T, -2))}, ${d(addDays(T, 2))}, true);`);
}
// Günlük süt
const sut = Object.entries(DEMO_SUT).filter(([, v]) => v).map(([k, v]) => `(${q(FARM)}, ${q(k)}, ${v!.total}, ${v!.calf}, ${v!.ext}, ${v!.dokulen}, ${v!.ilacli}, ${v!.ilacli > 0}, true)`);
for (let i = 0; i < sut.length; i += 100)
  L.push(`insert into public.milk_days (farm_id, tarih, toplam_l, buzagi_l, harici_l, dokulen_l, ilacli_l, ilacli_ayri_onay, is_demo) values\n${sut.slice(i, i + 100).join(',\n')}\non conflict (farm_id, tarih) do nothing;`);
// Fiyat listeleri
for (const [k, liste] of Object.entries(DEMO_FIYAT) as [FiyatKod, { d: Date; p: number; not?: string }[]][])
  for (const e of liste) L.push(`insert into public.price_entries (farm_id, urun, torba_kg, fiyat, gecerlilik, kaynak, aciklama, is_demo) values (${q(FARM)}, ${q(URUN[k])}, ${k.endsWith('yem') ? 50 : 'null'}, ${e.p}, ${d(e.d)}, ${k === 'dana' ? "'ukon'" : "'kooperatif_duyurusu'"}, ${q(e.not ?? null)}, true) on conflict do nothing;`);
// Süt teslimatları: cariye "süt alacağı" satırını veritabanı tetikleyicisi yazar (migrations/20261203000001)
const teslim = DEMO_KOOP.filter((h) => h.tur === 'sut').map((h) => `(${q(FARM)}, ${d(h.d)}, ${h.mik}, ${h.mik}, ${KG_L}, ${h.bf}, true)`);
for (let i = 0; i < teslim.length; i += 100)
  L.push(`insert into public.milk_deliveries (farm_id, tarih, teslim_kg, kabul_kg, kg_l, birim_fiyat, is_demo) values\n${teslim.slice(i, i + 100).join(',\n')};`);
// Tank: son teslimattan sonra satışa ayrılan süt kadar
L.push(`update public.farm_settings s set tank_sayim_zamani = now(), tank_sayim_l = coalesce((select sum(m.satisa_ayrilan_l) from public.milk_days m where m.farm_id = s.farm_id and m.tarih > (select max(x.tarih) from public.milk_deliveries x where x.farm_id = s.farm_id)), 0) where s.farm_id = ${q(FARM)};`);
// Kooperatif cari (süt satırları hariç: teslimatlardan gelir)
const koop = DEMO_KOOP.filter((h) => h.tur !== 'sut').map((h) => `(${q(FARM)}, ${d(h.d)}, ${q(h.tur)}, ${q(h.ac)}, ${h.mik ?? 'null'}, ${q(h.birim ?? null)}, ${h.bf ?? 'null'}, ${h.tutar}, ${h.yemKod ? q(URUN[h.yemKod]) : 'null'}, true)`);
for (let i = 0; i < koop.length; i += 100)
  L.push(`insert into public.coop_ledger (farm_id, tarih, tur, aciklama, miktar, birim, birim_fiyat, tutar, yem_urunu, is_demo) values\n${koop.slice(i, i + 100).join(',\n')};`);
// Yemler, açılış stokları, rasyonlar
for (const y of DEMO_YEMLER) {
  L.push(`insert into public.feeds (id, farm_id, ad, grup, torba_kg, balya_kg, fiyat_urunu, is_demo) values (${q(yemId(Number(y.id)))}, ${q(FARM)}, ${q(y.ad)}, ${q(y.grup)}, ${y.torbaKg ?? 'null'}, ${y.balyaKg ?? 'null'}, ${y.fiyatKod ? q(URUN[y.fiyatKod]) : 'null'}, true) on conflict (farm_id, ad) do nothing;`);
  L.push(`insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg, birim_fiyat_kg, kaynak, is_demo) values (${q(FARM)}, ${q(yemId(Number(y.id)))}, ${d(T)}, 'duzeltme', ${y.kg}, ${y.ortKgFiyat}, 'acilis_stoku', true);`);
}
for (const [grup, kalemler] of Object.entries(DEMO_RASYON)) {
  L.push(`with r as (insert into public.rations (farm_id, hedef, grup_adi, baslangic, is_demo) values (${q(FARM)}, 'grup', ${q(grup)}, ${d(addDays(T, -30))}, true) returning id)
insert into public.ration_items (ration_id, feed_id, kg_bas_gun) select r.id, v.feed_id::uuid, v.kg from r, (values ${Object.entries(kalemler).map(([fid, kg]) => `(${q(yemId(Number(fid)))}, ${kg})`).join(', ')}) as v(feed_id, kg);`);
}
L.push('commit;');
mkdirSync('supabase/seed', { recursive: true });
writeFileSync('supabase/seed/demo.sql', L.join('\n') + '\n');
console.log(`supabase/seed/demo.sql yazıldı: ${DEMO_HAYVANLAR.length} hayvan, ${sut.length} süt günü, ${teslim.length} teslimat, ${koop.length} diğer cari hareket`);

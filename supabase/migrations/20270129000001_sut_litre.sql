-- Agrovia 61. veritabanı dosyası (Sürüm 4.46) – Sütte yalnız litre.
-- İşletme sahibinin kararı (16 Aralık 2026): sütte kilogram hesabı kalkar; çiftlikte, teslimatta, kooperatifte,
-- fiyatta, karnede ve raporlarda süt yalnız LİTRE olarak tutulur ve gösterilir (tank terazisi de litre gösteriyor).
-- * Sütün litre-kilogram katsayısı (kg_l) her işletmede 1 yapılır ve yeni işletmeler için varsayılan 1 olur.
--   Böylece tank, teslimat ve kooperatif ölçümü aynı sayıyı kullanır (1 L = 1 birim); tutar = litre × ₺/L.
-- * Kayıtlı teslimatların katsayısı da 1 yapılır; tanktaki süt hesabı (teslim / kg_l) litreyle aynı olur.
-- * Sütün miktar sütunlarının adları (teslim_kg, kabul_kg, kooperatif_sut.kg …) değişmez; içlerindeki sayı litredir.
-- * Kayıtlı miktar ve fiyatlara dokunulmaz (o güne kadar girilen sayılar litre kabul edilir).
-- Tekrar çalıştırılabilir. 60. dosyadan sonra çalıştırılır.

alter table public.farm_settings alter column kg_l set default 1.000;
update public.farm_settings set kg_l = 1.000 where kg_l is distinct from 1.000;
update public.milk_deliveries set kg_l = 1.000 where kg_l is distinct from 1.000;

comment on column public.farm_settings.kg_l is 'Sürüm 4.46: süt yalnız litre; her zaman 1 (eski litre-kg katsayısı).';
comment on column public.milk_deliveries.teslim_kg is 'Teslim edilen süt (LİTRE; Sürüm 4.46). Sütun adı geriye uyum için kg kaldı.';
comment on column public.milk_deliveries.kabul_kg is 'Kabul edilen süt (LİTRE; Sürüm 4.46). Sütun adı geriye uyum için kg kaldı.';
comment on column public.kooperatif_sut.kg is 'Üyenin o günkü sütü (LİTRE; Sürüm 4.46). Sütun adı geriye uyum için kg kaldı.';

-- Tek seferlik: başka bir yapay zekânın 14 Aralık 2026 testinde canlıya girdiği TEST kayıtlarını siler
-- (DUET raporu 2'deki id listesi). Migration DEĞİLDİR; işletme sahibi isterse Supabase SQL Editor'de bir kez çalıştırır.
-- Yalnız listedeki kayıtlara dokunur; gerçek hayvan, üye ve hesaplar kalır. "serkan" toplayıcı hesabına dokunulmaz.
-- Sonunda kalan TEST kayıt sayıları gösterilir (hepsi 0 olmalı).
begin;
select set_config('agrovia.temizlik', 'acik', true);  -- denetim satırı ve kapalı ay kontrolü atlanır

-- ---------- Çiftlik: Şenol Ağanın Çiftliği ----------
create temp table _th on commit drop as
  select id from public.animals where farm_id = '0a000000-0000-4000-8000-000000000001' and id in (
    '5ebf1c84-170b-4a41-9fd6-30ab11f3e826','a3c47b80-97bf-4666-a83f-fefeda112f7a','7b8aa984-28b0-4072-8950-72b7d397fa28',
    '555d291c-ffa8-4af7-a555-fcb8041d7609','9b419f7f-41fc-424f-859e-b1bd9fbbcb8b') and kupe like 'TEST-%';
create temp table _ty on commit drop as
  select id from public.feeds where farm_id = '0a000000-0000-4000-8000-000000000001' and id = '5f803012-b204-4f5a-b2fa-12d9f781a464';

delete from public.coop_ledger where farm_id = '0a000000-0000-4000-8000-000000000001' and id in (
  '599b8f8c-68b3-4f10-a6ab-1928a0400bc5','52e71c08-b115-45f3-bf1a-b5e79a222cca','3b1936f2-8de9-42c9-b1c7-04078feb57fb');
delete from public.coop_ledger where farm_id = '0a000000-0000-4000-8000-000000000001' and kaynak_tablo = 'stock_movements'
  and kaynak_id in (select id from public.stock_movements where feed_id in (select id from _ty));
delete from public.rations where farm_id = '0a000000-0000-4000-8000-000000000001' and id = 'b1156f94-4ba5-4005-a7ce-9b7e00ac7cbe';
delete from public.ration_items where feed_id in (select id from _ty);
delete from public.stock_movements where farm_id = '0a000000-0000-4000-8000-000000000001' and feed_id in (select id from _ty);
delete from public.feeds where id in (select id from _ty);
delete from public.milk_days where farm_id = '0a000000-0000-4000-8000-000000000001' and id in (
  '7952c641-0a31-4375-bc60-6c6e841ac77f','d2fe88f2-a272-4580-b50d-30a8eb44368e','92dd11fa-c919-49ac-9e6c-ee4f80ef4f7e');
update public.tasks set animal_id = null where animal_id in (select id from _th);
update public.animals set anne_id = null where anne_id in (select id from _th);
update public.animals set baba_id = null where baba_id in (select id from _th);
delete from public.animals where id in (select id from _th);  -- tohumlama, doğum, aşı, tedavi kayıtları da silinir

-- ---------- Kooperatif: yazıhüyük kalkınma kooperatifi ----------
create temp table _tu on commit drop as
  select id from public.kooperatif_uyeleri where kooperatif_id = '798b01ee-dac6-4401-832d-9cefe4854b1f' and farm_id is null
    and id in ('808cb082-7bbe-4e01-8bcb-c056614444f2','1f3b7f87-d420-4fba-988a-bdd62eb15110','e1fe8d1e-b5f0-4a38-9898-2c5329888aaa')
    and ad like 'TEST %';
create temp table _ts on commit drop as
  select id from public.kooperatif_yem_satis where kooperatif_id = '798b01ee-dac6-4401-832d-9cefe4854b1f' and uye_id in (select id from _tu);

delete from public.kooperatif_cari where kooperatif_id = '798b01ee-dac6-4401-832d-9cefe4854b1f' and (uye_id in (select id from _tu) or satis_id in (select id from _ts));
delete from public.kooperatif_depo_hareket where kooperatif_id = '798b01ee-dac6-4401-832d-9cefe4854b1f'
  and (satis_id in (select id from _ts) or id = '4609877f-0a38-4c95-b876-0070c0c3ef62');
delete from public.kooperatif_yem_satis where id in (select id from _ts);
delete from public.kooperatif_rota where kooperatif_id = '798b01ee-dac6-4401-832d-9cefe4854b1f' and id = '310c4ca8-9fcb-412c-99f2-c267d0553bbc';
delete from public.kooperatif_uyeleri where id in (select id from _tu);  -- süt, sağım, geçmiş, durak kayıtları da silinir

-- ---------- Kontrol: hepsi 0 olmalı ----------
select 'TEST hayvan' as kayit, count(*) from public.animals where farm_id = '0a000000-0000-4000-8000-000000000001' and kupe like 'TEST-%'
union all select 'TEST yem', count(*) from public.feeds where id = '5f803012-b204-4f5a-b2fa-12d9f781a464'
union all select 'TEST süt günü', count(*) from public.milk_days where id in ('7952c641-0a31-4375-bc60-6c6e841ac77f','d2fe88f2-a272-4580-b50d-30a8eb44368e','92dd11fa-c919-49ac-9e6c-ee4f80ef4f7e')
union all select 'TEST cari (çiftlik)', count(*) from public.coop_ledger where id in ('599b8f8c-68b3-4f10-a6ab-1928a0400bc5','52e71c08-b115-45f3-bf1a-b5e79a222cca','3b1936f2-8de9-42c9-b1c7-04078feb57fb')
union all select 'TEST üye', count(*) from public.kooperatif_uyeleri where kooperatif_id = '798b01ee-dac6-4401-832d-9cefe4854b1f' and ad like 'TEST %'
union all select 'TEST yem satışı', count(*) from public.kooperatif_yem_satis where id in ('5c9108c5-5d59-41d6-b948-08d13796b93c','4ec24362-c9ba-459b-8173-50d434932094')
union all select 'TEST depo alışı', count(*) from public.kooperatif_depo_hareket where id = '4609877f-0a38-4c95-b876-0070c0c3ef62'
union all select 'TEST rota', count(*) from public.kooperatif_rota where id = '310c4ca8-9fcb-412c-99f2-c267d0553bbc';
commit;

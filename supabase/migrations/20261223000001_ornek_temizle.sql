-- Agrovia – Sürüm 3.52: örnek (demo) verilerin ve deneme kayıtlarının temizlenmesi (Bölüm 19.2, 40.2)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
--
-- * public.ornek_veri_temizle(p_farm, p_hepsi, p_uygula):
--     p_hepsi = false → yalnız örnek kayıtlar (is_demo) ve örnek hayvan/yemlere bağlı kayıtlar silinir;
--     p_hepsi = true  → işletmenin bütün kayıtları silinir (sıfırdan başlama). İşletme, kullanıcılar, ayarlar,
--                       aşı listesi ve elle/UKON'dan girilen fiyatlar kalır.
--     p_uygula = false → hiçbir şey silinmez, yalnız silinecek kayıt sayıları döner (önizleme).
--   Yalnız işletme sahibi çalıştırabilir. Silme sırasında satır satır denetim kaydı yazılmaz; tek özet satırı yazılır.
begin;

-- Denetim kaydı: temizlik sırasında satır satır yazılmaz (binlerce satır yerine tek özet)
create or replace function public.denetim_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
        v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
begin
  if current_setting('agrovia.temizlik', true) = 'acik' then return coalesce(new, old); end if;
  insert into public.audit_log (farm_id, tablo, kayit_id, islem, eski, yeni)
  values (coalesce((v_new->>'farm_id')::uuid, (v_old->>'farm_id')::uuid, (v_new->>'id')::uuid),
          tg_table_name, coalesce(v_new->>'id', v_old->>'id'), tg_op, v_old, v_new);
  return coalesce(new, old);
end $$;

-- Kapalı ay kontrolü: temizlik sırasında örnek cari satırları kapalı ayda da silinebilir
create or replace function public.kapali_ay_kontrol() returns trigger language plpgsql as $$
declare v_farm uuid := coalesce(new.farm_id, old.farm_id); v_tarih date := coalesce(new.tarih, old.tarih);
begin
  if tg_op = 'DELETE' and current_setting('agrovia.temizlik', true) = 'acik' then return old; end if;
  if exists (select 1 from public.coop_month_close c where c.farm_id = v_farm and c.ay = date_trunc('month', v_tarih)::date and c.durum = 'kapali') then
    raise exception 'Bu ay kapatılmış. Düzeltme için önce ayı gerekçe yazarak yeniden açın.' using errcode = 'P0001';
  end if;
  if tg_op = 'UPDATE' and date_trunc('month', old.tarih) <> date_trunc('month', new.tarih)
     and exists (select 1 from public.coop_month_close c where c.farm_id = v_farm and c.ay = date_trunc('month', old.tarih)::date and c.durum = 'kapali') then
    raise exception 'Kapalı aydaki hareket başka aya taşınamaz.' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end $$;

create or replace function public.ornek_veri_temizle(p_farm uuid, p_hepsi boolean default false, p_uygula boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_h uuid[]; v_y uuid[]; v_sm uuid[]; v_cari uuid[]; v_gorev uuid[]; v jsonb; v_son date;
begin
  if not public.sahip_mi(p_farm) then raise exception 'Bu işlemi yalnız işletme sahibi yapabilir.' using errcode = '42501'; end if;

  -- Silinecek hayvanlar, yemler, yem hareketleri, cari satırları ve görevler
  select coalesce(array_agg(id), '{}') into v_h from public.animals where farm_id = p_farm and (p_hepsi or is_demo);
  select coalesce(array_agg(id), '{}') into v_y from public.feeds where farm_id = p_farm and (p_hepsi or is_demo);
  select coalesce(array_agg(id), '{}') into v_sm from public.stock_movements where farm_id = p_farm and (p_hepsi or is_demo or feed_id = any(v_y));
  select coalesce(array_agg(id), '{}') into v_cari from public.coop_ledger l where l.farm_id = p_farm
    and (p_hepsi or l.is_demo or (l.kaynak_tablo = 'stock_movements' and l.kaynak_id = any(v_sm)));
  select coalesce(array_agg(id), '{}') into v_cari from public.coop_ledger l where l.farm_id = p_farm and (l.id = any(v_cari) or l.ters_kayit_id = any(v_cari));
  select coalesce(array_agg(id), '{}') into v_gorev from public.tasks where farm_id = p_farm and (p_hepsi or animal_id = any(v_h));

  v := jsonb_build_object(
    'hayvan', cardinality(v_h),
    'sut_gunu', (select count(*) from public.milk_days where farm_id = p_farm and (p_hepsi or is_demo)),
    'inek_sut', (select count(*) from public.cow_milk_records where farm_id = p_farm and (p_hepsi or is_demo or animal_id = any(v_h))),
    'teslimat', (select count(*) from public.milk_deliveries where farm_id = p_farm and (p_hepsi or is_demo)),
    'cari', cardinality(v_cari),
    'yem', cardinality(v_y),
    'yem_hareket', cardinality(v_sm),
    'rasyon', (select count(*) from public.rations where farm_id = p_farm and (p_hepsi or is_demo or animal_id = any(v_h))),
    'ureme', (select count(*) from public.breeding_events where farm_id = p_farm and (p_hepsi or is_demo or animal_id = any(v_h))),
    'tedavi', (select count(*) from public.treatments where farm_id = p_farm and (p_hepsi or is_demo or animal_id = any(v_h))),
    'asi', (select count(*) from public.vaccinations where farm_id = p_farm and (p_hepsi or is_demo or animal_id = any(v_h))),
    'gelir_gider', (select count(*) from public.finance_entries where farm_id = p_farm and (p_hepsi or is_demo)),
    'gorev', cardinality(v_gorev),
    'fiyat', (select count(*) from public.price_entries where farm_id = p_farm and is_demo));
  if not p_uygula then return v; end if;

  perform set_config('agrovia.temizlik', 'acik', true);

  -- Kalan (gerçek) hayvanların silinen anneye bağlantısı kaldırılır; babada "on delete set null" vardır
  update public.animals set anne_id = null where farm_id = p_farm and anne_id = any(v_h) and not (id = any(v_h));
  -- Görevler (tekrarlanan görevin önceki göreve bağlantısı da)
  update public.tasks set onceki_id = null where farm_id = p_farm and onceki_id = any(v_gorev) and not (id = any(v_gorev));
  delete from public.tasks where id = any(v_gorev);
  if p_hepsi then delete from public.coop_month_close where farm_id = p_farm; end if;
  -- Teslimat silinince gerçek kayıtta ters cari satırı yazılır; cari satırları teslimattan sonra silinir
  delete from public.milk_deliveries where farm_id = p_farm and (p_hepsi or is_demo);
  if p_hepsi then delete from public.coop_ledger where farm_id = p_farm;
  else delete from public.coop_ledger where id = any(v_cari); end if;
  delete from public.ration_items i using public.rations r where i.ration_id = r.id and r.farm_id = p_farm and i.feed_id = any(v_y);
  delete from public.rations where farm_id = p_farm and (p_hepsi or is_demo or animal_id = any(v_h));
  delete from public.stock_movements where id = any(v_sm);
  delete from public.feeds where id = any(v_y);
  delete from public.milk_days where farm_id = p_farm and (p_hepsi or is_demo);
  delete from public.cow_milk_records where farm_id = p_farm and (p_hepsi or is_demo or animal_id = any(v_h));
  delete from public.breeding_events where farm_id = p_farm and (p_hepsi or is_demo or animal_id = any(v_h));
  delete from public.treatments where farm_id = p_farm and (p_hepsi or is_demo or animal_id = any(v_h));
  delete from public.vaccinations where farm_id = p_farm and (p_hepsi or is_demo or animal_id = any(v_h));
  delete from public.finance_entries where farm_id = p_farm and (p_hepsi or is_demo);
  delete from public.price_entries where farm_id = p_farm and is_demo;
  delete from public.animals where id = any(v_h);
  if p_hepsi then delete from public.audit_log where farm_id = p_farm; end if;

  -- Sağım sırasında silinen hayvanlar çıkarılır; tank, kalan son teslimattan sonra satışa ayrılan süt olarak sayılır
  select max(tarih) into v_son from public.milk_deliveries where farm_id = p_farm;
  update public.farm_settings s set
    sagim_sirasi = coalesce((select jsonb_agg(e) from jsonb_array_elements(s.sagim_sirasi) e
                             where exists (select 1 from public.animals a where a.farm_id = p_farm and a.id::text = e #>> '{}')), '[]'::jsonb),
    tank_sayim_zamani = now(),
    tank_sayim_l = case when v_son is null then 0
      else least(99999, coalesce((select sum(d.satisa_ayrilan_l) from public.milk_days d where d.farm_id = p_farm and d.tarih > v_son), 0)) end
  where s.farm_id = p_farm;

  perform set_config('agrovia.temizlik', '', true);
  insert into public.audit_log (farm_id, tablo, kayit_id, islem, eski, yeni)
  values (p_farm, 'ornek_veri_temizle', p_farm::text, 'DELETE', v, jsonb_build_object('kapsam', case when p_hepsi then 'tum_kayitlar' else 'ornek_kayitlar' end));
  return v;
end $$;
revoke all on function public.ornek_veri_temizle(uuid, boolean, boolean) from public, anon;
grant execute on function public.ornek_veri_temizle(uuid, boolean, boolean) to authenticated;

commit;

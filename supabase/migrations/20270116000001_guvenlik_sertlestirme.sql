-- Agrovia – Sürüm 4.12: güvenlik ve performans sertleştirmesi (Bölüm 41, 48. veritabanı dosyası)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
--
-- Güvenlik
--  1. Başka işletmenin kaydına bağlama engeli: hayvan, yem, aşı türü ve önceki görev bağlantıları aynı işletmede olmalı
--     (tedavi, üreme, inek sütü, rasyon, görev, küpe geçmişi, gelir-gider, aşı, yem hareketi, rasyon kalemi).
--  2. Kullanıcı adıyla girişte kilit artık "kullanıcı adı + bağlantı adresi (IP)" başına: başkası yanlış şifre deneyerek
--     sahibini kilitleyemez. Aynı kullanıcı adına toplamda 15 dakikada 30, aynı adresten 15 dakikada 50 hatalı deneme sınırı.
--  3. Tetik fonksiyonları ve yetki fonksiyonları giriş yapmamış (anon) kullanıcıya kapatılır.
--  4. Arama yolu (search_path) sabitlenmemiş 15 fonksiyon sabitlenir.
--  5. Hayvanın alış fiyatını/tarihini yalnız sahip veya yönetici değiştirebilir (personel değiştiremez).
--  6. "Bütün kayıtları sil" (ornek_veri_temizle) artık denetim kayıtlarını silmez.
-- Performans
--  7. Yabancı anahtarı olan 22 sütuna dizin; 7 politikada auth.uid() bir kez hesaplanır; 6 tabloda üst üste binen
--     "hepsi" politikaları ekle/güncelle/sil olarak ayrılır; tekrarlanan dizin kaldırılır; 2 tabloya birincil anahtar.
-- Bilerek politikasız bırakılan (yalnız güvenli fonksiyonların eriştiği) tablolar: giris_denemeleri, kooperatif_kod_denemeleri
-- ve kooperatifin iç ayar/geçmiş tabloları. Bunlara istemciden doğrudan erişim yoktur.
begin;

-- ============ 1. Başka işletmenin kaydına bağlama engeli ============
create or replace function public._ciftlik_bag_kontrol() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare j jsonb := to_jsonb(new); v_farm uuid; v_id uuid;
begin
  if tg_table_name = 'ration_items' then
    select r.farm_id into v_farm from public.rations r where r.id = (j->>'ration_id')::uuid;
  else
    v_farm := (j->>'farm_id')::uuid;
  end if;
  v_id := (j->>'animal_id')::uuid;
  if v_id is not null and not exists (select 1 from public.animals a where a.id = v_id and a.farm_id = v_farm) then
    raise exception 'Seçilen hayvan bu işletmede kayıtlı değil.' using errcode = 'check_violation';
  end if;
  v_id := (j->>'feed_id')::uuid;
  if v_id is not null and not exists (select 1 from public.feeds f where f.id = v_id and f.farm_id = v_farm) then
    raise exception 'Seçilen yem bu işletmede kayıtlı değil.' using errcode = 'check_violation';
  end if;
  v_id := (j->>'vaccine_type_id')::uuid;
  if v_id is not null and not exists (select 1 from public.vaccine_types t where t.id = v_id and t.farm_id = v_farm) then
    raise exception 'Seçilen aşı türü bu işletmede kayıtlı değil.' using errcode = 'check_violation';
  end if;
  v_id := (j->>'onceki_id')::uuid;
  if tg_table_name = 'tasks' and v_id is not null and not exists (select 1 from public.tasks g where g.id = v_id and g.farm_id = v_farm) then
    raise exception 'Önceki görev bu işletmede kayıtlı değil.' using errcode = 'check_violation';
  end if;
  return new;
end $$;

drop trigger if exists breeding_events_ciftlik_bag on public.breeding_events;
create trigger breeding_events_ciftlik_bag before insert or update of farm_id, animal_id on public.breeding_events
  for each row execute function public._ciftlik_bag_kontrol();
drop trigger if exists cow_milk_records_ciftlik_bag on public.cow_milk_records;
create trigger cow_milk_records_ciftlik_bag before insert or update of farm_id, animal_id on public.cow_milk_records
  for each row execute function public._ciftlik_bag_kontrol();
drop trigger if exists ear_tag_history_ciftlik_bag on public.ear_tag_history;
create trigger ear_tag_history_ciftlik_bag before insert or update of farm_id, animal_id on public.ear_tag_history
  for each row execute function public._ciftlik_bag_kontrol();
drop trigger if exists finance_entries_ciftlik_bag on public.finance_entries;
create trigger finance_entries_ciftlik_bag before insert or update of farm_id, animal_id on public.finance_entries
  for each row execute function public._ciftlik_bag_kontrol();
drop trigger if exists rations_ciftlik_bag on public.rations;
create trigger rations_ciftlik_bag before insert or update of farm_id, animal_id on public.rations
  for each row execute function public._ciftlik_bag_kontrol();
drop trigger if exists tasks_ciftlik_bag on public.tasks;
create trigger tasks_ciftlik_bag before insert or update of farm_id, animal_id, onceki_id on public.tasks
  for each row execute function public._ciftlik_bag_kontrol();
drop trigger if exists treatments_ciftlik_bag on public.treatments;
create trigger treatments_ciftlik_bag before insert or update of farm_id, animal_id on public.treatments
  for each row execute function public._ciftlik_bag_kontrol();
drop trigger if exists vaccinations_ciftlik_bag on public.vaccinations;
create trigger vaccinations_ciftlik_bag before insert or update of farm_id, animal_id, vaccine_type_id on public.vaccinations
  for each row execute function public._ciftlik_bag_kontrol();
drop trigger if exists stock_movements_ciftlik_bag on public.stock_movements;
create trigger stock_movements_ciftlik_bag before insert or update of farm_id, feed_id on public.stock_movements
  for each row execute function public._ciftlik_bag_kontrol();
drop trigger if exists ration_items_ciftlik_bag on public.ration_items;
create trigger ration_items_ciftlik_bag before insert or update of ration_id, feed_id on public.ration_items
  for each row execute function public._ciftlik_bag_kontrol();

-- ============ 2. Kullanıcı adıyla girişte adres başına kilit ============
alter table public.giris_denemeleri add column if not exists ip text not null default '';
alter table public.giris_denemeleri add column if not exists id bigint generated always as identity;
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.giris_denemeleri'::regclass and contype = 'p') then
    alter table public.giris_denemeleri add constraint giris_denemeleri_pkey primary key (id);
  end if;
end $$;
create index if not exists giris_denemeleri_ad_ip on public.giris_denemeleri (kullanici_adi, ip, zaman);
create index if not exists giris_denemeleri_ip on public.giris_denemeleri (ip, zaman);

-- İsteği gönderen adres (Supabase'in geçirdiği başlıklardan); bulunamazsa boş
create or replace function public._istek_ip() returns text
language plpgsql stable set search_path = public, pg_temp as $$
declare h jsonb; v text;
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then h := null;
  end;
  if h is null then return ''; end if;
  v := coalesce(nullif(trim(h->>'cf-connecting-ip'), ''), nullif(trim(h->>'x-real-ip'), ''),
                nullif(trim(split_part(coalesce(h->>'x-forwarded-for', ''), ',', 1)), ''), '');
  return left(v, 64);
end $$;
revoke execute on function public._istek_ip() from public, anon, authenticated;

-- Kullanıcı adı + şifre doğruysa hesabın e-postasını döndürür; değilse boş döner.
create or replace function public.kullanici_eposta(p_kullanici text, p_sifre text) returns text
language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_ad text := lower(trim(coalesce(p_kullanici, ''))); v_ip text := public._istek_ip(); v_eposta text;
begin
  delete from public.giris_denemeleri where zaman < now() - interval '1 day';
  if (select count(*) from public.giris_denemeleri where kullanici_adi = v_ad and ip = v_ip and zaman > now() - interval '15 minutes') >= 5
     or (select count(*) from public.giris_denemeleri where kullanici_adi = v_ad and zaman > now() - interval '15 minutes') >= 30
     or (v_ip <> '' and (select count(*) from public.giris_denemeleri where ip = v_ip and zaman > now() - interval '15 minutes') >= 50) then
    raise exception 'Çok fazla hatalı deneme yapıldı. 15 dakika sonra tekrar deneyin.';
  end if;
  select u.email into v_eposta
  from public.user_profiles p join auth.users u on u.id = p.user_id
  where p.kullanici_adi = v_ad and u.encrypted_password is not null
    and u.encrypted_password = crypt(coalesce(p_sifre, ''), u.encrypted_password);
  if v_eposta is null then
    insert into public.giris_denemeleri (kullanici_adi, ip) values (v_ad, v_ip);
  else
    delete from public.giris_denemeleri where kullanici_adi = v_ad and ip = v_ip;
  end if;
  return v_eposta;
end $$;
revoke execute on function public.kullanici_eposta(text, text) from public;
grant execute on function public.kullanici_eposta(text, text) to anon, authenticated;

-- ============ 3. Fonksiyon yetkileri ============
do $$ declare r record; begin
  -- Tetik fonksiyonları doğrudan çağrılamaz; tetikler yetkiden bağımsız çalışır
  for r in select p.oid::regprocedure as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prorettype in ('trigger'::regtype, 'event_trigger'::regtype) loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.f);
  end loop;
  -- Giriş yapmamış kullanıcıya açık kalan güvenli (security definer) fonksiyonlar kapatılır; giriş yapan kullanıcı kullanmaya devam eder
  for r in select p.oid::regprocedure as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prosecdef and p.prokind = 'f'
             and p.prorettype not in ('trigger'::regtype, 'event_trigger'::regtype)
             and p.proname <> 'kullanici_eposta'
             and has_function_privilege('anon', p.oid, 'execute') loop
    execute format('grant execute on function %s to authenticated, service_role', r.f);
    execute format('revoke execute on function %s from public, anon', r.f);
  end loop;
end $$;
revoke execute on function public._ciftlik_bag_kontrol() from public, anon, authenticated;

-- ============ 4. Arama yolu sabitlenmemiş fonksiyonlar ============
do $$ declare r record; begin
  for r in select p.oid::regprocedure as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prokind = 'f'
             and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
             and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%') loop
    execute format('alter function %s set search_path = public, pg_temp', r.f);
  end loop;
end $$;

-- ============ 5. Alış fiyatı yalnız sahip/yönetici ============
create or replace function public._alis_fiyati_koru() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or public.yonetici_mi(new.farm_id) then return new; end if;
  if tg_op = 'INSERT' then
    if new.alis_fiyati is not null then
      raise exception 'Alış fiyatını yalnız işletme sahibi veya yönetici girebilir.' using errcode = '42501';
    end if;
  elsif new.alis_fiyati is distinct from old.alis_fiyati
        or (old.alis_tarihi is not null and new.alis_tarihi is distinct from old.alis_tarihi) then
    raise exception 'Alış fiyatını yalnız işletme sahibi veya yönetici değiştirebilir.' using errcode = '42501';
  end if;
  return new;
end $$;
revoke execute on function public._alis_fiyati_koru() from public, anon, authenticated;
drop trigger if exists animals_alis_koru on public.animals;
create trigger animals_alis_koru before insert or update of alis_fiyati, alis_tarihi on public.animals
  for each row execute function public._alis_fiyati_koru();

-- ============ 6. "Bütün kayıtları sil" denetim kayıtlarını silmez ============
create or replace function public.ornek_veri_temizle(p_farm uuid, p_hepsi boolean default false, p_uygula boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_h uuid[]; v_y uuid[]; v_sm uuid[]; v_cari uuid[]; v_gorev uuid[]; v jsonb; v_son date;
begin
  if not public.sahip_mi(p_farm) then raise exception 'Bu işlemi yalnız işletme sahibi yapabilir.' using errcode = '42501'; end if;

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

  update public.animals set anne_id = null where farm_id = p_farm and anne_id = any(v_h) and not (id = any(v_h));
  update public.tasks set onceki_id = null where farm_id = p_farm and onceki_id = any(v_gorev) and not (id = any(v_gorev));
  delete from public.tasks where id = any(v_gorev);
  if p_hepsi then delete from public.coop_month_close where farm_id = p_farm; end if;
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
  -- Denetim kayıtları (audit_log) silinmez: kim neyi ne zaman değiştirdi bilgisi temizlikten sonra da kalır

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

-- ============ 7. Performans ============
-- Yabancı anahtar dizinleri
create index if not exists breeding_events_farm_ix on public.breeding_events (farm_id);
create index if not exists configuration_history_farm_ix on public.configuration_history (farm_id);
create index if not exists cow_milk_records_farm_ix on public.cow_milk_records (farm_id);
create index if not exists duyuru_okundu_user_ix on public.duyuru_okundu (user_id);
create index if not exists ear_tag_history_animal_ix on public.ear_tag_history (animal_id);
create index if not exists ear_tag_history_farm_ix on public.ear_tag_history (farm_id);
create index if not exists kooperatif_depo_ayar_koop_ix on public.kooperatif_depo_ayar (kooperatif_id);
create index if not exists kooperatif_itirazlar_farm_ix on public.kooperatif_itirazlar (farm_id);
create index if not exists kooperatif_konum_uye_ix on public.kooperatif_konum (uye_id);
create index if not exists kooperatif_rota_durak_koop_ix on public.kooperatif_rota_durak (kooperatif_id);
create index if not exists kooperatif_sefer_calisan_ix on public.kooperatif_sefer (calisan_id);
create index if not exists milk_deliveries_farm_ix on public.milk_deliveries (farm_id);
create index if not exists ration_items_feed_ix on public.ration_items (feed_id);
create index if not exists rations_animal_ix on public.rations (animal_id);
create index if not exists rations_farm_ix on public.rations (farm_id);
create index if not exists stock_movements_farm_ix on public.stock_movements (farm_id);
create index if not exists subscriptions_plan_ix on public.subscriptions (plan_kod);
create index if not exists tasks_animal_ix on public.tasks (animal_id);
create index if not exists tasks_atanan_ix on public.tasks (atanan);
create index if not exists tasks_yapan_ix on public.tasks (yapan);
create index if not exists treatments_animal_ix on public.treatments (animal_id);
create index if not exists vaccinations_tur_ix on public.vaccinations (vaccine_type_id);

-- auth.uid() satır başına değil sorgu başına bir kez hesaplanır
drop policy if exists tercih_kendi on public.user_preferences;
create policy tercih_kendi on public.user_preferences for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists profil_sec on public.user_profiles;
drop policy if exists profil_ekle on public.user_profiles;
drop policy if exists profil_guncelle on public.user_profiles;
drop policy if exists profil_sil on public.user_profiles;
create policy profil_sec on public.user_profiles for select to authenticated using (user_id = (select auth.uid()));
create policy profil_ekle on public.user_profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy profil_guncelle on public.user_profiles for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy profil_sil on public.user_profiles for delete to authenticated using (user_id = (select auth.uid()));
drop policy if exists gorev_ekle on public.tasks;
create policy gorev_ekle on public.tasks for insert to authenticated
  with check (public.yonetici_mi(farm_id) and durum = 'bekliyor' and onceki_id is null and created_by = (select auth.uid()));
drop policy if exists koop_yetkili_oku on public.kooperatif_yetkilileri;
create policy koop_yetkili_oku on public.kooperatif_yetkilileri for select to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id) or (user_id is not null and user_id = (select auth.uid())));

-- Okuma politikasıyla üst üste binen "hepsi" politikaları ekle/güncelle/sil olarak ayrılır (yetki aynı kalır)
do $$ declare r record; v_kosul text; begin
  for r in select * from (values
      ('coop_month_close', 'kapanis_yaz', 'kapanis', 'public.yonetici_mi(farm_id)'),
      ('farm_members', 'uyeler_yonet', 'uyeler', 'public.sahip_mi(farm_id)'),
      ('feeds', 'yem_yaz', 'yem', 'public.yonetici_mi(farm_id)'),
      ('price_entries', 'fiyat_yaz', 'fiyat', 'public.yonetici_mi(farm_id)'),
      ('ration_items', 'rasyon_kalem_yaz', 'rasyon_kalem', 'exists (select 1 from public.rations r where r.id = ration_items.ration_id and public.yonetici_mi(r.farm_id))'),
      ('vaccine_types', 'asi_tur_yaz', 'asi_tur', 'public.yonetici_mi(farm_id)')) as t(tablo, eski, on_ek, kosul) loop
    v_kosul := r.kosul;
    execute format('drop policy if exists %I on public.%I', r.eski, r.tablo);
    execute format('drop policy if exists %I on public.%I', r.on_ek || '_ekle', r.tablo);
    execute format('drop policy if exists %I on public.%I', r.on_ek || '_guncelle', r.tablo);
    execute format('drop policy if exists %I on public.%I', r.on_ek || '_sil', r.tablo);
    execute format('create policy %I on public.%I for insert to authenticated with check (%s)', r.on_ek || '_ekle', r.tablo, v_kosul);
    execute format('create policy %I on public.%I for update to authenticated using (%s) with check (%s)', r.on_ek || '_guncelle', r.tablo, v_kosul, v_kosul);
    execute format('create policy %I on public.%I for delete to authenticated using (%s)', r.on_ek || '_sil', r.tablo, v_kosul);
  end loop;
end $$;

-- Tekrarlanan dizin: kooperatif_yetkilileri(id) hem birincil anahtar hem ayrı tekil kısıt. Ona bağlı yabancı anahtarlar
-- birincil anahtara taşınır, fazlası kaldırılır.
do $$ declare r record; v text[] := '{}'; s text; begin
  if exists (select 1 from pg_constraint where conrelid = 'public.kooperatif_yetkilileri'::regclass and conname = 'kooperatif_yetkilileri_id_tek')
     and exists (select 1 from pg_constraint where conrelid = 'public.kooperatif_yetkilileri'::regclass and contype = 'p') then
    for r in select c.conrelid::regclass as t, c.conname, pg_get_constraintdef(c.oid) as d from pg_constraint c
             where c.contype = 'f' and c.conindid = 'public.kooperatif_yetkilileri_id_tek'::regclass loop
      execute format('alter table %s drop constraint %I', r.t, r.conname);
      v := v || format('alter table %s add constraint %I %s', r.t, r.conname, r.d);
    end loop;
    alter table public.kooperatif_yetkilileri drop constraint kooperatif_yetkilileri_id_tek;
    foreach s in array v loop execute s; end loop;
  end if;
end $$;

-- Birincil anahtarı olmayan deneme tablosu
alter table public.kooperatif_kod_denemeleri add column if not exists id bigint generated always as identity;
do $$ begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.kooperatif_kod_denemeleri'::regclass and contype = 'p') then
    alter table public.kooperatif_kod_denemeleri add constraint kooperatif_kod_denemeleri_pkey primary key (id);
  end if;
end $$;

commit;
notify pgrst, 'reload schema';

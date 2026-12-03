-- Agrovia – Aşama 3a: süt girişi, teslimat ve tank
-- 1) Tarih kontrolleri Türkiye saatine göre ("bugün" UTC'ye göre değil)
-- 2) Süt teslimatı kooperatif carisine otomatik "süt alacağı" olarak işlenir; silinirse ters kayıt atılır
-- 3) Tank sayımı: tankta ölçülen süt girilir, tank hesabı o andan itibaren devam eder
-- 4) Var olan örnek veride: cari süt satırlarına karşılık teslimat kayıtları oluşturulur, tank son teslimattan sonraki süte ayarlanır
-- Tek parça halinde çalıştırılır; tekrar çalıştırılması güvenlidir.

begin;

-- ---------- 1) Türkiye saatine göre bugün ----------
create or replace function public.bugun_tr() returns date language sql stable as $$ select (now() at time zone 'Europe/Istanbul')::date $$;
grant execute on function public.bugun_tr() to authenticated;

alter table public.animals drop constraint if exists animals_dogum_tarihi_check;
alter table public.animals add constraint animals_dogum_tarihi_check check (dogum_tarihi <= public.bugun_tr());
alter table public.breeding_events drop constraint if exists breeding_events_tarih_check;
alter table public.breeding_events add constraint breeding_events_tarih_check check (tarih <= public.bugun_tr() + 1);
alter table public.milk_days drop constraint if exists milk_days_tarih_check;
alter table public.milk_days add constraint milk_days_tarih_check check (tarih <= public.bugun_tr());
alter table public.cow_milk_records drop constraint if exists cow_milk_records_tarih_check;
alter table public.cow_milk_records add constraint cow_milk_records_tarih_check check (tarih <= public.bugun_tr());
alter table public.milk_deliveries drop constraint if exists milk_deliveries_tarih_check;
alter table public.milk_deliveries add constraint milk_deliveries_tarih_check check (tarih <= public.bugun_tr());

-- ---------- 3) Tank sayımı alanları ----------
alter table public.farm_settings add column if not exists tank_sayim_zamani timestamptz;
alter table public.farm_settings add column if not exists tank_sayim_l numeric(8,1) check (tank_sayim_l >= 0);

-- Tank = son sayım + sayımdan sonra satışa ayrılan süt − sayımdan sonra girilen teslimatlar (L)
create or replace view public.v_tank with (security_invoker = true) as
  select f.id as farm_id,
    coalesce(s.tank_sayim_l, 0)
    + coalesce((select sum(d.satisa_ayrilan_l) from public.milk_days d where d.farm_id = f.id and (s.tank_sayim_zamani is null
        or d.tarih > (s.tank_sayim_zamani at time zone 'Europe/Istanbul')::date
        or (d.tarih = (s.tank_sayim_zamani at time zone 'Europe/Istanbul')::date and d.created_at > s.tank_sayim_zamani))), 0)
    - coalesce((select sum(x.teslim_kg / x.kg_l) from public.milk_deliveries x where x.farm_id = f.id
        and (s.tank_sayim_zamani is null or x.created_at > s.tank_sayim_zamani)), 0) as tank_l,
    s.tank_sayim_zamani, s.tank_sayim_l
  from public.farms f left join public.farm_settings s on s.farm_id = f.id;
grant select on public.v_tank to authenticated;

-- ---------- 4) Örnek veri: cari süt satırlarına karşılık teslimat kayıtları (tetikleyici kurulmadan önce) ----------
do $$
declare r record; v_id uuid; v_kgl numeric;
begin
  for r in select l.* from public.coop_ledger l
           where l.is_demo and l.tur = 'sut' and l.kaynak_id is null and l.miktar > 0 and l.birim_fiyat > 0 and l.ters_kayit_id is null
  loop
    select kg_l into v_kgl from public.farm_settings where farm_id = r.farm_id;
    insert into public.milk_deliveries (farm_id, tarih, teslim_kg, kabul_kg, kg_l, birim_fiyat, is_demo)
    values (r.farm_id, r.tarih, r.miktar, r.miktar, coalesce(v_kgl, 1.03), r.birim_fiyat, true) returning id into v_id;
    update public.coop_ledger set kaynak_tablo = 'milk_deliveries', kaynak_id = v_id where id = r.id;
  end loop;
  -- Tank: son teslimattan sonra satışa ayrılan süt kadar (yalnız örnek veri olan ve henüz sayımı olmayan işletmeler)
  update public.farm_settings s set tank_sayim_zamani = now(),
    tank_sayim_l = coalesce((select sum(d.satisa_ayrilan_l) from public.milk_days d where d.farm_id = s.farm_id
                    and d.tarih > (select max(x.tarih) from public.milk_deliveries x where x.farm_id = s.farm_id)), 0)
  where s.tank_sayim_zamani is null and exists (select 1 from public.milk_deliveries x where x.farm_id = s.farm_id and x.is_demo);
end $$;

-- ---------- 2) Teslimat → kooperatif carisi ----------
create or replace function public.teslimat_cari() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_ilk uuid;
begin
  if tg_op = 'INSERT' then
    insert into public.coop_ledger (farm_id, tarih, tur, aciklama, miktar, birim, birim_fiyat, tutar, kaynak_tablo, kaynak_id, is_demo)
    values (new.farm_id, new.tarih, 'sut', 'Süt teslimatı (' || new.alici || ')', new.kabul_kg, 'kg', new.birim_fiyat, new.tutar, 'milk_deliveries', new.id, new.is_demo)
    on conflict (kaynak_tablo, kaynak_id) where kaynak_id is not null do nothing;
    return new;
  end if;
  -- Silme: örnek veri temizliğinde cari satırları ayrıca silinir; gerçek kayıtta ters kayıt atılır (cari satırı silinmez)
  if old.is_demo then return old; end if;
  select id into v_ilk from public.coop_ledger where kaynak_tablo = 'milk_deliveries' and kaynak_id = old.id;
  if v_ilk is not null then
    insert into public.coop_ledger (farm_id, tarih, tur, aciklama, miktar, birim, birim_fiyat, tutar, kaynak_tablo, kaynak_id, ters_kayit_id)
    values (old.farm_id, old.tarih, 'sut', 'Süt teslimatı iptali', -old.kabul_kg, 'kg', old.birim_fiyat, -old.tutar, 'milk_deliveries_iptal', old.id, v_ilk);
  end if;
  return old;
end $$;
drop trigger if exists milk_deliveries_cari on public.milk_deliveries;
create trigger milk_deliveries_cari after insert or delete on public.milk_deliveries for each row execute function public.teslimat_cari();

-- Teslimat değiştirilmez (cari ile tutarlılık); düzeltme = sil (yalnız sahip) + yeniden gir
revoke update on public.milk_deliveries from authenticated;

commit;

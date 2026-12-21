-- Sürüm 4.49 (63. veritabanı dosyası): hayvan bazlı yem takibi (Bölüm 25.4; dış test raporu 6, H3).
-- Hayvan bazlı yem gelişmiş bir seçenektir; varsayılan grup bazlıdır (farm_settings.yem_takip = 'grup').
-- 1) rasyon_hayvan_kaydet: bir hayvana özel rasyon (kg/baş/gün) tek seferde kaydedilir; boş dizi özel rasyonu kaldırır
--    (hayvan grubunun rasyonuna döner). Bugün başlamış özel rasyon hiç uygulanmadığı için silinir, daha eskisi bugün kapanır.
-- 2) yem_tuketim_isle: yem_takip = 'hayvan' iken o gün geçerli özel rasyonu olan hayvanın tüketimi kendi rasyonundan,
--    diğer hayvanlarınki grubunun rasyonundan düşülür. yem_takip = 'grup' iken özel rasyonlar kullanılmaz (silinmez).
--    Geçmiş günlerin yazılmış tüketimi değişmez (mod değişikliği geriye dağıtılmaz; Bölüm 25 madde 77).
-- Tablo değişikliği yok (rations tablosu hedef = 'hayvan' ve animal_id sütunlarını baştan beri taşıyor).
-- Tekrar çalıştırılabilir (create or replace).

create or replace function public.rasyon_hayvan_kaydet(p_farm uuid, p_animal uuid, p_kalemler jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_bugun date := public.bugun_tr(); v_id uuid; k jsonb;
begin
  if not public.yonetici_mi(p_farm) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  if not exists (select 1 from public.animals where id = p_animal and farm_id = p_farm) then raise exception 'Hayvan bulunamadı.'; end if;
  delete from public.rations where farm_id = p_farm and hedef = 'hayvan' and animal_id = p_animal and bitis is null and baslangic >= v_bugun;
  update public.rations set bitis = v_bugun where farm_id = p_farm and hedef = 'hayvan' and animal_id = p_animal and bitis is null;
  if jsonb_array_length(coalesce(p_kalemler, '[]'::jsonb)) = 0 then return null; end if;
  insert into public.rations (farm_id, hedef, animal_id, baslangic) values (p_farm, 'hayvan', p_animal, v_bugun) returning id into v_id;
  for k in select * from jsonb_array_elements(p_kalemler) loop
    if not exists (select 1 from public.feeds where id = (k->>'feed_id')::uuid and farm_id = p_farm) then raise exception 'Yem bulunamadı.'; end if;
    if (k->>'kg')::numeric > 80 then raise exception 'Bir yem için günlük 80 kg üzeri girilemez.'; end if;
    if (k->>'kg')::numeric > 0 then
      insert into public.ration_items (ration_id, feed_id, kg_bas_gun) values (v_id, (k->>'feed_id')::uuid, (k->>'kg')::numeric);
    end if;
  end loop;
  -- Hiç geçerli kalem yoksa boş rasyon bırakılmaz (hayvan grubunun rasyonunu yer)
  if not exists (select 1 from public.ration_items where ration_id = v_id) then delete from public.rations where id = v_id; return null; end if;
  return v_id;
end $$;
revoke all on function public.rasyon_hayvan_kaydet(uuid, uuid, jsonb) from public, anon;
grant execute on function public.rasyon_hayvan_kaydet(uuid, uuid, jsonb) to authenticated;
comment on function public.rasyon_hayvan_kaydet(uuid, uuid, jsonb) is 'Sürüm 4.49: hayvana özel rasyon (bugünden geçerli); boş dizi özel rasyonu kaldırır.';

-- Günlük rasyon tüketimi (Sürüm 3.50 kuralları aynı; 4.49'da hayvana özel rasyon eklendi)
create or replace function public.yem_tuketim_isle(p_farm uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare v_son date := public.bugun_tr() - 1; v_bas date; n integer;
  v_hayvan boolean := coalesce((select yem_takip = 'hayvan' from public.farm_settings where farm_id = p_farm), false);
begin
  if not public.uye_mi(p_farm) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  select greatest(
           coalesce((select max(tarih) + 1 from public.stock_movements where farm_id = p_farm and tur = 'tuketim' and kaynak = 'rasyon'),
                    (select min(tarih) from public.stock_movements where farm_id = p_farm)),
           v_son - 89)
    into v_bas;
  if v_bas is null or v_bas > v_son then return 0; end if;

  with gun as (select g::date d from generate_series(v_bas, v_son, interval '1 day') g),
  hay as (
    select g.d, a.id aid,
      case
        when (g.d - a.dogum_tarihi) < 182.64 then 'Buzağı'
        when (g.d - a.dogum_tarihi) < 365.28 then 'Dana'
        when a.cinsiyet = 'E' then 'Tosun'
        when exists (select 1 from public.breeding_events b where b.animal_id = a.id and b.olay = 'dogum' and b.tarih <= g.d) then
          case (select b.olay from public.breeding_events b
                where b.animal_id = a.id and b.olay in ('dogum', 'kuruya_cikarma') and b.tarih <= g.d
                order by b.tarih desc, (b.olay = 'kuruya_cikarma') desc limit 1)
            when 'kuruya_cikarma' then 'Kuru İnek' else 'Sağmal İnek' end
        when a.laktasyon = 'Sağmal' then 'Sağmal İnek'
        when a.laktasyon = 'Kuru' then 'Kuru İnek'
        else 'Düve'
      end grup
    from gun g join public.animals a on a.farm_id = p_farm and a.dogum_tarihi <= g.d
      and (a.yasam = 'Aktif' or a.cikis_tarihi > g.d)
  ),
  -- o gün geçerli özel rasyonu olan hayvanlar (yalnız hayvan bazlı yem açıkken)
  ozel as (
    select h.d, h.aid, r.id rid
    from hay h
    join public.rations r on v_hayvan and r.farm_id = p_farm and r.hedef = 'hayvan' and r.animal_id = h.aid
      and r.baslangic <= h.d and (r.bitis is null or r.bitis > h.d)
  ),
  sayi as (
    select h.d, h.grup, count(*) n from hay h
    where not exists (select 1 from ozel o where o.d = h.d and o.aid = h.aid)
    group by h.d, h.grup
  ),
  tuk as (
    select s.d, ri.feed_id, ri.kg_bas_gun * s.n kg
    from sayi s
    join public.rations r on r.farm_id = p_farm and r.hedef = 'grup' and r.grup_adi = s.grup
      and r.baslangic <= s.d and (r.bitis is null or r.bitis > s.d)
    join public.ration_items ri on ri.ration_id = r.id
    union all
    select o.d, ri.feed_id, ri.kg_bas_gun
    from ozel o join public.ration_items ri on ri.ration_id = o.rid
  ),
  top as (select d, feed_id, sum(kg) kg from tuk group by d, feed_id)
  insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg, kaynak, is_demo)
  select p_farm, t.feed_id, t.d, 'tuketim', -round(t.kg, 1), 'rasyon', f.is_demo
  from top t join public.feeds f on f.id = t.feed_id
  where t.kg > 0
  on conflict (feed_id, tarih, kaynak) where tur = 'tuketim' and kaynak = 'rasyon' do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.yem_tuketim_isle(uuid) from public, anon;
grant execute on function public.yem_tuketim_isle(uuid) to authenticated;

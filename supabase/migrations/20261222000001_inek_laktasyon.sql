-- Sürüm 3.50: Doğum kaydı olmadan "Sağmal" veya "Kuru" olarak girilmiş dişi hayvan İnek sayılır.
-- Önceden günlük rasyon tüketiminde bu inekler "Düve" grubuna yazılıyordu (doğum olayı aranıyordu).
-- Doğum olayı varsa eskisi gibi son doğum / kuruya çıkarma olayına bakılır; yoksa hayvanın laktasyon alanına bakılır.
-- Tekrar çalıştırılabilir (create or replace).
create or replace function public.yem_tuketim_isle(p_farm uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare v_son date := public.bugun_tr() - 1; v_bas date; n integer;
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
    select g.d,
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
  sayi as (select d, grup, count(*) n from hay group by d, grup),
  tuk as (
    select s.d, ri.feed_id, sum(ri.kg_bas_gun * s.n) kg
    from sayi s
    join public.rations r on r.farm_id = p_farm and r.hedef = 'grup' and r.grup_adi = s.grup
      and r.baslangic <= s.d and (r.bitis is null or r.bitis > s.d)
    join public.ration_items ri on ri.ration_id = r.id
    group by s.d, ri.feed_id
  )
  insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg, kaynak, is_demo)
  select p_farm, t.feed_id, t.d, 'tuketim', -round(t.kg, 1), 'rasyon', f.is_demo
  from tuk t join public.feeds f on f.id = t.feed_id
  where t.kg > 0
  on conflict (feed_id, tarih, kaynak) where tur = 'tuketim' and kaynak = 'rasyon' do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.yem_tuketim_isle(uuid) from public, anon;
grant execute on function public.yem_tuketim_isle(uuid) to authenticated;

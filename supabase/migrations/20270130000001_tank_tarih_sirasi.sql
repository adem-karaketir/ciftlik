-- Sürüm 4.48 (62. veritabanı dosyası): tanktaki süt tarih sırasıyla hesaplanır.
-- Önceki hesap: son sayımdan sonra satışa ayrılan bütün süt − sayımdan sonra GİRİLEN bütün teslimatlar.
-- Sorun (dış test raporu 6, H11): 13 Aralık'ta 200 L teslim, 15 Aralık'ta 280 L süt girilince tank 80 L görünüyordu;
-- oysa 13 Aralık teslimatı 15 Aralık sütünden düşülemez (aradaki günlerin sütü girilmemiş, teslimat tankı boşaltmış).
-- Yeni hesap: sayımdan sonraki süt (+) ve teslimat (−) kayıtları tarih sırasıyla yürütülür (aynı gün önce süt, sonra teslimat).
-- Tank sıfırın altına inemez; teslimatın girilen sütü aştığı miktar "eksik_l" sütununda toplanır
-- (uygulama bunu "bazı günlerin sütü girilmemiş olabilir" uyarısıyla gösterir).
-- Teslimatlar artık kayıt zamanına göre değil, teslim tarihine göre sayıma bağlanır: sayım gününden sonraki teslimatlar
-- ve sayım günü sayımdan sonra girilenler sayılır (sayımdan önceki bir güne sonradan girilen teslimat sayımda zaten vardır).
-- Tekrar çalıştırılabilir. Sütun adları ve sırası korunur; yalnız sona eksik_l eklenir (eski önyüz etkilenmez).

create or replace function public.tank_hesapla(p_farm uuid)
returns table (tank_l numeric, eksik_l numeric)
language plpgsql stable security invoker set search_path = public as $$
declare
  v_sayim_l numeric; v_sayim timestamptz; v_gun date;
  v_bak numeric; v_eksik numeric := 0; r record;
begin
  select s.tank_sayim_l, s.tank_sayim_zamani into v_sayim_l, v_sayim from public.farm_settings s where s.farm_id = p_farm;
  v_bak := coalesce(v_sayim_l, 0);
  v_gun := (v_sayim at time zone 'Europe/Istanbul')::date;
  for r in
    select d.tarih, 0 as sira, coalesce(d.satisa_ayrilan_l, 0)::numeric as l
      from public.milk_days d
     where d.farm_id = p_farm and (v_sayim is null or d.tarih > v_gun or (d.tarih = v_gun and d.created_at > v_sayim))
    union all
    select x.tarih, 1 as sira, -(x.teslim_kg / nullif(x.kg_l, 0))::numeric as l
      from public.milk_deliveries x
     where x.farm_id = p_farm and (v_sayim is null or x.tarih > v_gun or (x.tarih = v_gun and x.created_at > v_sayim))
    order by 1, 2
  loop
    v_bak := v_bak + coalesce(r.l, 0);
    if v_bak < 0 then v_eksik := v_eksik - v_bak; v_bak := 0; end if;
  end loop;
  return query select v_bak, v_eksik;
end $$;
revoke all on function public.tank_hesapla(uuid) from public, anon;
grant execute on function public.tank_hesapla(uuid) to authenticated;
comment on function public.tank_hesapla(uuid) is 'Sürüm 4.48: tanktaki süt (L) tarih sırasıyla; tank sıfırın altına inmez, teslimatın girilen sütü aştığı litre eksik_l''de toplanır.';

create or replace view public.v_tank with (security_invoker = true) as
  select f.id as farm_id, h.tank_l, s.tank_sayim_zamani, s.tank_sayim_l, h.eksik_l
  from public.farms f
  left join public.farm_settings s on s.farm_id = f.id
  cross join lateral public.tank_hesapla(f.id) h;
grant select on public.v_tank to authenticated;
comment on view public.v_tank is 'Sürüm 4.48: tank_l tarih sırasıyla hesaplanır (en az 0); eksik_l = girilen sütten fazla teslim edilen litre.';

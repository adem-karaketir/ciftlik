-- =====================================================================
-- Agrovia 71. veritabanı dosyası (Sürüm 4.69) – reddedilen süt bildirimi düzeltmeleri (ikinci göz incelemesi)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 70. dosyadan SONRA çalıştırın.
--
-- Değişenler (70. dosyadaki _koop_red_bildirim tetikleyici işlevi yenilenir; tablo ve tetikleyici aynı kalır):
--  * Çiftçi tarafında alıcılar açıkça işletmenin "sahip" ve "yonetici" rolleridir (eskiden "personel dışı her rol").
--  * Kooperatif yöneticisi hesabı e-postayla bulunuyorsa e-postası ONAYLI olmalı (uygulamanın geri kalanındaki
--    _onayli_eposta kuralıyla aynı); onaysız bir hesap aynı e-postayla bildirim alamaz.
--  * Sonuç pozitiften negatife (veya boşa) düzeltilirse o sağım için henüz gönderilmemiş bildirimler kuyruktan silinir.
--  * Bildirim yine hiçbir zaman kaydı engellemez.
-- =====================================================================

do $$ begin
  if to_regclass('public.push_anlik') is null or to_regprocedure('public._push_anlik_tetikle()') is null then
    raise exception 'Önce 70. dosyayı (20270207000001_red_bildirim.sql) çalıştırın, sonra bu dosyayı.';
  end if;
end $$;

create or replace function public._koop_red_bildirim() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  u public.kooperatif_uyeleri;
  v_sagim text;
  v_tarih text;
  v_litre text;
  v_kaynak text;
  n integer := 0;
  k integer;
begin
  v_kaynak := 'red:' || new.uye_id || ':' || new.tarih || ':' || new.vardiya;
  if new.antibiyotik is distinct from 'pozitif' then
    -- Sürüm 4.69: pozitif düzeltildiyse gönderilmemiş bildirim iptal edilir
    if tg_op = 'UPDATE' and old.antibiyotik is not distinct from 'pozitif' then
      begin
        delete from public.push_anlik where kaynak = v_kaynak and gonderildi is null;
      exception when others then
        raise warning 'Bekleyen red bildirimi silinemedi: %', sqlerrm;
      end;
    end if;
    return new;
  end if;
  if tg_op = 'UPDATE' and old.antibiyotik is not distinct from 'pozitif' then return new; end if;
  begin
    select * into u from public.kooperatif_uyeleri where id = new.uye_id;
    v_sagim := case new.vardiya when 'sabah' then 'sabah sütü' when 'aksam' then 'akşam sütü' else 'günlük süt' end;
    v_tarih := to_char(new.tarih, 'DD.MM.YYYY');
    v_litre := case when new.red_litre is null then '' else replace(to_char(new.red_litre, 'FM999990.0'), '.', ',') || ' L ' end;

    -- Bağlı çiftçi: işletmenin sahibi ve yöneticileri (açıkça; personel ve ileride eklenecek roller almaz)
    if u.farm_id is not null then
      insert into public.push_anlik (user_id, kaynak, baslik, metin, hedef)
      select fm.user_id, v_kaynak, 'Sütünüz reddedildi',
             left(v_tarih || ' ' || v_sagim || ': antibiyotik testi pozitif çıktı. ' ||
                  case when v_litre = '' then 'Süt' else v_litre || 'süt' end || ' alınmadı ve ödenmeyecek. Ayrıntı Süt sayfasında.', 400), '/sut'
        from public.farm_members fm
       where fm.farm_id = u.farm_id and fm.aktif and fm.rol in ('sahip', 'yonetici')
         and fm.user_id is distinct from auth.uid()
         and exists (select 1 from public.push_abonelik a where a.user_id = fm.user_id)
      on conflict (user_id, kaynak) do nothing;
      get diagnostics k = row_count; n := n + k;
    end if;

    -- Kooperatif yöneticileri (e-postayla eşleşmede yalnız onaylı e-posta)
    insert into public.push_anlik (user_id, kaynak, baslik, metin, hedef)
    select distinct x.uid, v_kaynak, left('Antibiyotik pozitif: ' || coalesce(u.ad, 'üye') || coalesce(' (' || u.uye_no || ')', ''), 120),
           left(v_tarih || ' ' || v_sagim || ': ' || v_litre || 'süt reddedildi. Kaydeden: ' || coalesce(new.guncelleyen_ad, '–') || '.', 400),
           '/kooperatif'
      from (select coalesce(y.user_id, (select au.id from auth.users au
                                         where lower(au.email) = y.eposta and au.email_confirmed_at is not null limit 1)) uid
              from public.kooperatif_yetkilileri y
             where y.kooperatif_id = new.kooperatif_id and y.aktif and y.rol = 'yonetici') x
     where x.uid is not null and x.uid is distinct from auth.uid()
       and exists (select 1 from public.push_abonelik a where a.user_id = x.uid)
    on conflict (user_id, kaynak) do nothing;
    get diagnostics k = row_count; n := n + k;

    if n > 0 then perform public._push_anlik_tetikle(); end if;
  exception when others then
    raise warning 'Reddedilen süt bildirimi kuyruğa yazılamadı: %', sqlerrm;
  end;
  return new;
end $$;
revoke all on function public._koop_red_bildirim() from public, anon, authenticated;

comment on function public._koop_red_bildirim() is 'Sürüm 4.69 (71. dosya): antibiyotik pozitif olunca çiftçinin sahip/yöneticisine ve kooperatif yöneticilerine (onaylı e-posta) anlık bildirim; pozitif düzeltilirse bekleyen bildirim silinir.';

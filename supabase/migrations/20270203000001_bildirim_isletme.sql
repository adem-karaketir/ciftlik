-- Sürüm 4.52 (66. veritabanı dosyası): bildirim planı işletmedeki herkes için yenilenir. Tekrar çalıştırılabilir.
-- Önceden her kullanıcının planını yalnız kendi telefonu yazıyordu; uygulamayı 14 gün açmayan kullanıcıya bildirim gitmiyordu
-- ve başka biri kayıt girse de (ör. personel aşıyı işledi) plan eski kalıyordu.
-- Şimdi işletmede uygulamayı kim açarsa, bildirimi açık olan bütün üyelerin planı yeniden yazılır:
--   sahip ve yönetici "yönetici planını", sınırlı personel "personel planını" alır (personel yönetici hatırlatmalarını görmez).
-- Hatırlatma kuralları yine tek yerde, uygulamadadır (Sürüm 4.37 kararı: bildirim ekrandakiyle birebir).
create or replace function public.push_plan_yaz_isletme(p_farm uuid, p_yonetici jsonb, p_personel jsonb) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_bugun date := (now() at time zone 'Europe/Istanbul')::date;
  m record;
  p jsonb;
  n integer := 0;
  k integer;
begin
  if auth.uid() is null or not public.uye_mi(p_farm) then raise exception 'Bu işletmeye yetkiniz yok.' using errcode = '42501'; end if;
  foreach p in array array[coalesce(p_yonetici, '[]'::jsonb), coalesce(p_personel, '[]'::jsonb)] loop
    if jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 31 then raise exception 'Geçersiz bildirim planı.'; end if;
  end loop;
  for m in
    select fm.user_id, fm.rol from public.farm_members fm
     where fm.farm_id = p_farm and fm.aktif and exists (select 1 from public.push_abonelik a where a.user_id = fm.user_id)
  loop
    p := case when m.rol = 'personel' then coalesce(p_personel, '[]'::jsonb) else coalesce(p_yonetici, '[]'::jsonb) end;
    delete from public.push_plan where user_id = m.user_id and farm_id = p_farm and gun >= v_bugun and gonderildi is null;
    insert into public.push_plan (user_id, farm_id, gun, baslik, metin, hedef)
    select m.user_id, p_farm, (e->>'gun')::date, left(e->>'baslik', 120), left(coalesce(e->>'metin', ''), 400),
           case when coalesce(e->>'hedef', '') like '/%' then left(e->>'hedef', 200) else '/gorevler' end
      from jsonb_array_elements(p) e
     where (e->>'gun')::date between v_bugun and v_bugun + 31 and coalesce(e->>'baslik', '') <> ''
    on conflict (user_id, farm_id, gun) do nothing;
    get diagnostics k = row_count;
    n := n + k;
    delete from public.push_plan where user_id = m.user_id and farm_id = p_farm and gun < v_bugun - 7;
  end loop;
  return n;
end $$;
revoke all on function public.push_plan_yaz_isletme(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.push_plan_yaz_isletme(uuid, jsonb, jsonb) to authenticated;

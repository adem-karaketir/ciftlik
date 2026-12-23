-- Agrovia 77. veritabanı dosyası (Sürüm 4.96) – süt toplayıcı aynı sütü yeniden gönderince hata alıyordu.
-- PostgreSQL 17.12'de (canlıdaki sürüm) "varsa güncelle" yazımı, miktar aynı olsa bile güncelleme yetkisi arar. Toplayıcının
-- güncelleme yetkisi olmadığı için, cevabı kaybolan kaydı yeniden gönderince bütün liste reddediliyor, yeni üyelerin sütü de yazılmıyordu.
-- koop_sut_kaydet (45. dosya) aynı adla yenilenir; tek fark: miktarı zaten aynı olan satır atlanır. Yetki kuralları değişmez.
-- Var olan kayıtlara dokunmaz, ön yüz değişikliği gerektirmez. Tekrar çalıştırılabilir. Sıra: 45. dosyadan sonra (75 ve 76'dan bağımsız).

create or replace function public.koop_sut_kaydet(p_koop uuid, p_tarih date, p_satirlar jsonb) returns integer
language plpgsql set search_path = public as $$
declare r jsonb; v_kg numeric; v_n integer := 0; v_uye uuid; v_eski numeric; v_yon boolean;
begin
  if not public.kooperatif_yetkili_mi(p_koop) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  if jsonb_typeof(p_satirlar) <> 'array' or jsonb_array_length(p_satirlar) > 5000 then raise exception 'Geçersiz liste.' using errcode = '22023'; end if;
  v_yon := public.kooperatif_yonetici_mi(p_koop);
  if not v_yon and (p_tarih is null or p_tarih > public._tr_bugun() or p_tarih < public._tr_bugun() - 2) then
    raise exception 'Süt toplayıcı yalnız bugünün ve önceki iki günün sütünü girebilir; daha eski kayıtları kooperatif yöneticisi girer.' using errcode = '42501';
  end if;
  for r in select * from jsonb_array_elements(p_satirlar) loop
    v_uye := (r->>'uye_id')::uuid;
    v_kg := nullif(r->>'kg', '')::numeric;
    select kg into v_eski from public.kooperatif_sut where uye_id = v_uye and tarih = p_tarih;
    if not v_yon then
      if not public.koop_uye_erisim_mi(p_koop, v_uye) then
        raise exception 'Bu üye size atanmamış. Atamayı kooperatif yöneticisi yapar.' using errcode = '42501';
      end if;
      if v_eski is not null and (v_kg is null or v_kg <= 0 or round(v_kg, 1) <> v_eski) then
        raise exception 'Kaydedilmiş süt miktarını yalnız kooperatif yöneticisi düzeltebilir. Yanlışsa yöneticinize haber verin.' using errcode = '42501';
      end if;
    end if;
    if exists (select 1 from public.kooperatif_sut_sagim where uye_id = v_uye and tarih = p_tarih)
       and (v_kg is null or v_kg <= 0 or round(v_kg, 1) is distinct from v_eski) then
      raise exception 'Bu günün sütü sabah ve akşam ayrı girilmiş; düzeltmeyi Süt alımı''nda sabah veya akşam kaydından yapın.' using errcode = '22023';
    end if;
    -- Aynı miktar zaten kayıtlıysa yapılacak iş yoktur (internet kesilince yeniden gönderim)
    if v_eski is not null and v_kg > 0 and round(v_kg, 1) = v_eski then v_n := v_n + 1; continue; end if;
    perform set_config('agrovia.gerekce', left(coalesce(r->>'gerekce', ''), 200), true);
    if v_kg is not null and v_kg > 0 then
      insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (p_koop, v_uye, p_tarih, v_kg)
      on conflict (uye_id, tarih) do update set kg = excluded.kg where public.kooperatif_sut.kg is distinct from excluded.kg;
    else
      delete from public.kooperatif_sut where kooperatif_id = p_koop and uye_id = v_uye and tarih = p_tarih;
    end if;
    v_n := v_n + 1;
  end loop;
  perform set_config('agrovia.gerekce', '', true);
  return v_n;
end $$;
revoke all on function public.koop_sut_kaydet(uuid, date, jsonb) from public, anon;
grant execute on function public.koop_sut_kaydet(uuid, date, jsonb) to authenticated;

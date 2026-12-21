-- =====================================================================
-- Agrovia 70. veritabanı dosyası (Sürüm 4.68) – reddedilen süt için anlık telefon bildirimi
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 58., 65. ve 69. dosyalardan SONRA çalıştırın.
--
-- Nasıl çalışır:
--  * Süt toplamada antibiyotik testi "pozitif" yazılınca (69. dosya, kooperatif_toplama_kalite) bu dosyadaki tetikleyici
--    bildirimleri push_anlik kuyruğuna yazar:
--      - bağlı çiftçinin işletmesinde sahip ve yöneticiye (personele değil): "Sütünüz reddedildi" → Süt sayfası;
--      - kooperatifin yöneticilerine: "Antibiyotik pozitif: <üye>" → Kooperatif özeti.
--    Kaydı giren kişiye kendi girdiği kayıt için bildirim gitmez. Yalnız telefonunda bildirimi açık olanlara yazılır.
--  * Ardından "bildirim" Edge Function'ı {"anlik": true} ile hemen çağrılır (65. dosyanın sunucu jetonuyla); kuyruk
--    birkaç saniye içinde telefonlara gönderilir. Çağrı olmazsa sabah 07:30 gönderimi kuyrukta kalanları da yollar.
--  * Aynı sağım için aynı kişiye bir kez gönderilir (sonuç değiştirilip yeniden pozitif yapılsa da tekrar gitmez).
--  * Bildirim hiçbir zaman kaydı engellemez: kuyruk veya çağrı hata verirse kayıt yine yazılır.
--  * Kuyruğa yalnız sunucu erişir (politika yok, anon/authenticated yetkisi yok).
-- =====================================================================

do $$ begin
  if to_regclass('public.push_abonelik') is null or to_regclass('public.sistem_jeton') is null
     or to_regclass('public.kooperatif_toplama_kalite') is null then
    raise exception 'Önce 58. (telefon_bildirim), 65. (guvenlik_hiz) ve 69. (toplama_antibiyotik) dosyaları çalıştırın, sonra bu dosyayı.';
  end if;
end $$;

create table if not exists public.push_anlik (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kaynak text not null check (length(kaynak) between 1 and 200),
  baslik text not null check (length(baslik) between 1 and 120),
  metin text not null check (length(metin) <= 400),
  hedef text not null default '/gorevler' check (hedef like '/%' and length(hedef) <= 200),
  olusturma timestamptz not null default now(),
  gonderildi timestamptz,
  unique (user_id, kaynak)
);
create index if not exists push_anlik_bekleyen on public.push_anlik(olusturma) where gonderildi is null;
alter table public.push_anlik enable row level security;
revoke all on public.push_anlik from public, anon, authenticated;
grant select, insert, update, delete on public.push_anlik to service_role;
comment on table public.push_anlik is 'Anlık telefon bildirimi kuyruğu (Sürüm 4.68): ör. antibiyotik pozitif / reddedilen süt. Yalnız sunucu erişir.';

-- Kuyruğu hemen göndermesi için Edge Function'ı çağırır; hata kaydı asla engellemez
create or replace function public._push_anlik_tetikle() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is null then return; end if;
  perform net.http_post(url := 'https://irwjnsymjdtzafzoksfa.supabase.co/functions/v1/bildirim',
    headers := jsonb_build_object('Content-Type', 'application/json',
                 'x-agrovia-cron', (select deger from public.sistem_jeton where ad = 'bildirim_cron')),
    body := '{"anlik": true}'::jsonb, timeout_milliseconds := 30000);
exception when others then
  raise warning 'Anlık bildirim çağrısı yapılamadı: %', sqlerrm;
end $$;
revoke all on function public._push_anlik_tetikle() from public, anon, authenticated;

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
  if new.antibiyotik is distinct from 'pozitif' then return new; end if;
  if tg_op = 'UPDATE' and old.antibiyotik is not distinct from 'pozitif' then return new; end if;
  begin
    select * into u from public.kooperatif_uyeleri where id = new.uye_id;
    v_sagim := case new.vardiya when 'sabah' then 'sabah sütü' when 'aksam' then 'akşam sütü' else 'günlük süt' end;
    v_tarih := to_char(new.tarih, 'DD.MM.YYYY');
    v_litre := case when new.red_litre is null then '' else replace(to_char(new.red_litre, 'FM999990.0'), '.', ',') || ' L ' end;
    v_kaynak := 'red:' || new.uye_id || ':' || new.tarih || ':' || new.vardiya;

    -- Bağlı çiftçi: işletmenin sahibi ve yöneticileri
    if u.farm_id is not null then
      insert into public.push_anlik (user_id, kaynak, baslik, metin, hedef)
      select fm.user_id, v_kaynak, 'Sütünüz reddedildi',
             left(v_tarih || ' ' || v_sagim || ': antibiyotik testi pozitif çıktı. ' ||
                  case when v_litre = '' then 'Süt' else v_litre || 'süt' end || ' alınmadı ve ödenmeyecek. Ayrıntı Süt sayfasında.', 400), '/sut'
        from public.farm_members fm
       where fm.farm_id = u.farm_id and fm.aktif and fm.rol <> 'personel'
         and fm.user_id is distinct from auth.uid()
         and exists (select 1 from public.push_abonelik a where a.user_id = fm.user_id)
      on conflict (user_id, kaynak) do nothing;
      get diagnostics k = row_count; n := n + k;
    end if;

    -- Kooperatif yöneticileri
    insert into public.push_anlik (user_id, kaynak, baslik, metin, hedef)
    select distinct x.uid, v_kaynak, left('Antibiyotik pozitif: ' || coalesce(u.ad, 'üye') || coalesce(' (' || u.uye_no || ')', ''), 120),
           left(v_tarih || ' ' || v_sagim || ': ' || v_litre || 'süt reddedildi. Kaydeden: ' || coalesce(new.guncelleyen_ad, '–') || '.', 400),
           '/kooperatif'
      from (select coalesce(y.user_id, (select au.id from auth.users au where lower(au.email) = y.eposta limit 1)) uid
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

drop trigger if exists kooperatif_toplama_kalite_red_bildirim on public.kooperatif_toplama_kalite;
create trigger kooperatif_toplama_kalite_red_bildirim after insert or update of antibiyotik on public.kooperatif_toplama_kalite
  for each row execute function public._koop_red_bildirim();

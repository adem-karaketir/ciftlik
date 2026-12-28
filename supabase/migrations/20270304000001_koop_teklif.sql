-- Agrovia 92. veritabanı dosyası (Sürüm 5.32) – Kooperatifin denemesi biterken abonelik teklifi ve hatırlatma.
-- İşletme sahibinin kararı (28 Aralık 2026): 14 gün kala panelde uygun paket, fiyat ve "Abone olmak istiyorum" düğmesi; 14, 3 ve 0 gün kala
-- kooperatif yöneticisine, 7 gün kala ve istek gelince platform yöneticisine telefon bildirimi.
--
-- * Uygun paket, son 30 günde toplanan sütün günlük ortalamasından bulunur. Fiyatlar uygulamadadır (src/domain/koopTeklif.ts).
-- * İstek yalnız haber verir: abonelik kendiliğinden başlamaz, para çekilmez. Süre uzatılınca istek kapanır.
-- * Beta açıkken süre işlemediği için teklif ve hatırlatma da çıkmaz.
-- Tekrar çalıştırılabilir. 91. dosyadan sonra. Uygulama bu dosya çalıştırılmadan da çalışır.

create table if not exists public.kooperatif_abonelik_istek (
  kooperatif_id uuid primary key references public.kooperatifler(id) on delete cascade,
  paket text not null check (paket in ('k3000', 'k10000', 'teklif')),
  donem text not null check (donem in ('aylik', 'yillik')),
  litre int not null check (litre >= 0),
  isteyen text check (isteyen is null or length(isteyen) <= 120),
  zaman timestamptz not null default now(),
  kapandi timestamptz
);
alter table public.kooperatif_abonelik_istek enable row level security;
revoke all on public.kooperatif_abonelik_istek from anon, authenticated;

-- Son 30 günün günlük ortalaması. İki günde bir toplayan kooperatifte de doğru çıksın diye ilk ve son alım arasındaki güne bölünür
create or replace function public._koop_gunluk_litre(p_koop uuid) returns int
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(round(sum(kg) / (max(tarih) - min(tarih) + 1)), 0)::int from public.kooperatif_sut
  where kooperatif_id = p_koop and tarih between public._tr_bugun() - 30 and public._tr_bugun()
$$;
revoke all on function public._koop_gunluk_litre(uuid) from public, anon, authenticated;

create or replace function public._koop_uygun_paket(p_litre int) returns text
language sql immutable set search_path = public, pg_temp as $$ select case when p_litre <= 3000 then 'k3000' when p_litre <= 10000 then 'k10000' else 'teklif' end $$;
revoke all on function public._koop_uygun_paket(int) from public, anon, authenticated;

create or replace function public.kooperatif_teklif(p_koop uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_l int; i public.kooperatif_abonelik_istek;
begin
  if not coalesce(public.kooperatif_yonetici_mi(p_koop), false) then raise exception 'Bu bilgiyi yalnız kooperatif yöneticisi görür.' using errcode = '42501'; end if;
  v_l := public._koop_gunluk_litre(p_koop);
  select * into i from public.kooperatif_abonelik_istek where kooperatif_id = p_koop and kapandi is null;
  return jsonb_build_object('litre', v_l, 'paket', public._koop_uygun_paket(v_l), 'istek_donem', i.donem, 'istek_zaman', i.zaman);
end $$;
revoke all on function public.kooperatif_teklif(uuid) from public, anon;
grant execute on function public.kooperatif_teklif(uuid) to authenticated;

create or replace function public.kooperatif_abonelik_iste(p_koop uuid, p_donem text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_l int; v_ad text; v_kisi text; v_durum text; v_yeni boolean;
begin
  if not coalesce(public.kooperatif_yonetici_mi(p_koop), false) then raise exception 'Abonelik isteğini kooperatif yöneticisi gönderir.' using errcode = '42501'; end if;
  if p_donem is null or p_donem not in ('aylik', 'yillik') then raise exception 'Aylık veya yıllık seçin.' using errcode = '22023'; end if;
  select e.durum into v_durum from public._koop_abonelik_etkin(p_koop) e;
  if v_durum not in ('deneme', 'gecikmede', 'sona_erdi') then raise exception 'Şu an abonelik gerekmiyor; paneliniz açık.' using errcode = '22023'; end if;
  select ad into v_ad from public.kooperatifler where id = p_koop for update;
  select y.ad into v_kisi from public.kooperatif_yetkilileri y where y.kooperatif_id = p_koop and y.aktif and public._yetkili_benim(y.user_id, y.eposta) limit 1;
  v_l := public._koop_gunluk_litre(p_koop);
  v_yeni := not exists (select 1 from public.kooperatif_abonelik_istek where kooperatif_id = p_koop and kapandi is null);
  insert into public.kooperatif_abonelik_istek as i (kooperatif_id, paket, donem, litre, isteyen) values (p_koop, public._koop_uygun_paket(v_l), p_donem, v_l, left(v_kisi, 120))
  on conflict (kooperatif_id) do update set paket = excluded.paket, donem = excluded.donem, litre = excluded.litre, isteyen = excluded.isteyen, zaman = now(), kapandi = null;
  if v_yeni then
    perform public._koop_onay_bildir((select array_agg(user_id) from public.platform_admins), 'koop-abone:' || p_koop || ':' || extract(epoch from now())::bigint,
      'Kooperatif abone olmak istiyor', v_ad || ', ' || case p_donem when 'yillik' then 'yıllık' else 'aylık' end || ' ödeme seçti. Yönetim sitesinden bakın.', '/yonetim');
  end if;
end $$;
revoke all on function public.kooperatif_abonelik_iste(uuid, text) from public, anon;
grant execute on function public.kooperatif_abonelik_iste(uuid, text) to authenticated;

-- Süre uzatılınca veya ücretliye geçince istek kapanır
create or replace function public._koop_istek_kapat() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.bitis > now() and (new.durum = 'aktif' or old.bitis is distinct from new.bitis) then
    update public.kooperatif_abonelik_istek set kapandi = now() where kooperatif_id = new.kooperatif_id and kapandi is null;
  end if;
  return null;
end $$;
revoke all on function public._koop_istek_kapat() from public, anon, authenticated;
drop trigger if exists kooperatif_abonelik_istek_kapat on public.kooperatif_abonelik;
create trigger kooperatif_abonelik_istek_kapat after update on public.kooperatif_abonelik for each row execute function public._koop_istek_kapat();

create or replace function public.platform_kooperatif_istekleri() returns table (kooperatif_id uuid, paket text, donem text, litre int, isteyen text, zaman timestamptz)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ekran yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  return query select i.kooperatif_id, i.paket, i.donem, i.litre, i.isteyen, i.zaman from public.kooperatif_abonelik_istek i where i.kapandi is null;
end $$;
revoke all on function public.platform_kooperatif_istekleri() from public, anon;
grant execute on function public.platform_kooperatif_istekleri() to authenticated;

-- Her sabah: 14, 3 ve 0 gün kala kooperatif yöneticileri, 7 gün kala platform yöneticisi. İstek gönderen kooperatife hatırlatılmaz
create or replace function public.koop_deneme_hatirlat() returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; v_gun int; v_n int := 0;
begin
  for r in select k.id, k.ad, e.bitis from public.kooperatifler k cross join lateral public._koop_abonelik_etkin(k.id) e
           where k.aktif and e.durum = 'deneme' and e.bitis is not null loop
    v_gun := (r.bitis at time zone 'Europe/Istanbul')::date - public._tr_bugun();
    if v_gun in (14, 3, 0) and not exists (select 1 from public.kooperatif_abonelik_istek i where i.kooperatif_id = r.id and i.kapandi is null) then
      perform public._koop_onay_bildir((select array_agg(y.user_id) from public.kooperatif_yetkilileri y where y.kooperatif_id = r.id and y.aktif and y.rol = 'yonetici' and y.user_id is not null),
        'koop-deneme:' || r.id || ':' || r.bitis::date || ':' || v_gun, case v_gun when 0 then 'Ücretsiz denemeniz bugün bitiyor' else 'Ücretsiz denemenizin bitmesine ' || v_gun || ' gün kaldı' end,
        'Size uygun paketi ve fiyatını panelde görebilirsiniz. Kayıtlarınız silinmez.', '/kooperatif');
      v_n := v_n + 1;
    elsif v_gun = 7 then
      perform public._koop_onay_bildir((select array_agg(user_id) from public.platform_admins), 'koop-deneme-yonetim:' || r.id || ':' || r.bitis::date,
        'Kooperatifin denemesi bitiyor', r.ad || ' için 7 gün kaldı.', '/yonetim');
      v_n := v_n + 1;
    end if;
  end loop;
  return v_n;
end $$;
revoke all on function public.koop_deneme_hatirlat() from public, anon, authenticated;

do $$ begin
  if exists (select 1 from cron.job where jobname = 'agrovia-koop-deneme') then perform cron.unschedule('agrovia-koop-deneme'); end if;
  perform cron.schedule('agrovia-koop-deneme', '0 6 * * *', 'select public.koop_deneme_hatirlat()'); -- Türkiye saatiyle 09.00
end $$;

notify pgrst, 'reload schema';

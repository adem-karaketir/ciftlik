-- Agrovia – 73. veritabanı dosyası: Agrovia AI kooperatif panelinde (Sürüm 4.76). Tekrar çalıştırılabilir.
-- Kime açık olduğu değişmez: ai_ayar.durum neyse odur. "Seçili işletmeler" durumunda kooperatif ayrıca seçilmelidir.
-- Soru ve cevap metni yine hiçbir yerde saklanmaz. Önce 72. dosya (20270209000001_asistan.sql) çalıştırılmış olmalı.

create table if not exists public.ai_kooperatif (
  kooperatif_id uuid primary key references public.kooperatifler(id) on delete cascade,
  secili boolean not null default false,   -- "seçili işletmeler" denemesi: platform yöneticisi açar
  kapali boolean not null default false,   -- kooperatif yöneticisi kendi kooperatifinde kapatır
  guncelleme timestamptz not null default now()
);
alter table public.ai_kooperatif enable row level security;
revoke all on public.ai_kooperatif from public, anon, authenticated;

-- Soru ya bir çiftlik ya da bir kooperatif adına sorulur (ikisi birden veya hiçbiri olamaz)
alter table public.ai_kullanim add column if not exists kooperatif_id uuid references public.kooperatifler(id) on delete cascade;
alter table public.ai_kullanim alter column farm_id drop not null;
alter table public.ai_kullanim drop constraint if exists ai_kullanim_tek_yer;
alter table public.ai_kullanim add constraint ai_kullanim_tek_yer check (num_nonnulls(farm_id, kooperatif_id) = 1);
create index if not exists ai_kullanim_koop on public.ai_kullanim (kooperatif_id, zaman);

-- _ai_denetle'nin kooperatif karşılığı. Kişi sınırı çiftlikle ortaktır, işletme sınırı kooperatife de aynen uygulanır; kooperatifte abonelik yoktur.
create or replace function public._ai_denetle_koop(p_koop uuid, out sebep text, out kalan int, out sinir int)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare a public.ai_ayar; i public.ai_kooperatif; g timestamptz := public._ai_gun_basi(); v uuid := auth.uid();
  k int; f int; t int; deneme int;
begin
  kalan := 0; sinir := 0;
  if v is null then sebep := 'giris'; return; end if;
  if p_koop is null or not public.kooperatif_yetkili_mi(p_koop) then sebep := 'uye_degil'; return; end if;
  select * into a from public.ai_ayar where id = 1;
  select * into i from public.ai_kooperatif where kooperatif_id = p_koop;
  if a.durum is null or a.durum = 'kapali'
     or (a.durum = 'yalniz_yonetici' and not public.platform_yonetici_mi())
     or (a.durum = 'secili' and not coalesce(i.secili, false)) then sebep := 'kapali'; return; end if;
  if coalesce(i.kapali, false) then sebep := 'isletme_kapali'; return; end if;
  sinir := a.kisi_sinir;
  select count(*) filter (where user_id = v and sonuc in ('bekliyor', 'tamam', 'iptal', 'denetim')),
         count(*) filter (where kooperatif_id = p_koop and sonuc in ('bekliyor', 'tamam', 'iptal', 'denetim')),
         count(*) filter (where sonuc in ('bekliyor', 'tamam', 'iptal', 'denetim')),
         count(*) filter (where user_id = v)
    into k, f, t, deneme from public.ai_kullanim where zaman >= g;
  kalan := greatest(0, least(a.kisi_sinir - k, a.isletme_sinir - f, a.genel_sinir - t));
  if k >= a.kisi_sinir or deneme >= a.kisi_sinir * 3 then sebep := 'kota_kisi'; kalan := 0;
  elsif f >= a.isletme_sinir then sebep := 'kota_isletme';
  elsif t >= a.genel_sinir then sebep := 'kota_genel';
  elsif (select count(*) from public.ai_kullanim where user_id = v and zaman > now() - interval '1 minute') >= 3 then sebep := 'hiz';
  end if;
end $$;

create or replace function public.ai_koop_durum(p_koop uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare d record;
begin
  select * into d from public._ai_denetle_koop(p_koop);
  return jsonb_build_object('gorunur', coalesce(d.sebep, '') not in ('giris', 'uye_degil', 'kapali', 'isletme_kapali'),
    'isletme_kapali', d.sebep is not distinct from 'isletme_kapali', 'sebep', d.sebep, 'kalan', d.kalan, 'sinir', d.sinir);
end $$;

-- rol: cevabın toplayıcıya göre yazılması için; istemciden değil buradan alınır
create or replace function public.ai_koop_soru_baslat(p_koop uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare d record; v_id uuid;
begin
  if auth.uid() is null then return jsonb_build_object('izin', false, 'sebep', 'giris', 'kalan', 0); end if;
  perform pg_advisory_xact_lock(hashtext('agrovia_ai_kota')); -- çiftlik tarafıyla aynı kilit: ortak sınırlar aşılamaz
  select * into d from public._ai_denetle_koop(p_koop);
  if d.sebep is not null then return jsonb_build_object('izin', false, 'sebep', d.sebep, 'kalan', d.kalan); end if;
  delete from public.ai_kullanim where zaman < now() - interval '90 days';
  insert into public.ai_kullanim (user_id, kooperatif_id) values (auth.uid(), p_koop) returning id into v_id;
  return jsonb_build_object('izin', true, 'id', v_id, 'kalan', greatest(0, d.kalan - 1),
    'rol', case when public.kooperatif_yonetici_mi(p_koop) then 'yonetici' else 'personel' end);
end $$;

-- Kooperatif yöneticisi kendi kooperatifinde kapatıp açar
create or replace function public.ai_koop_kapat(p_koop uuid, p_kapali boolean) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_kapali is null then raise exception 'Geçersiz değer' using errcode = '22023'; end if;
  if p_koop is null or not public.kooperatif_yonetici_mi(p_koop) then raise exception 'Bu ayarı yalnız kooperatif yöneticisi değiştirir.' using errcode = '42501'; end if;
  insert into public.ai_kooperatif (kooperatif_id, kapali) values (p_koop, p_kapali)
    on conflict (kooperatif_id) do update set kapali = excluded.kapali, guncelleme = now();
  return p_kapali;
end $$;

create or replace function public.ai_koop_sec(p_koop uuid, p_secili boolean) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ayarı yalnız platform yöneticisi değiştirir.' using errcode = '42501'; end if;
  insert into public.ai_kooperatif (kooperatif_id, secili) values (p_koop, coalesce(p_secili, false))
    on conflict (kooperatif_id) do update set secili = excluded.secili, guncelleme = now();
  return coalesce(p_secili, false);
end $$;

-- Yönetici özetine kooperatif listesi eklenir (öbür alanlar 72. dosyadakiyle aynı)
create or replace function public.ai_yonetim_ozet() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare g timestamptz := public._ai_gun_basi();
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu bölüm yalnız platform yöneticisine açıktır.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'ayar', (select to_jsonb(a) - 'id' from public.ai_ayar a where id = 1),
    'bugun', (select jsonb_build_object('soru', count(*), 'hak', count(*) filter (where sonuc in ('bekliyor', 'tamam', 'iptal', 'denetim')), 'hata', count(*) filter (where sonuc = 'hata'))
              from public.ai_kullanim where zaman >= g),
    'hafta', (select jsonb_build_object('soru', count(*), 'tamam', count(*) filter (where sonuc = 'tamam'), 'hata', count(*) filter (where sonuc = 'hata'),
                'bulunamadi', count(*) filter (where sonuc = 'bulunamadi'), 'denetim', count(*) filter (where sonuc = 'denetim'),
                'kisi', count(distinct user_id), 'parca', coalesce(sum(coalesce(giris_parca, 0) + coalesce(cikis_parca, 0)), 0),
                'ort_ms', round(avg(sure_ms) filter (where sonuc = 'tamam'))) from public.ai_kullanim where zaman >= g - interval '6 days'),
    'isletmeler', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'ad', f.ad, 'secili', coalesce(i.secili, false), 'kapali', coalesce(i.kapali, false)) order by f.ad), '[]')
                   from (select id, ad from public.farms order by ad limit 500) f left join public.ai_isletme i on i.farm_id = f.id),
    'kooperatifler', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'ad', k.ad, 'secili', coalesce(i.secili, false), 'kapali', coalesce(i.kapali, false)) order by k.ad), '[]')
                   from (select id, ad from public.kooperatifler where aktif order by ad limit 500) k left join public.ai_kooperatif i on i.kooperatif_id = k.id));
end $$;

revoke all on function public._ai_denetle_koop(uuid), public.ai_koop_durum(uuid), public.ai_koop_soru_baslat(uuid),
  public.ai_koop_kapat(uuid, boolean), public.ai_koop_sec(uuid, boolean), public.ai_yonetim_ozet() from public, anon, authenticated;
grant execute on function public.ai_koop_durum(uuid), public.ai_koop_soru_baslat(uuid), public.ai_koop_kapat(uuid, boolean),
  public.ai_koop_sec(uuid, boolean), public.ai_yonetim_ozet() to authenticated;

notify pgrst, 'reload schema';

-- Agrovia – 74. veritabanı dosyası: Agrovia AI servis kotası ve güvenlik düzeltmeleri. Tekrar çalıştırılabilir.
-- Önce 72 ve 73 çalıştırılmış olmalı. 72 veya 73 sonradan yeniden çalıştırılırsa BU DOSYA DA yeniden çalıştırılmalıdır
-- (eski, kullanıcıya açık "soru başlat" işlevleri geri gelir; burada kaldırılırlar).
-- "asistan" sunucu işlevinin yeni sürümüyle birlikte yayınlanır: eski işlev bu dosyadan sonra, yeni işlev bu dosyadan önce soru başlatamaz (güvenli yönde durur).
--
-- Ne değişir:
-- 1) Yapay zekâ servisine giden GERÇEK çağrılar ve metin parçaları (token), kullanıcı soru hakkından ayrı bir sayaçla sınırlanır (ai_servis_cagri).
-- 2) Soru başlatma ve servis yeri ayırma yalnız sunucu işlevinindir; kullanıcı kendi oturumuyla doğrudan çağırıp ortak hakları tüketemez.
-- 3) Yarım kalan sorular 3 dakika sonra kapatılır, hak geri verilir; servis tarafında belirsiz çağrı ayrılan miktar kadar SAYILIR.
-- 4) Servis çağrısından hemen önce yayın ayarı, üyelik, abonelik ve gizlilik onayları yeniden denetlenir (ai_servis_ayir).
-- 5) "Seçili işletmeler" veya "Herkes" + gerçek servis, Zero Data Retention ve ücretsiz plan sınırları onaylanmadan açılamaz.

/* ---------- Ayarlar ---------- */
-- Üst sınırlar ücretsiz planın sınırlarıdır (dakikada 10 istek, günde 100 istek, dakikada 8.000, günde 200.000 metin parçası; 22 Aralık 2026 incelemesi) ve
-- yönetici ekranından aşılamaz. Varsayılanlar bilerek biraz altındadır. Hesaba özel daha düşük sınır servisten öğrenilir (ai_servis_durum) ve o uygulanır.
alter table public.ai_ayar add column if not exists servis_dk_istek int not null default 8;
alter table public.ai_ayar add column if not exists servis_gun_istek int not null default 90;
alter table public.ai_ayar add column if not exists servis_dk_parca int not null default 7000;
alter table public.ai_ayar add column if not exists servis_gun_parca int not null default 180000;
alter table public.ai_ayar add column if not exists zdr_onay timestamptz;     -- Groq'ta Zero Data Retention açık: yönetici baktı
alter table public.ai_ayar add column if not exists sinir_onay timestamptz;   -- Groq ücretsiz plan sınırlarına yönetici baktı
alter table public.ai_ayar drop constraint if exists ai_ayar_servis;
-- Bu dosyanın eski hâliyle daha yüksek yazılmış değer varsa üst sınıra indirilir
update public.ai_ayar set servis_dk_istek = least(servis_dk_istek, 10), servis_gun_istek = least(servis_gun_istek, 100),
  servis_dk_parca = least(servis_dk_parca, 8000), servis_gun_parca = least(servis_gun_parca, 200000)
  where servis_dk_istek > 10 or servis_gun_istek > 100 or servis_dk_parca > 8000 or servis_gun_parca > 200000;
alter table public.ai_ayar add constraint ai_ayar_servis check (servis_dk_istek between 0 and 10 and servis_gun_istek between 0 and 100
  and servis_dk_parca between 0 and 8000 and servis_gun_parca between 0 and 200000);

/* ---------- Servis sayacı ---------- */
create table if not exists public.ai_servis_cagri (
  id uuid primary key default gen_random_uuid(),
  soru_id uuid unique references public.ai_kullanim(id) on delete set null,  -- hesap silinse de servis sayacı eksilmez; bir soru en çok bir çağrı
  zaman timestamptz not null default now(),
  model text not null,
  ayrilan int not null check (ayrilan > 0),
  -- acik: sürüyor • bitti: servis kullanımı bildirdi • ret: servis cevap üretmeden reddetti • belirsiz: bilinmiyor, ayrılan miktar sayılır
  durum text not null default 'acik' check (durum in ('acik', 'bitti', 'ret', 'belirsiz')),
  giris int check (giris >= 0),
  cikis int check (cikis >= 0)
);
comment on table public.ai_servis_cagri is 'Yapay zekâ servisine giden çağrıların sayacı. Kişi, soru ve cevap YAZILMAZ. 90 günden eski satırlar silinir.';
create index if not exists ai_servis_cagri_zaman on public.ai_servis_cagri (zaman);

-- Servisin kendi bildirdikleri (cevap başlıkları): bekleme süresi ve hesabın gerçek sınırları
create table if not exists public.ai_servis_durum (
  model text primary key,
  bekle_son timestamptz,
  gun_istek int,
  dk_parca int,
  gozlem timestamptz
);
alter table public.ai_servis_durum add column if not exists dk_istek int;
alter table public.ai_servis_durum add column if not exists gun_parca int;
alter table public.ai_servis_cagri enable row level security;
alter table public.ai_servis_durum enable row level security;
revoke all on public.ai_servis_cagri, public.ai_servis_durum from public, anon, authenticated;

/* ---------- Ortak yardımcılar ---------- */
-- Bu soru haktan düşer mi? Yarım kalmış (3 dakikadan eski "bekliyor") soru düşmez.
create or replace function public._ai_sayilir(p_sonuc text, p_zaman timestamptz) returns boolean
language sql stable set search_path = public, pg_temp as $$
  select p_sonuc in ('tamam', 'iptal', 'denetim') or (p_sonuc = 'bekliyor' and p_zaman > now() - interval '3 minutes')
$$;

-- Platform yöneticisi dışındakilere gerçek servis yalnız iki onay da varsa açıktır (ai_ayarla da denetler; bu, tabloya elle yazılırsa diye ikinci kilittir)
create or replace function public._ai_genel_uygun(a public.ai_ayar) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select a.durum not in ('secili', 'acik') or a.saglayici = 'taklit' or (a.zdr_onay is not null and a.sinir_onay is not null) or public.platform_yonetici_mi()
$$;

-- Yayın ayarı, üyelik, kapatma ve abonelik: soru başlarken ve servis çağrısından hemen önce AYNI denetim yapılır. null: izin var
create or replace function public._ai_yetki(p_farm uuid, p_koop uuid) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare a public.ai_ayar; v_secili boolean; v_kapali boolean;
begin
  if auth.uid() is null then return 'giris'; end if;
  if num_nonnulls(p_farm, p_koop) <> 1 then return 'uye_degil'; end if;
  if p_farm is not null then
    if not coalesce(public.uye_mi(p_farm), false) then return 'uye_degil'; end if;
    select secili, kapali into v_secili, v_kapali from public.ai_isletme where farm_id = p_farm;
  else
    if not coalesce(public.kooperatif_yetkili_mi(p_koop), false) then return 'uye_degil'; end if;
    select secili, kapali into v_secili, v_kapali from public.ai_kooperatif where kooperatif_id = p_koop;
  end if;
  select * into a from public.ai_ayar where id = 1;
  if a.durum is null or a.durum = 'kapali'
     or (a.durum = 'yalniz_yonetici' and not public.platform_yonetici_mi())
     or (a.durum = 'secili' and not coalesce(v_secili, false))
     or not public._ai_genel_uygun(a) then return 'kapali'; end if;
  if coalesce(v_kapali, false) then return 'isletme_kapali'; end if;
  if p_farm is not null and not coalesce((select e.yazma from public.abonelik_etkin(p_farm) e), false) then return 'abonelik'; end if;
  return null;
end $$;

create or replace function public._ai_denetle(p_farm uuid, out sebep text, out kalan int, out sinir int)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare a public.ai_ayar; g timestamptz := public._ai_gun_basi(); v uuid := auth.uid();
  k int; f int; t int; deneme int;
begin
  kalan := 0; sinir := 0;
  sebep := public._ai_yetki(p_farm, null);
  if sebep is not null then return; end if;
  select * into a from public.ai_ayar where id = 1;
  sinir := a.kisi_sinir;
  select count(*) filter (where user_id = v and public._ai_sayilir(sonuc, zaman)),
         count(*) filter (where farm_id = p_farm and public._ai_sayilir(sonuc, zaman)),
         count(*) filter (where public._ai_sayilir(sonuc, zaman)),
         count(*) filter (where user_id = v)
    into k, f, t, deneme from public.ai_kullanim where zaman >= g;
  kalan := greatest(0, least(a.kisi_sinir - k, a.isletme_sinir - f, a.genel_sinir - t));
  -- Hakkı düşmeyen denemeler (hata, bulunamadı) de sınırsız değildir: günde en çok sınırın 3 katı
  if k >= a.kisi_sinir or deneme >= a.kisi_sinir * 3 then sebep := 'kota_kisi'; kalan := 0;
  elsif f >= a.isletme_sinir then sebep := 'kota_isletme';
  elsif t >= a.genel_sinir then sebep := 'kota_genel';
  elsif (select count(*) from public.ai_kullanim where user_id = v and zaman > now() - interval '1 minute') >= 3 then sebep := 'hiz';
  end if;
end $$;

create or replace function public._ai_denetle_koop(p_koop uuid, out sebep text, out kalan int, out sinir int)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare a public.ai_ayar; g timestamptz := public._ai_gun_basi(); v uuid := auth.uid();
  k int; f int; t int; deneme int;
begin
  kalan := 0; sinir := 0;
  sebep := public._ai_yetki(null, p_koop);
  if sebep is not null then return; end if;
  select * into a from public.ai_ayar where id = 1;
  sinir := a.kisi_sinir;
  select count(*) filter (where user_id = v and public._ai_sayilir(sonuc, zaman)),
         count(*) filter (where kooperatif_id = p_koop and public._ai_sayilir(sonuc, zaman)),
         count(*) filter (where public._ai_sayilir(sonuc, zaman)),
         count(*) filter (where user_id = v)
    into k, f, t, deneme from public.ai_kullanim where zaman >= g;
  kalan := greatest(0, least(a.kisi_sinir - k, a.isletme_sinir - f, a.genel_sinir - t));
  if k >= a.kisi_sinir or deneme >= a.kisi_sinir * 3 then sebep := 'kota_kisi'; kalan := 0;
  elsif f >= a.isletme_sinir then sebep := 'kota_isletme';
  elsif t >= a.genel_sinir then sebep := 'kota_genel';
  elsif (select count(*) from public.ai_kullanim where user_id = v and zaman > now() - interval '1 minute') >= 3 then sebep := 'hiz';
  end if;
end $$;

-- Servisten son 1 dakika ve son 24 saatte ne kullanıldı (24 saat kayan pencere: servisin günü hangi saatte yenilenirse yenilensin aşılmaz)
create or replace function public._ai_servis_sayac(out dk_istek int, out gun_istek int, out dk_parca bigint, out gun_parca bigint)
language sql stable security definer set search_path = public, pg_temp as $$
  with c as (select zaman, case durum when 'bitti' then coalesce(giris, 0) + coalesce(cikis, 0) when 'ret' then 0 else ayrilan end as p
             from public.ai_servis_cagri where zaman > now() - interval '24 hours')
  select count(*) filter (where zaman > now() - interval '1 minute')::int, count(*)::int,
         coalesce(sum(p) filter (where zaman > now() - interval '1 minute'), 0)::bigint, coalesce(sum(p), 0)::bigint from c
$$;

-- Yarım kalanları kapatır; yalnız kota kilidi alınmışken çağrılır
create or replace function public._ai_yarim_kapat() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.ai_kullanim set sonuc = 'hata', hata_kod = 'yarim' where sonuc = 'bekliyor' and zaman <= now() - interval '3 minutes';
  update public.ai_servis_cagri set durum = 'belirsiz' where durum = 'acik' and zaman <= now() - interval '3 minutes';
end $$;

/* ---------- Soru başlat: yalnız sunucu işlevi ---------- */
-- p_kim: sunucu işlevinin Supabase Auth'a DOĞRULATTIĞI oturumun içeriği. Üyelik denetimleri bu kişi adına yapılır.
create or replace function public.ai_sunucu_baslat(p_kim jsonb, p_farm uuid default null, p_koop uuid default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare d record; v_id uuid; v_user uuid; e1 text := current_setting('request.jwt.claims', true); e2 text := current_setting('request.jwt.claim.sub', true);
  e3 text := current_setting('request.jwt.claim', true); j jsonb;
begin
  begin v_user := (p_kim ->> 'sub')::uuid; exception when others then v_user := null; end;
  if v_user is null or p_kim ->> 'role' is distinct from 'authenticated' then return jsonb_build_object('izin', false, 'sebep', 'giris', 'kalan', 0); end if;
  if num_nonnulls(p_farm, p_koop) <> 1 then return jsonb_build_object('izin', false, 'sebep', 'uye_degil', 'kalan', 0); end if;
  perform pg_advisory_xact_lock(hashtext('agrovia_ai_kota'));
  perform public._ai_yarim_kapat();
  delete from public.ai_kullanim where zaman < now() - interval '90 days';
  delete from public.ai_servis_cagri where zaman < now() - interval '90 days';
  perform set_config('request.jwt.claims', p_kim::text, true), set_config('request.jwt.claim', p_kim::text, true), set_config('request.jwt.claim.sub', v_user::text, true);
  if p_koop is null then select * into d from public._ai_denetle(p_farm); else select * into d from public._ai_denetle_koop(p_koop); end if;
  if d.sebep is not null then j := jsonb_build_object('izin', false, 'sebep', d.sebep, 'kalan', d.kalan);
  else
    insert into public.ai_kullanim (user_id, farm_id, kooperatif_id) values (v_user, p_farm, p_koop) returning id into v_id;
    j := jsonb_build_object('izin', true, 'id', v_id, 'kalan', greatest(0, d.kalan - 1));
    if p_koop is not null then j := j || jsonb_build_object('rol', case when public.kooperatif_yonetici_mi(p_koop) then 'yonetici' else 'personel' end); end if;
  end if;
  perform set_config('request.jwt.claims', coalesce(e1, ''), true), set_config('request.jwt.claim', coalesce(e3, ''), true), set_config('request.jwt.claim.sub', coalesce(e2, ''), true);
  return j;
end $$;

/* ---------- Servis yeri ayır: gerçek çağrıdan hemen önce, yalnız sunucu işlevi ---------- */
-- p_kim: sorunun başındaki doğrulanmış kişi (ai_sunucu_baslat ile aynı içerik); sorunun sahibi değilse yer ayrılmaz.
-- Soru başladıktan sonra AI kapatıldıysa, üyelik/abonelik bittiyse veya onay geri alındıysa çağrı yapılmaz.
-- sebep: soru (geçersiz/bitmiş/ikinci kez) | giris | uye_degil | kapali | isletme_kapali | abonelik | servis_buyuk | servis_bekle | servis_dk | servis_gun. bekle: kaç saniye sonra denenebilir.
drop function if exists public.ai_servis_ayir(uuid, int);
create or replace function public.ai_servis_ayir(p_id uuid, p_parca int, p_kim jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare a public.ai_ayar; q public.ai_kullanim; g public.ai_servis_durum; s record; v_user uuid; v_sebep text;
  v_dki int; v_guni int; v_dkp int; v_gunp int;
  e1 text := current_setting('request.jwt.claims', true); e2 text := current_setting('request.jwt.claim.sub', true); e3 text := current_setting('request.jwt.claim', true);
begin
  if p_parca is null or p_parca < 1 then raise exception 'Geçersiz miktar' using errcode = '22023'; end if;
  begin v_user := (p_kim ->> 'sub')::uuid; exception when others then v_user := null; end;
  perform pg_advisory_xact_lock(hashtext('agrovia_ai_kota'));
  -- Ayar satırı kilitlenir: aynı anda "kapat"a basılırsa ya kapanış beklenir ya da çağrı ondan önce sayılır
  select * into a from public.ai_ayar where id = 1 for share;
  select * into q from public.ai_kullanim where id = p_id and sonuc = 'bekliyor' and zaman > now() - interval '2 minutes';
  if not found or exists (select 1 from public.ai_servis_cagri where soru_id = p_id) then return jsonb_build_object('izin', false, 'sebep', 'soru'); end if;
  if v_user is null or q.user_id is distinct from v_user or p_kim ->> 'role' is distinct from 'authenticated' then return jsonb_build_object('izin', false, 'sebep', 'giris'); end if;
  perform set_config('request.jwt.claims', p_kim::text, true), set_config('request.jwt.claim', p_kim::text, true), set_config('request.jwt.claim.sub', v_user::text, true);
  v_sebep := public._ai_yetki(q.farm_id, q.kooperatif_id);
  perform set_config('request.jwt.claims', coalesce(e1, ''), true), set_config('request.jwt.claim', coalesce(e3, ''), true), set_config('request.jwt.claim.sub', coalesce(e2, ''), true);
  if v_sebep is not null then return jsonb_build_object('izin', false, 'sebep', v_sebep); end if;
  -- Deneme servisi dışarı bağlanmaz: sayaca yazılmaz
  if a.saglayici = 'taklit' then return jsonb_build_object('izin', true, 'saglayici', a.saglayici, 'model', a.model); end if;
  select * into g from public.ai_servis_durum where model = a.model;
  if g.bekle_son > now() then return jsonb_build_object('izin', false, 'sebep', 'servis_bekle', 'bekle', ceil(extract(epoch from g.bekle_son - now()))::int); end if;
  -- Servisin bildirdiği hesaba özel sınır bizimkinden düşükse o geçerlidir; yüksekse bizimki kalır (kendiliğinden artmaz). least() boş değeri atlar.
  v_dki := least(a.servis_dk_istek, g.dk_istek); v_guni := least(a.servis_gun_istek, g.gun_istek); v_dkp := least(a.servis_dk_parca, g.dk_parca); v_gunp := least(a.servis_gun_parca, g.gun_parca);
  if p_parca > v_dkp then return jsonb_build_object('izin', false, 'sebep', 'servis_buyuk'); end if;
  select * into s from public._ai_servis_sayac();
  if s.gun_istek + 1 > v_guni or s.gun_parca + p_parca > v_gunp then return jsonb_build_object('izin', false, 'sebep', 'servis_gun'); end if;
  if s.dk_istek + 1 > v_dki or s.dk_parca + p_parca > v_dkp then return jsonb_build_object('izin', false, 'sebep', 'servis_dk', 'bekle', 60); end if;
  insert into public.ai_servis_cagri (soru_id, model, ayrilan) values (p_id, a.model, p_parca);
  return jsonb_build_object('izin', true, 'saglayici', a.saglayici, 'model', a.model);
end $$;

/* ---------- Soru bitir: hak ve servis sayacı TEK işlemde kapanır; tekrar çağrılması zararsızdır ---------- */
drop function if exists public.ai_sunucu_bitir(uuid, text, text, text, int, int, int, text, int, int, int);
create or replace function public.ai_sunucu_bitir(p_id uuid, p_sonuc text, p_hata text default null, p_model text default null,
  p_giris int default null, p_cikis int default null, p_sure int default null, p_servis text default null, p_bekle int default null,
  p_sinir_istek int default null, p_sinir_parca int default null, p_sinir_dk_istek int default null, p_sinir_gun_parca int default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_kapandi boolean; q public.ai_kullanim; a public.ai_ayar; c public.ai_servis_cagri; g timestamptz := public._ai_gun_basi(); k int; f int; t int;
begin
  if p_sonuc is null or p_sonuc = 'bekliyor' then raise exception 'Geçersiz sonuç' using errcode = '22023'; end if;
  if p_servis is not null and p_servis not in ('bitti', 'ret', 'belirsiz') then raise exception 'Geçersiz servis sonucu' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('agrovia_ai_kota'));
  update public.ai_kullanim set sonuc = p_sonuc, hata_kod = left(p_hata, 40), model = left(p_model, 80), giris_parca = p_giris, cikis_parca = p_cikis, sure_ms = p_sure
    where id = p_id and sonuc = 'bekliyor';
  v_kapandi := found;
  -- Kullanım bilinmiyorsa "bitti" kabul edilmez: ayrılan miktar sayılmaya devam eder
  update public.ai_servis_cagri set giris = p_giris, cikis = p_cikis,
      durum = case when p_servis = 'bitti' and p_giris is not null and p_cikis is not null then 'bitti' when p_servis = 'ret' then 'ret' else 'belirsiz' end
    where soru_id = p_id and (durum = 'acik' or (durum = 'belirsiz' and p_servis = 'bitti')) returning * into c;
  -- p_sinir_istek: günlük istek • p_sinir_parca: dakikalık parça (cevap başlıkları) • ötekiler yalnız servis reddettiğinde öğrenilir
  if c.id is not null and (p_bekle > 0 or p_sinir_istek > 0 or p_sinir_parca > 0 or p_sinir_dk_istek > 0 or p_sinir_gun_parca > 0) then
    insert into public.ai_servis_durum as d (model, bekle_son, gun_istek, dk_parca, dk_istek, gun_parca, gozlem)
      values (c.model, case when p_bekle > 0 then now() + make_interval(secs => least(p_bekle, 86400)) end, nullif(greatest(p_sinir_istek, 0), 0), nullif(greatest(p_sinir_parca, 0), 0),
              nullif(greatest(p_sinir_dk_istek, 0), 0), nullif(greatest(p_sinir_gun_parca, 0), 0),
              case when p_sinir_istek > 0 or p_sinir_parca > 0 or p_sinir_dk_istek > 0 or p_sinir_gun_parca > 0 then now() end)
      on conflict (model) do update set bekle_son = greatest(d.bekle_son, excluded.bekle_son), gun_istek = coalesce(excluded.gun_istek, d.gun_istek),
        dk_parca = coalesce(excluded.dk_parca, d.dk_parca), dk_istek = coalesce(excluded.dk_istek, d.dk_istek), gun_parca = coalesce(excluded.gun_parca, d.gun_parca),
        gozlem = coalesce(excluded.gozlem, d.gozlem);
  end if;
  select * into q from public.ai_kullanim where id = p_id;
  if not found then return jsonb_build_object('kapandi', false); end if;
  select * into a from public.ai_ayar where id = 1;
  select count(*) filter (where user_id = q.user_id), count(*) filter (where farm_id = q.farm_id or kooperatif_id = q.kooperatif_id), count(*)
    into k, f, t from public.ai_kullanim where zaman >= g and public._ai_sayilir(sonuc, zaman);
  return jsonb_build_object('kapandi', v_kapandi, 'kalan', greatest(0, least(a.kisi_sinir - k, a.isletme_sinir - f, a.genel_sinir - t)),
    'dolu', case when k >= a.kisi_sinir then 'kota_kisi' when f >= a.isletme_sinir then 'kota_isletme' when t >= a.genel_sinir then 'kota_genel' end);
end $$;

/* ---------- Platform yöneticisi ---------- */
create or replace function public._ai_servis_ozet() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('gun_istek', s.gun_istek, 'gun_parca', s.gun_parca, 'dk_istek', s.dk_istek, 'dk_parca', s.dk_parca,
    'belirsiz', (select count(*) from public.ai_servis_cagri where durum = 'belirsiz' and zaman > now() - interval '24 hours'),
    'bekle_son', (select bekle_son from public.ai_servis_durum d join public.ai_ayar a on a.model = d.model where bekle_son > now()),
    'gozlem', (select jsonb_build_object('gun_istek', d.gun_istek, 'dk_parca', d.dk_parca, 'dk_istek', d.dk_istek, 'gun_parca', d.gun_parca, 'zaman', d.gozlem) from public.ai_servis_durum d join public.ai_ayar a on a.model = d.model where d.gozlem is not null))
  from public._ai_servis_sayac() s
$$;

create or replace function public.ai_yonetim_ozet() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare g timestamptz := public._ai_gun_basi();
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu bölüm yalnız platform yöneticisine açıktır.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'ayar', (select to_jsonb(a) - 'id' from public.ai_ayar a where id = 1),
    'bugun', (select jsonb_build_object('soru', count(*), 'hak', count(*) filter (where public._ai_sayilir(sonuc, zaman)), 'hata', count(*) filter (where sonuc = 'hata'))
              from public.ai_kullanim where zaman >= g),
    'hafta', (select jsonb_build_object('soru', count(*), 'tamam', count(*) filter (where sonuc = 'tamam'), 'hata', count(*) filter (where sonuc = 'hata'),
                'bulunamadi', count(*) filter (where sonuc = 'bulunamadi'), 'denetim', count(*) filter (where sonuc = 'denetim'),
                'kisi', count(distinct user_id), 'parca', coalesce(sum(coalesce(giris_parca, 0) + coalesce(cikis_parca, 0)), 0),
                'ort_ms', round(avg(sure_ms) filter (where sonuc = 'tamam'))) from public.ai_kullanim where zaman >= g - interval '6 days'),
    'servis', public._ai_servis_ozet(),
    'isletmeler', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'ad', f.ad, 'secili', coalesce(i.secili, false), 'kapali', coalesce(i.kapali, false)) order by f.ad), '[]')
                   from (select id, ad from public.farms order by ad limit 500) f left join public.ai_isletme i on i.farm_id = f.id),
    'kooperatifler', (select coalesce(jsonb_agg(jsonb_build_object('id', k.id, 'ad', k.ad, 'secili', coalesce(i.secili, false), 'kapali', coalesce(i.kapali, false)) order by k.ad), '[]')
                   from (select id, ad from public.kooperatifler where aktif order by ad limit 500) k left join public.ai_kooperatif i on i.kooperatif_id = k.id));
end $$;

create or replace function public.ai_ayarla(p_durum text, p_saglayici text, p_model text, p_kisi int, p_isletme int, p_genel int) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare a public.ai_ayar;
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ayarı yalnız platform yöneticisi değiştirir.' using errcode = '42501'; end if;
  select * into a from public.ai_ayar where id = 1 for update;
  -- Sınırlar modele göredir: model değişince yeniden bakılmalıdır
  if a.model is distinct from trim(p_model) then update public.ai_ayar set sinir_onay = null where id = 1; a.sinir_onay := null; end if;
  if p_durum in ('secili', 'acik') and p_saglayici <> 'taklit' and (a.zdr_onay is null or a.sinir_onay is null) then
    raise exception 'Önce Zero Data Retention ve ücretsiz plan sınırları onaylanmalı.' using errcode = '42501'; end if;
  update public.ai_ayar set durum = p_durum, saglayici = p_saglayici, model = trim(p_model), kisi_sinir = p_kisi, isletme_sinir = p_isletme, genel_sinir = p_genel, guncelleme = now() where id = 1;
  return public.ai_yonetim_ozet();
end $$;

create or replace function public.ai_servis_ayarla(p_dk_istek int, p_gun_istek int, p_dk_parca int, p_gun_parca int) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ayarı yalnız platform yöneticisi değiştirir.' using errcode = '42501'; end if;
  update public.ai_ayar set servis_dk_istek = p_dk_istek, servis_gun_istek = p_gun_istek, servis_dk_parca = p_dk_parca, servis_gun_parca = p_gun_parca, guncelleme = now() where id = 1;
  return public.ai_yonetim_ozet();
end $$;

create or replace function public.ai_onayla(p_tur text, p_onay boolean) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ayarı yalnız platform yöneticisi değiştirir.' using errcode = '42501'; end if;
  if p_tur is null or p_tur not in ('zdr', 'sinir') or p_onay is null then raise exception 'Geçersiz değer' using errcode = '22023'; end if;
  update public.ai_ayar set zdr_onay = case when p_tur <> 'zdr' then zdr_onay when p_onay then now() end,
    sinir_onay = case when p_tur <> 'sinir' then sinir_onay when p_onay then now() end, guncelleme = now() where id = 1;
  return public.ai_yonetim_ozet();
end $$;

/* ---------- Yetkiler ---------- */
-- Kullanıcının kendi oturumuyla çağırabildiği eski işlevler kaldırılır
drop function if exists public.ai_soru_baslat(uuid);
drop function if exists public.ai_koop_soru_baslat(uuid);
drop function if exists public.ai_soru_bitir(uuid, text, text, text, int, int, int);

revoke all on function public._ai_sayilir(text, timestamptz), public._ai_genel_uygun(public.ai_ayar), public._ai_yetki(uuid, uuid), public._ai_denetle(uuid), public._ai_denetle_koop(uuid),
  public._ai_servis_sayac(), public._ai_yarim_kapat(), public._ai_servis_ozet(), public.ai_sunucu_baslat(jsonb, uuid, uuid), public.ai_servis_ayir(uuid, int, jsonb),
  public.ai_sunucu_bitir(uuid, text, text, text, int, int, int, text, int, int, int, int, int), public.ai_yonetim_ozet(), public.ai_ayarla(text, text, text, int, int, int),
  public.ai_servis_ayarla(int, int, int, int), public.ai_onayla(text, boolean) from public, anon, authenticated;
grant execute on function public.ai_yonetim_ozet(), public.ai_ayarla(text, text, text, int, int, int), public.ai_servis_ayarla(int, int, int, int), public.ai_onayla(text, boolean) to authenticated;
grant execute on function public.ai_sunucu_baslat(jsonb, uuid, uuid), public.ai_servis_ayir(uuid, int, jsonb), public.ai_sunucu_bitir(uuid, text, text, text, int, int, int, text, int, int, int, int, int) to service_role;

notify pgrst, 'reload schema';

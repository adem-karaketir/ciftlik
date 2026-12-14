-- =====================================================================
-- Agrovia 47. veritabanı dosyası (Sürüm 4.11) – kooperatifin Excel ile açılışı (üyeler, devreden hesap, ayın sütü)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 38. dosyadan (kooperatif para) SONRA çalıştırın.
--
-- İşletme sahibinin kararı (14 Aralık 2026): kooperatif geçmiş kayıtlarını tek tek girmez; Excel şablonuyla üyelerini ve
-- her üyenin devreden hesabını yükler, her şey o tarihten itibaren uygulamada devam eder. Ayın ortasında başlanırsa
-- ayın 1'inden o güne kadarki süt üye başına TOPLAM kg olarak girilir (günlük değil), böylece o ayın hesabı eksik çıkmaz.
--  1) kooperatif_sut_devir: üyenin bir aydaki "uygulamadan önceki" süt toplamı (ay, son gün, kg). Günlük süt tablosuna
--     yazılmaz (grafikler ve çiftçinin karnesi bozulmasın); yalnız aylık hesap ve cari (süt bedeli) bunu sayar.
--  2) koop_acilis_yukle: Excel'den okunan bütün satırları TEK İŞLEMDE yazar; bir hata olursa hiçbir şey yazılmaz.
--     Yeni üyeler eklenir, var olanlar üye no ile eşleşir (isim farklıysa durur). Devreden bakiye cari başlangıcına
--     (ayın 1'i) "Devreden bakiye" olarak yazılır; üyenin devreden bakiyesi zaten varsa tekrar yazılmaz. Depodaki yem
--     miktarı bugünün tarihiyle sayım olarak yazılır.
--  3) koop_sut_devir_degistir: yanlış girilen devir sütünü yönetici düzeltir veya siler.
--  4) koop_finans: aylık süt toplamlarına devir sütü de katılır.
-- Bu dosya çalıştırılmadıysa uygulama Excel ile yüklemede "veritabanı dosyası çalıştırılmalı" der; başka bir şey bozulmaz.
-- =====================================================================

do $$
begin
  if to_regprocedure('public.koop_cari_ekle(uuid,text,date,text,jsonb)') is null then
    raise exception 'Önce 38. dosyayı (20270106000001_kooperatif_para.sql) çalıştırın, sonra bu dosyayı.';
  end if;
end $$;

-- ---------------- 1) Ayın devir sütü ----------------
create table if not exists public.kooperatif_sut_devir (
  id uuid primary key default gen_random_uuid(),
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  uye_id uuid not null references public.kooperatif_uyeleri(id) on delete cascade,
  ay date not null check (extract(day from ay) = 1),
  bitis date not null,
  kg numeric(10,1) not null check (kg > 0 and kg < 10000000),
  olusturan_ad text,
  olusturma timestamptz not null default now(),
  check (bitis >= ay and bitis < (ay + interval '1 month')::date),
  unique (uye_id, ay)
);
create index if not exists kooperatif_sut_devir_koop on public.kooperatif_sut_devir (kooperatif_id, ay);
alter table public.kooperatif_sut_devir enable row level security;
revoke all on public.kooperatif_sut_devir from anon, authenticated;
grant select on public.kooperatif_sut_devir to authenticated;
drop policy if exists koop_sut_devir_oku on public.kooperatif_sut_devir;
create policy koop_sut_devir_oku on public.kooperatif_sut_devir for select to authenticated
  using (public.koop_uye_erisim_mi(kooperatif_id, uye_id));

-- İsim karşılaştırması: büyük/küçük harf, Türkçe harf farkı (ş/s, ı/i, ç/c…) ve fazla boşluk dikkate alınmaz (uygulamadaki adAnahtar ile aynı)
create or replace function public._koop_ad_esit(a text, b text) returns boolean
language sql immutable set search_path = public as $$
  select lower(translate(regexp_replace(trim(coalesce(a, '')), '\s+', ' ', 'g'), 'ÇĞİIŞÖÜçğıöşü', 'CGIISOUcgiosu'))
       = lower(translate(regexp_replace(trim(coalesce(b, '')), '\s+', ' ', 'g'), 'ÇĞİIŞÖÜçğıöşü', 'CGIISOUcgiosu'))
$$;
revoke all on function public._koop_ad_esit(text, text) from public, anon, authenticated;

-- ---------------- 2) Excel ile açılış ----------------
-- p_veri: {"sut_bitis": "YYYY-MM-DD" | null, "guncelle": bool,
--          "uyeler": [{"no", "ad", "telefon", "koy", "bakiye" (+ üye alacaklı, − üye borçlu), "sut_kg"}],
--          "yem": [{"yem_id", "miktar"}]}
-- Açılış ayı her zaman bu ayın 1'idir. Dönüş: sayılar (jsonb)
create or replace function public.koop_acilis_yukle(p_koop uuid, p_veri jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_bugun date := public._tr_bugun();
  v_ay date := date_trunc('month', public._tr_bugun())::date;
  v_bitis date; v_bas date; v_ad text; r jsonb; u record; v_uye uuid;
  v_no text; v_uad text; v_tel text; v_koy text; v_bakiye numeric; v_kg numeric; v_guncelle boolean;
  v_para boolean := false; v_t date;
  n_yeni int := 0; n_gun int := 0; n_bak int := 0; n_bak_atla int := 0; n_sut int := 0; n_sut_atla int := 0; n_yem int := 0;
begin
  perform public._koop_yonetici_sart(p_koop);
  if jsonb_typeof(p_veri) is distinct from 'object' or jsonb_typeof(p_veri->'uyeler') is distinct from 'array' then
    raise exception 'Geçersiz veri.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_veri->'uyeler') > 5000 or jsonb_array_length(coalesce(p_veri->'yem', '[]'::jsonb)) > 500 then
    raise exception 'Dosyada çok fazla satır var (en çok 5.000 üye).' using errcode = '22023';
  end if;
  v_guncelle := coalesce((p_veri->>'guncelle')::boolean, false);
  v_bitis := nullif(p_veri->>'sut_bitis', '')::date;
  if v_bitis is not null and (v_bitis < v_ay or v_bitis >= v_bugun) then
    raise exception 'Ayın sütü bu ayın 1''inden dünkü güne kadar olmalı.' using errcode = '22023';
  end if;
  v_ad := public._koop_gorunen_ad(p_koop);

  -- Bakiye veya süt varsa cari bu ayın 1'inde başlar (öncesinde kayıt varsa koop_cari_baslangic reddeder)
  select bool_or(coalesce(nullif(x->>'bakiye', '')::numeric, 0) <> 0 or coalesce(nullif(x->>'sut_kg', '')::numeric, 0) > 0)
    into v_para from jsonb_array_elements(p_veri->'uyeler') x;
  if coalesce(v_para, false) then
    select a.cari_baslangic into v_t from public.kooperatif_ayarlari a where a.kooperatif_id = p_koop;
    if v_t is distinct from v_ay then
      if exists (select 1 from public.kooperatif_cari where kooperatif_id = p_koop and not iptal and tur <> 'acilis' and tarih < v_ay)
         or exists (select 1 from public.kooperatif_yem_satis where kooperatif_id = p_koop and durum <> 'iptal' and odeme = 'cari' and tarih < v_ay) then
        raise exception 'Kooperatifin hesabı % tarihinde başlamış ve bu aydan önce kayıtları var. Devreden hesap yalnız hesabı yeni başlayan kooperatife yüklenir; bakiye ve süt sütunlarını boş bırakıp yalnız üyeleri yükleyebilirsiniz.',
          to_char(coalesce(v_t, v_ay), 'DD.MM.YYYY') using errcode = '22023';
      end if;
      insert into public.kooperatif_ayarlari (kooperatif_id, cari_baslangic, guncelleme) values (p_koop, v_ay, now())
      on conflict (kooperatif_id) do update set cari_baslangic = excluded.cari_baslangic, guncelleme = now();
      update public.kooperatif_cari set tarih = v_ay where kooperatif_id = p_koop and tur = 'acilis' and tarih <> v_ay;
    end if;
  end if;
  v_bas := v_ay;

  for r in select * from jsonb_array_elements(p_veri->'uyeler') loop
    v_no := trim(coalesce(r->>'no', ''));
    v_uad := regexp_replace(trim(coalesce(r->>'ad', '')), '\s+', ' ', 'g');
    v_tel := nullif(left(trim(coalesce(r->>'telefon', '')), 20), '');
    v_koy := nullif(left(trim(coalesce(r->>'koy', '')), 60), '');
    v_bakiye := round(coalesce(nullif(r->>'bakiye', '')::numeric, 0), 2);
    v_kg := round(coalesce(nullif(r->>'sut_kg', '')::numeric, 0), 1);
    if length(v_no) not between 1 and 20 then raise exception 'Üye no boş veya çok uzun (%).', v_no using errcode = '22023'; end if;
    if length(v_uad) not between 2 and 80 then raise exception 'Üye % için ad soyad yazın.', v_no using errcode = '22023'; end if;
    if abs(v_bakiye) >= 100000000 then raise exception 'Üye % için bakiye çok büyük.', v_no using errcode = '22023'; end if;
    if v_kg < 0 or v_kg >= 10000000 then raise exception 'Üye % için süt miktarı geçersiz.', v_no using errcode = '22023'; end if;

    select * into u from public.kooperatif_uyeleri where kooperatif_id = p_koop and uye_no = v_no for update;
    if found then
      if not public._koop_ad_esit(u.ad, v_uad) then
        raise exception 'Üye no % sistemde "%" adıyla kayıtlı, dosyada "%" yazıyor.', v_no, u.ad, v_uad using errcode = '22023';
      end if;
      v_uye := u.id;
      if v_guncelle and ((v_tel is not null and v_tel is distinct from u.telefon) or (v_koy is not null and v_koy is distinct from u.koy)) then
        update public.kooperatif_uyeleri set telefon = coalesce(v_tel, telefon), koy = coalesce(v_koy, koy) where id = v_uye;
        n_gun := n_gun + 1;
      end if;
    else
      insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad, telefon, koy) values (p_koop, v_no, v_uad, v_tel, v_koy)
      returning id into v_uye;
      n_yeni := n_yeni + 1;
    end if;

    if v_bakiye <> 0 then
      if exists (select 1 from public.kooperatif_cari where uye_id = v_uye and tur = 'acilis' and not iptal) then
        n_bak_atla := n_bak_atla + 1;
      else
        insert into public.kooperatif_cari (kooperatif_id, uye_id, tarih, tur, tutar, aciklama, olusturan_ad)
        values (p_koop, v_uye, v_bas, 'acilis', v_bakiye, 'Açılış (Excel)', v_ad);
        n_bak := n_bak + 1;
      end if;
    end if;

    if v_kg > 0 then
      if v_bitis is null then raise exception 'Ayın 1''inde başlayan açılışta ayın sütü yazılmaz (üye %).', v_no using errcode = '22023'; end if;
      if exists (select 1 from public.kooperatif_sut_devir where uye_id = v_uye and ay = v_ay) then
        n_sut_atla := n_sut_atla + 1;
      else
        select min(tarih) into v_t from public.kooperatif_sut where uye_id = v_uye and tarih between v_ay and v_bitis;
        if v_t is not null then
          raise exception 'Üye % için % tarihinde uygulamada süt kaydı var; ayın sütü iki kez sayılır. O üyenin süt toplamını boş bırakın.', v_no, to_char(v_t, 'DD.MM.YYYY') using errcode = '22023';
        end if;
        insert into public.kooperatif_sut_devir (kooperatif_id, uye_id, ay, bitis, kg, olusturan_ad) values (p_koop, v_uye, v_ay, v_bitis, v_kg, v_ad);
        n_sut := n_sut + 1;
      end if;
    end if;
  end loop;

  for r in select * from jsonb_array_elements(coalesce(p_veri->'yem', '[]'::jsonb)) loop
    perform public.koop_depo_hareket_ekle(p_koop, (r->>'yem_id')::uuid, 'sayim', (r->>'miktar')::numeric, v_bugun, null, 'Açılış sayımı (Excel)');
    n_yem := n_yem + 1;
  end loop;

  return jsonb_build_object('yeni_uye', n_yeni, 'guncellenen', n_gun, 'bakiye', n_bak, 'bakiye_atlanan', n_bak_atla,
    'sut', n_sut, 'sut_atlanan', n_sut_atla, 'yem', n_yem, 'baslangic', case when coalesce(v_para, false) then v_bas end);
end $$;
revoke all on function public.koop_acilis_yukle(uuid, jsonb) from public, anon;
grant execute on function public.koop_acilis_yukle(uuid, jsonb) to authenticated;

-- ---------------- 3) Devir sütünü düzeltme ----------------
-- p_kg null veya 0: siler
create or replace function public.koop_sut_devir_degistir(p_koop uuid, p_uye uuid, p_ay date, p_kg numeric) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._koop_yonetici_sart(p_koop);
  if not exists (select 1 from public.kooperatif_sut_devir where kooperatif_id = p_koop and uye_id = p_uye and ay = p_ay) then
    raise exception 'Kayıt bulunamadı.' using errcode = 'P0002';
  end if;
  if coalesce(p_kg, 0) <= 0 then
    delete from public.kooperatif_sut_devir where kooperatif_id = p_koop and uye_id = p_uye and ay = p_ay;
  else
    if p_kg >= 10000000 then raise exception 'Süt miktarı geçersiz.' using errcode = '22023'; end if;
    update public.kooperatif_sut_devir set kg = round(p_kg, 1), olusturan_ad = public._koop_gorunen_ad(p_koop), olusturma = now()
    where kooperatif_id = p_koop and uye_id = p_uye and ay = p_ay;
  end if;
end $$;
revoke all on function public.koop_sut_devir_degistir(uuid, uuid, date, numeric) from public, anon;
grant execute on function public.koop_sut_devir_degistir(uuid, uuid, date, numeric) to authenticated;

-- ---------------- 4) Finans: devir sütü aylık toplama katılır ----------------
create or replace function public.koop_finans(p_koop uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_bas date;
begin
  perform public._koop_yonetici_sart(p_koop);
  v_bas := public._koop_cari_baslangic(p_koop);
  return jsonb_build_object(
    'baslangic', v_bas,
    'baslangic_ayarli', exists (select 1 from public.kooperatif_ayarlari a where a.kooperatif_id = p_koop and a.cari_baslangic is not null),
    'cari', coalesce((select jsonb_agg(jsonb_build_object('uye_id', c.uye_id, 'tur', c.tur, 'toplam', c.toplam, 'adet', c.adet, 'son', c.son))
                      from (select uye_id, tur, sum(tutar) as toplam, count(*) as adet, max(tarih) as son from public.kooperatif_cari
                            where kooperatif_id = p_koop and not iptal group by uye_id, tur) c), '[]'::jsonb),
    'sut', coalesce((select jsonb_agg(jsonb_build_object('uye_id', s.uye_id, 'ay', s.ay, 'kg', s.kg))
                     from (select uye_id, ay, round(sum(kg), 1) as kg from (
                             select uye_id, to_char(tarih, 'YYYY-MM') as ay, kg from public.kooperatif_sut
                             where kooperatif_id = p_koop and tarih >= v_bas
                             union all
                             select uye_id, to_char(ay, 'YYYY-MM'), kg from public.kooperatif_sut_devir
                             where kooperatif_id = p_koop and ay >= date_trunc('month', v_bas)::date) t
                           group by uye_id, ay) s), '[]'::jsonb));
end $$;
revoke all on function public.koop_finans(uuid) from public, anon;
grant execute on function public.koop_finans(uuid) to authenticated;

-- ---------------- 5) Canlı ekran ----------------
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then return; end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'kooperatif_sut_devir') then
    alter publication supabase_realtime add table public.kooperatif_sut_devir;
  end if;
end $$;

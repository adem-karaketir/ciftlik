-- =====================================================================
-- Agrovia 37. veritabanı dosyası (Sürüm 3.91) – kooperatif çalışanları ve üye ataması
-- (Bölüm 43.5.10 roller, Bölüm 43.5.13 adım 5'in ilk kısmı)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 36. dosyadan SONRA çalıştırın
-- (36. dosyayı sonradan çalıştırırsanız bu dosyayı bir kez daha çalıştırın).
--
-- 1) Kooperatif yöneticisi çalışan hesabı açar: KULLANICI ADI + geçici şifre (çiftlik personeli gibi, e-posta gerekmez).
--    Çalışan ilk girişte şifresini değiştirir. Rol: yönetici (her şey) veya süt toplayıcı ('personel').
-- 2) Süt toplayıcı yalnız KENDİSİNE ATANAN üyeleri görür ve yalnız onların sütünü girer (bugün ve önceki iki gün).
--    Kaydedilmiş miktarı değiştiremez, silemez (yanlışsa yönetici düzeltir); süt fiyatını ve tutarları göremez,
--    itiraza "Kayıt doğru" diyemez, üye ekleyemez/düzenleyemez, yem fiyatını değiştiremez.
-- 3) Yönetici üyeleri toplayıcılara atar (bir üyenin en çok bir toplayıcısı olur; yöneticiler her üyeyi görür).
-- 4) Platform yöneticisinin tanımladığı ANA yönetici silinemez, pasifleştirilemez, rolü değiştirilemez. Kooperatif
--    Yönetim'de yeniden kaydedilince yalnız ana yöneticinin e-postası değişir; diğer çalışanlar korunur.
-- 5) Pasifleştirilen çalışan hiçbir kooperatif kaydını göremez; kullanıcı adıyla açılmış hesabı giriş yapamaz.
-- 6) Yem fiyatını kimin değiştirdiği e-posta yerine çalışanın adıyla tutulur (çiftçi kooperatif çalışanının
--    e-postasını görmez – Sürüm 3.79 kuralı).
-- Çiftçinin hiçbir kaydına erişim vermez. Uygulama bu dosya çalıştırılmadan da eskisi gibi çalışır
-- (Çalışanlar bölümü "SQL eki gerekli" yazar).
-- =====================================================================

-- ---------------- 1) Çalışan bilgileri ----------------
alter table public.kooperatif_yetkilileri add column if not exists id uuid not null default gen_random_uuid();
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'kooperatif_yetkilileri_id_tek') then
    alter table public.kooperatif_yetkilileri add constraint kooperatif_yetkilileri_id_tek unique (id);
  end if;
end $$;
-- Birincil anahtar id olur; (kooperatif_id, eposta) benzersiz kalır. Neden: tablo canlı ekran yayınına eklenince
-- silinen satırın yalnız birincil anahtarı abonelere gider; e-posta (kişisel bilgi) değil, anlamsız id gitsin.
do $$ declare v_pk text; begin
  select conname into v_pk from pg_constraint where conrelid = 'public.kooperatif_yetkilileri'::regclass and contype = 'p';
  if v_pk is distinct from 'kooperatif_yetkilileri_pk_id' then
    if not exists (select 1 from pg_constraint where conname = 'kooperatif_yetkilileri_eposta_tek') then
      alter table public.kooperatif_yetkilileri add constraint kooperatif_yetkilileri_eposta_tek unique (kooperatif_id, eposta);
    end if;
    if v_pk is not null then execute format('alter table public.kooperatif_yetkilileri drop constraint %I', v_pk); end if;
    alter table public.kooperatif_yetkilileri add constraint kooperatif_yetkilileri_pk_id primary key (id);
  end if;
end $$;
alter table public.kooperatif_yetkilileri add column if not exists ad text check (ad is null or length(ad) between 2 and 120);
alter table public.kooperatif_yetkilileri add column if not exists telefon text check (telefon is null or length(telefon) <= 20);
alter table public.kooperatif_yetkilileri add column if not exists aktif boolean not null default true;
alter table public.kooperatif_yetkilileri add column if not exists ana boolean not null default false;
-- Atama değişince çalışanın ekranı kendiliğinden yenilensin diye (canlı ekran) güncellenir
alter table public.kooperatif_yetkilileri add column if not exists atama timestamptz;

-- Mevcut kooperatiflerde platformun tanımladığı (en eski) yönetici ana yönetici olur
update public.kooperatif_yetkilileri y set ana = true
where y.rol = 'yonetici'
  and not exists (select 1 from public.kooperatif_yetkilileri z where z.kooperatif_id = y.kooperatif_id and z.ana)
  and y.eposta = (select z.eposta from public.kooperatif_yetkilileri z where z.kooperatif_id = y.kooperatif_id and z.rol = 'yonetici'
                  order by z.olusturma, z.eposta limit 1);
create unique index if not exists kooperatif_yetkilileri_ana_tek on public.kooperatif_yetkilileri (kooperatif_id) where ana;
create index if not exists kooperatif_yetkilileri_kullanici on public.kooperatif_yetkilileri (user_id) where user_id is not null;

-- ---------------- 2) Üyenin toplayıcısı ----------------
alter table public.kooperatif_uyeleri add column if not exists toplayici_id uuid references public.kooperatif_yetkilileri(id) on delete set null;
create index if not exists kooperatif_uyeleri_toplayici on public.kooperatif_uyeleri (toplayici_id) where toplayici_id is not null;

-- Toplayıcı aynı kooperatifin aktif çalışanı olmalı; atama değişince ilgili çalışanların "atama" zamanı güncellenir
create or replace function public._koop_uye_toplayici() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.toplayici_id is not distinct from old.toplayici_id then return new; end if;
  if new.toplayici_id is not null and not exists (
       select 1 from public.kooperatif_yetkilileri y where y.id = new.toplayici_id and y.kooperatif_id = new.kooperatif_id and y.aktif) then
    raise exception 'Seçilen çalışan bu kooperatifin aktif çalışanı değil.' using errcode = '23503';
  end if;
  if coalesce(current_setting('agrovia.toplu_atama', true), '') <> '1' then
    update public.kooperatif_yetkilileri set atama = now()
    where id in (new.toplayici_id, case when tg_op = 'UPDATE' then old.toplayici_id end);
  end if;
  return new;
end $$;
revoke all on function public._koop_uye_toplayici() from public, anon, authenticated;
drop trigger if exists kooperatif_uyeleri_toplayici on public.kooperatif_uyeleri;
create trigger kooperatif_uyeleri_toplayici before insert or update of toplayici_id on public.kooperatif_uyeleri
  for each row execute function public._koop_uye_toplayici();

-- ---------------- 3) Yetki fonksiyonları ----------------
-- Kooperatifin AKTİF çalışanı mı (yönetici veya toplayıcı)
create or replace function public.kooperatif_yetkili_mi(p_koop uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
                 where y.kooperatif_id = p_koop and k.aktif and y.aktif and y.eposta = public._onayli_eposta())
$$;
revoke all on function public.kooperatif_yetkili_mi(uuid) from public, anon;
grant execute on function public.kooperatif_yetkili_mi(uuid) to authenticated;

-- Kooperatifin aktif YÖNETİCİSİ mi
create or replace function public.kooperatif_yonetici_mi(p_koop uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
                 where y.kooperatif_id = p_koop and k.aktif and y.aktif and y.rol = 'yonetici' and y.eposta = public._onayli_eposta())
$$;
revoke all on function public.kooperatif_yonetici_mi(uuid) from public, anon;
grant execute on function public.kooperatif_yonetici_mi(uuid) to authenticated;

-- Oturumdaki kişinin bu kooperatifteki aktif çalışan kaydı (yoksa boş)
create or replace function public._koop_calisan_id(p_koop uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select y.id from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
  where y.kooperatif_id = p_koop and k.aktif and y.aktif and y.eposta = public._onayli_eposta() limit 1
$$;
revoke all on function public._koop_calisan_id(uuid) from public, anon;
grant execute on function public._koop_calisan_id(uuid) to authenticated;

-- Bu üyenin kayıtlarına erişebilir mi: yönetici her üyeye, toplayıcı yalnız kendisine atanan üyeye
create or replace function public.koop_uye_erisim_mi(p_koop uuid, p_uye uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.kooperatif_yonetici_mi(p_koop)
      or exists (select 1 from public.kooperatif_uyeleri u
                 where u.id = p_uye and u.kooperatif_id = p_koop and u.toplayici_id is not null
                   and u.toplayici_id = public._koop_calisan_id(p_koop))
$$;
revoke all on function public.koop_uye_erisim_mi(uuid, uuid) from public, anon;
grant execute on function public.koop_uye_erisim_mi(uuid, uuid) to authenticated;

-- ---------------- 4) Satır güvenliği (rol bazlı) ----------------
-- Çalışan listesi: yönetici hepsini, çalışan yalnız kendi kaydını görür. Pasifleştirilen çalışan da kendi kaydını
-- görür; böylece pasifleştirme anında ekranına (canlı) ulaşır ve "Hesabınız kapatıldı" çıkar. Başka hiçbir kaydı görmez.
drop policy if exists koop_yetkili_oku on public.kooperatif_yetkilileri;
create policy koop_yetkili_oku on public.kooperatif_yetkilileri for select to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id) or (user_id is not null and user_id = auth.uid()));

-- Üyeler: yönetici hepsini görür ve yönetir; toplayıcı yalnız kendisine atananları görür
drop policy if exists koop_uye_hepsi on public.kooperatif_uyeleri;
drop policy if exists koop_uye_oku on public.kooperatif_uyeleri;
drop policy if exists koop_uye_ekle on public.kooperatif_uyeleri;
drop policy if exists koop_uye_guncelle on public.kooperatif_uyeleri;
drop policy if exists koop_uye_sil on public.kooperatif_uyeleri;
create policy koop_uye_oku on public.kooperatif_uyeleri for select to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id) or (toplayici_id is not null and toplayici_id = public._koop_calisan_id(kooperatif_id)));
create policy koop_uye_ekle on public.kooperatif_uyeleri for insert to authenticated with check (public.kooperatif_yonetici_mi(kooperatif_id));
create policy koop_uye_guncelle on public.kooperatif_uyeleri for update to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id)) with check (public.kooperatif_yonetici_mi(kooperatif_id));
create policy koop_uye_sil on public.kooperatif_uyeleri for delete to authenticated using (public.kooperatif_yonetici_mi(kooperatif_id));

-- Süt alımı: toplayıcı atanan üyelerinin kaydını görür ve yeni kayıt girer; düzeltme ve silme yalnız yöneticide
drop policy if exists koop_sut_hepsi on public.kooperatif_sut;
drop policy if exists koop_sut_oku on public.kooperatif_sut;
drop policy if exists koop_sut_ekle on public.kooperatif_sut;
drop policy if exists koop_sut_guncelle on public.kooperatif_sut;
drop policy if exists koop_sut_sil on public.kooperatif_sut;
create policy koop_sut_oku on public.kooperatif_sut for select to authenticated using (public.koop_uye_erisim_mi(kooperatif_id, uye_id));
create policy koop_sut_ekle on public.kooperatif_sut for insert to authenticated with check (public.koop_uye_erisim_mi(kooperatif_id, uye_id));
create policy koop_sut_guncelle on public.kooperatif_sut for update to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id)) with check (public.kooperatif_yonetici_mi(kooperatif_id));
create policy koop_sut_sil on public.kooperatif_sut for delete to authenticated using (public.kooperatif_yonetici_mi(kooperatif_id));

-- Geçmiş, itiraz ve ayrı süt uyarısı: üyeye erişebilen görür
drop policy if exists koop_sut_gecmis_oku on public.kooperatif_sut_gecmis;
create policy koop_sut_gecmis_oku on public.kooperatif_sut_gecmis for select to authenticated using (public.koop_uye_erisim_mi(kooperatif_id, uye_id));
drop policy if exists koop_itiraz_oku on public.kooperatif_itirazlar;
create policy koop_itiraz_oku on public.kooperatif_itirazlar for select to authenticated using (public.koop_uye_erisim_mi(kooperatif_id, uye_id));
drop policy if exists koop_ayri_sut_oku on public.kooperatif_ayri_sut;
create policy koop_ayri_sut_oku on public.kooperatif_ayri_sut for select to authenticated using (public.koop_uye_erisim_mi(kooperatif_id, uye_id));

-- Süt fiyatı (dolayısıyla tutarlar) yalnız yöneticide
drop policy if exists koop_fiyat_hepsi on public.kooperatif_fiyatlari;
create policy koop_fiyat_hepsi on public.kooperatif_fiyatlari for all to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id)) with check (public.kooperatif_yonetici_mi(kooperatif_id));

-- Yem fiyatını yalnız yönetici değiştirir (okuma: çalışanlar ve bağlı çiftçiler – 36. dosyadaki gibi)
do $$ begin
  if to_regclass('public.kooperatif_yem_fiyatlari') is null then return; end if;
  execute 'drop policy if exists koop_yem_yaz on public.kooperatif_yem_fiyatlari';
  execute 'create policy koop_yem_yaz on public.kooperatif_yem_fiyatlari for insert to authenticated with check (public.kooperatif_yonetici_mi(kooperatif_id))';
  execute 'drop policy if exists koop_yem_guncelle on public.kooperatif_yem_fiyatlari';
  execute 'create policy koop_yem_guncelle on public.kooperatif_yem_fiyatlari for update to authenticated using (public.kooperatif_yonetici_mi(kooperatif_id)) with check (public.kooperatif_yonetici_mi(kooperatif_id))';
  execute 'drop policy if exists koop_yem_sil on public.kooperatif_yem_fiyatlari';
  execute 'create policy koop_yem_sil on public.kooperatif_yem_fiyatlari for delete to authenticated using (public.kooperatif_yonetici_mi(kooperatif_id))';
end $$;

-- ---------------- 5) Süt kaydı ve itiraz cevabı ----------------
-- Bir günün süt alımını yazar (Sürüm 3.79'daki işlevin yerine). Toplayıcı yalnız kendisine atanan üyelere,
-- bugün ve önceki iki gün için YENİ kayıt girebilir; kayıtlı miktarı değiştirmek veya silmek yönetici işidir.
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
    if not v_yon then
      if not public.koop_uye_erisim_mi(p_koop, v_uye) then
        raise exception 'Bu üye size atanmamış. Atamayı kooperatif yöneticisi yapar.' using errcode = '42501';
      end if;
      select kg into v_eski from public.kooperatif_sut where uye_id = v_uye and tarih = p_tarih;
      if v_eski is not null and (v_kg is null or v_kg <= 0 or round(v_kg, 1) <> v_eski) then
        raise exception 'Kaydedilmiş süt miktarını yalnız kooperatif yöneticisi düzeltebilir. Yanlışsa yöneticinize haber verin.' using errcode = '42501';
      end if;
    end if;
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

-- "Kayıt doğru" cevabını yalnız yönetici verir (kaydı giren toplayıcı kendi kaydına hakem olmasın)
create or replace function public.koop_itiraz_cevapla(p_id uuid, p_cevap text) returns void
language plpgsql security definer set search_path = public as $$
declare v_koop uuid;
begin
  select kooperatif_id into v_koop from public.kooperatif_itirazlar where id = p_id and durum = 'acik';
  if v_koop is null then raise exception 'İtiraz bulunamadı veya zaten cevaplandı.' using errcode = '22023'; end if;
  if not public.kooperatif_yonetici_mi(v_koop) then raise exception 'İtirazı kooperatif yöneticisi cevaplar.' using errcode = '42501'; end if;
  update public.kooperatif_itirazlar set durum = 'dogru', cevap = nullif(left(trim(coalesce(p_cevap, '')), 300), ''), sonuc_zaman = now() where id = p_id;
end $$;
revoke all on function public.koop_itiraz_cevapla(uuid, text) from public, anon;
grant execute on function public.koop_itiraz_cevapla(uuid, text) to authenticated;

-- ---------------- 6) Girişte kooperatif bilgisi ----------------
-- Çalışan kaydı, rolü ve adı da döner. Pasif çalışan (çiftlik üyeliği de yoksa) {"kapali": true} alır.
create or replace function public.kooperatif_bilgisi() returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_e text := public._onayli_eposta(); y record;
begin
  if v_e is null then return null; end if;
  select yy.id, yy.kooperatif_id, yy.rol, yy.ad, yy.aktif, yy.ana, k.ad as koop_ad, k.il, k.ilce into y
  from public.kooperatif_yetkilileri yy join public.kooperatifler k on k.id = yy.kooperatif_id
  where yy.eposta = v_e and k.aktif order by yy.aktif desc, (yy.rol = 'yonetici') desc, yy.olusturma limit 1;
  if y.id is null then return null; end if;
  update public.kooperatif_yetkilileri set user_id = auth.uid() where eposta = v_e and user_id is distinct from auth.uid();
  if not y.aktif then
    if exists (select 1 from public.farm_members m where m.user_id = auth.uid() and m.aktif) then return null; end if;
    return jsonb_build_object('kapali', true, 'ad', y.koop_ad);
  end if;
  return jsonb_build_object('id', y.kooperatif_id, 'ad', y.koop_ad, 'il', y.il, 'ilce', y.ilce, 'rol', y.rol,
                            'calisan_id', y.id, 'calisan_ad', y.ad, 'ana', y.ana);
end $$;
revoke all on function public.kooperatif_bilgisi() from public, anon;
grant execute on function public.kooperatif_bilgisi() to authenticated;

-- ---------------- 7) Çalışan yönetimi (yalnız yönetici) ----------------
create or replace function public._koop_yonetici_sart(p_koop uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.kooperatif_yonetici_mi(p_koop) then raise exception 'Bu işlemi yalnız kooperatif yöneticisi yapabilir.' using errcode = '42501'; end if;
end $$;
revoke all on function public._koop_yonetici_sart(uuid) from public, anon, authenticated;

create or replace function public.koop_calisanlar(p_koop uuid)
returns table (id uuid, ad text, telefon text, rol text, aktif boolean, ana boolean, kullanici_adi text, eposta text,
               son_giris timestamptz, uye_sayisi bigint, bugun_uye bigint, bugun_kg numeric, son_kayit timestamptz, ben boolean, olusturma timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare v_e text := public._onayli_eposta(); v_bugun date := public._tr_bugun();
begin
  perform public._koop_yonetici_sart(p_koop);
  return query
    select y.id, y.ad, y.telefon, y.rol, y.aktif, y.ana, p.kullanici_adi,
           case when y.eposta like '%@personel.agrovia.invalid' then null else y.eposta end,
           u.last_sign_in_at,
           (select count(*) from public.kooperatif_uyeleri ku where ku.toplayici_id = y.id and ku.aktif),
           (select count(*) from public.kooperatif_sut s where s.kooperatif_id = p_koop and s.tarih = v_bugun and y.user_id is not null and s.guncelleyen = y.user_id),
           (select coalesce(sum(s.kg), 0) from public.kooperatif_sut s where s.kooperatif_id = p_koop and s.tarih = v_bugun and y.user_id is not null and s.guncelleyen = y.user_id),
           (select max(g.zaman) from public.kooperatif_sut_gecmis g where g.kooperatif_id = p_koop and y.user_id is not null and g.yapan = y.user_id),
           y.eposta = v_e, y.olusturma
    from public.kooperatif_yetkilileri y
    left join auth.users u on u.id = y.user_id
    left join public.user_profiles p on p.user_id = y.user_id
    where y.kooperatif_id = p_koop
    order by y.ana desc, y.aktif desc, (y.rol = 'yonetici') desc, coalesce(y.ad, p.kullanici_adi, y.eposta);
end $$;
revoke all on function public.koop_calisanlar(uuid) from public, anon;
grant execute on function public.koop_calisanlar(uuid) to authenticated;

-- Yeni çalışan hesabı: kullanıcı adı + geçici şifre (ilk girişte değiştirilir). Dönüş: çalışan kaydının id'si
create or replace function public.koop_calisan_ac(p_koop uuid, p_kullanici text, p_ad text, p_telefon text, p_rol text, p_sifre text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_uid uuid := gen_random_uuid(); v_id uuid;
  v_kadi text := lower(trim(coalesce(p_kullanici, '')));
  v_ad text := nullif(left(regexp_replace(trim(coalesce(p_ad, '')), '\s+', ' ', 'g'), 120), '');
  v_tel text := nullif(left(trim(coalesce(p_telefon, '')), 20), '');
  v_eposta text;
begin
  perform public._koop_yonetici_sart(p_koop);
  if p_rol is null or p_rol not in ('yonetici', 'personel') then raise exception 'Rol yönetici veya süt toplayıcı olmalı.' using errcode = 'P0001'; end if;
  if v_ad is null or length(v_ad) < 2 then raise exception 'Çalışanın adını soyadını yazın.' using errcode = 'P0001'; end if;
  if v_kadi !~ '^[a-z0-9][a-z0-9._]{2,29}$' then
    raise exception 'Kullanıcı adı 3–30 karakter olmalı; küçük harf, rakam, nokta ve alt çizgi kullanılabilir.' using errcode = 'P0001';
  end if;
  if not public._sifre_uygun(p_sifre) then raise exception 'Şifre en az 8 karakter olmalı ve harf ile rakam içermeli.' using errcode = 'P0001'; end if;
  if (select count(*) from public.kooperatif_yetkilileri where kooperatif_id = p_koop) >= 200 then
    raise exception 'Bir kooperatifte en çok 200 çalışan hesabı açılabilir.' using errcode = '54000';
  end if;
  perform pg_advisory_xact_lock(hashtext('kullanici_adi:' || v_kadi));
  v_eposta := public._personel_eposta(v_kadi);
  if exists (select 1 from public.user_profiles where kullanici_adi = v_kadi) or exists (select 1 from auth.users where email = v_eposta) then
    raise exception 'Bu kullanıcı adı alınmış. Başka bir ad deneyin.' using errcode = 'P0001';
  end if;

  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, reauthentication_token, phone_change, phone_change_token)
  values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', v_eposta, crypt(p_sifre, gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', jsonb_build_object('ad_soyad', v_ad, 'sifre_degistir', true, 'personel', true, 'kooperatif', true), now(), now(),
    '', '', '', '', '', '', '', '');
  insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_uid::text, v_uid, jsonb_build_object('sub', v_uid::text, 'email', v_eposta, 'email_verified', true), 'email', now(), now(), now());
  insert into public.user_profiles (user_id, kullanici_adi) values (v_uid, v_kadi);
  insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol, user_id, ad, telefon, aktif, ana)
  values (p_koop, v_eposta, p_rol, v_uid, v_ad, v_tel, true, false) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.koop_calisan_ac(uuid, text, text, text, text, text) from public, anon;
grant execute on function public.koop_calisan_ac(uuid, text, text, text, text, text) to authenticated;

-- Ad, telefon, rol ve durum. Ana yöneticinin ve kişinin kendisinin rolü/durumu değiştirilemez.
create or replace function public.koop_calisan_guncelle(p_koop uuid, p_id uuid, p_ad text, p_telefon text, p_rol text, p_aktif boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  y record;
  v_ad text := nullif(left(regexp_replace(trim(coalesce(p_ad, '')), '\s+', ' ', 'g'), 120), '');
  v_tel text := nullif(left(trim(coalesce(p_telefon, '')), 20), '');
  v_rol text; v_aktif boolean;
begin
  perform public._koop_yonetici_sart(p_koop);
  select * into y from public.kooperatif_yetkilileri where id = p_id and kooperatif_id = p_koop for update;
  if not found then raise exception 'Çalışan bulunamadı.' using errcode = 'P0002'; end if;
  v_rol := coalesce(p_rol, y.rol); v_aktif := coalesce(p_aktif, y.aktif);
  if v_rol not in ('yonetici', 'personel') then raise exception 'Rol yönetici veya süt toplayıcı olmalı.' using errcode = 'P0001'; end if;
  if v_ad is not null and length(v_ad) < 2 then raise exception 'Adı en az 2 harf olmalı.' using errcode = 'P0001'; end if;
  if (v_rol <> y.rol or v_aktif <> y.aktif) then
    if y.ana then raise exception 'Ana yöneticinin rolü ve durumu değiştirilemez (platform yönetimi değiştirir).' using errcode = 'P0001'; end if;
    if y.eposta = public._onayli_eposta() then raise exception 'Kendi rolünüzü veya durumunuzu değiştiremezsiniz.' using errcode = 'P0001'; end if;
  end if;
  update public.kooperatif_yetkilileri set ad = coalesce(v_ad, ad), telefon = v_tel, rol = v_rol, aktif = v_aktif where id = p_id;
  if y.user_id is not null and y.eposta like '%@personel.agrovia.invalid' and v_aktif <> y.aktif then
    update auth.users set banned_until = case when v_aktif then null else 'infinity'::timestamptz end, updated_at = now()
    where id = y.user_id and email = y.eposta;
  end if;
  if y.user_id is not null and not v_aktif and y.aktif then delete from auth.sessions where user_id = y.user_id; end if;
end $$;
revoke all on function public.koop_calisan_guncelle(uuid, uuid, text, text, text, boolean) from public, anon;
grant execute on function public.koop_calisan_guncelle(uuid, uuid, text, text, text, boolean) to authenticated;

-- Şifre sıfırlama (yalnız kullanıcı adıyla açılmış hesaplar; çalışan girişte yeniden değiştirir)
create or replace function public.koop_calisan_sifre(p_koop uuid, p_id uuid, p_sifre text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare y record;
begin
  perform public._koop_yonetici_sart(p_koop);
  select * into y from public.kooperatif_yetkilileri where id = p_id and kooperatif_id = p_koop;
  if not found then raise exception 'Çalışan bulunamadı.' using errcode = 'P0002'; end if;
  if y.eposta = public._onayli_eposta() then raise exception 'Kendi şifrenizi Ayarlar''dan değiştirin.' using errcode = 'P0001'; end if;
  if y.user_id is null or y.eposta not like '%@personel.agrovia.invalid' then
    raise exception 'Bu hesabın şifresini kişi kendisi "Şifremi unuttum" ile yeniler (e-postalı hesap).' using errcode = 'P0001';
  end if;
  if not public._sifre_uygun(p_sifre) then raise exception 'Şifre en az 8 karakter olmalı ve harf ile rakam içermeli.' using errcode = 'P0001'; end if;
  update auth.users set encrypted_password = crypt(p_sifre, gen_salt('bf')), updated_at = now(),
    raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"sifre_degistir": true}'::jsonb
  where id = y.user_id and email = y.eposta;
  delete from auth.sessions where user_id = y.user_id; -- açık oturumlar kapanır
end $$;
revoke all on function public.koop_calisan_sifre(uuid, uuid, text) from public, anon;
grant execute on function public.koop_calisan_sifre(uuid, uuid, text) to authenticated;

-- Çalışanı kaldırma: atandığı üyeler atamasız kalır; kullanıcı adıyla açılmış hesap başka yerde kullanılmıyorsa kapatılır
create or replace function public.koop_calisan_sil(p_koop uuid, p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare y record;
begin
  perform public._koop_yonetici_sart(p_koop);
  select * into y from public.kooperatif_yetkilileri where id = p_id and kooperatif_id = p_koop for update;
  if not found then raise exception 'Çalışan bulunamadı.' using errcode = 'P0002'; end if;
  if y.ana then raise exception 'Ana yönetici kaldırılamaz (platform yönetimi değiştirir).' using errcode = 'P0001'; end if;
  if y.eposta = public._onayli_eposta() then raise exception 'Kendinizi kaldıramazsınız.' using errcode = 'P0001'; end if;
  perform set_config('agrovia.toplu_atama', '1', true);
  update public.kooperatif_uyeleri set toplayici_id = null where toplayici_id = p_id;
  perform set_config('agrovia.toplu_atama', '', true);
  delete from public.kooperatif_yetkilileri where id = p_id;
  if y.user_id is not null then
    delete from auth.sessions where user_id = y.user_id;
    if y.eposta like '%@personel.agrovia.invalid'
       and not exists (select 1 from public.kooperatif_yetkilileri where user_id = y.user_id)
       and not exists (select 1 from public.farm_members where user_id = y.user_id and silindi is null) then
      update auth.users set banned_until = 'infinity'::timestamptz, email = y.user_id::text || '@silindi.agrovia.invalid', updated_at = now(),
        raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"silindi": true}'::jsonb
      where id = y.user_id;
      update auth.identities set identity_data = identity_data || jsonb_build_object('email', y.user_id::text || '@silindi.agrovia.invalid')
      where user_id = y.user_id and provider = 'email';
      delete from public.user_profiles where user_id = y.user_id;
    end if;
  end if;
end $$;
revoke all on function public.koop_calisan_sil(uuid, uuid) from public, anon;
grant execute on function public.koop_calisan_sil(uuid, uuid) to authenticated;

-- Toplayıcının üye listesini ayarlar: p_uyeler bu çalışana atanır (başkasındaysa ona geçer), listede olmayan
-- eski üyelerinin ataması kalkar. p_toplayici boşsa listedeki üyelerin ataması kaldırılır. Dönüş: değişen üye sayısı.
create or replace function public.koop_uye_ata(p_koop uuid, p_toplayici uuid, p_uyeler uuid[]) returns integer
language plpgsql security definer set search_path = public as $$
declare v_n integer := 0; v_k integer; v_eski uuid[];
begin
  perform public._koop_yonetici_sart(p_koop);
  if coalesce(array_length(p_uyeler, 1), 0) > 5000 then raise exception 'Geçersiz liste.' using errcode = '22023'; end if;
  if p_toplayici is not null and not exists (select 1 from public.kooperatif_yetkilileri where id = p_toplayici and kooperatif_id = p_koop and aktif) then
    raise exception 'Çalışan bulunamadı veya pasif.' using errcode = 'P0002';
  end if;
  select coalesce(array_agg(distinct toplayici_id), '{}') into v_eski from public.kooperatif_uyeleri
  where kooperatif_id = p_koop and toplayici_id is not null and (id = any(coalesce(p_uyeler, '{}')) or toplayici_id = p_toplayici);
  perform set_config('agrovia.toplu_atama', '1', true);
  if p_toplayici is null then
    update public.kooperatif_uyeleri set toplayici_id = null where kooperatif_id = p_koop and id = any(coalesce(p_uyeler, '{}')) and toplayici_id is not null;
    get diagnostics v_n = row_count;
  else
    update public.kooperatif_uyeleri set toplayici_id = null
    where kooperatif_id = p_koop and toplayici_id = p_toplayici and not (id = any(coalesce(p_uyeler, '{}')));
    get diagnostics v_n = row_count;
    update public.kooperatif_uyeleri set toplayici_id = p_toplayici
    where kooperatif_id = p_koop and id = any(coalesce(p_uyeler, '{}')) and toplayici_id is distinct from p_toplayici;
    get diagnostics v_k = row_count;
    v_n := v_n + v_k;
  end if;
  perform set_config('agrovia.toplu_atama', '', true);
  update public.kooperatif_yetkilileri set atama = now() where kooperatif_id = p_koop and (id = any(v_eski) or id = p_toplayici);
  return v_n;
end $$;
revoke all on function public.koop_uye_ata(uuid, uuid, uuid[]) from public, anon;
grant execute on function public.koop_uye_ata(uuid, uuid, uuid[]) to authenticated;

-- ---------------- 8) Yem fiyatını değiştirenin adı ----------------
-- Çalışanın görünen adı: adı, yoksa kullanıcı adı, yoksa "Kooperatif yöneticisi"
create or replace function public._koop_gorunen_ad(p_koop uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select coalesce(y.ad, p.kullanici_adi) from public.kooperatif_yetkilileri y
                   left join public.user_profiles p on p.user_id = y.user_id
                   where y.kooperatif_id = p_koop and y.eposta = public._onayli_eposta() limit 1), 'Kooperatif yöneticisi')
$$;
revoke all on function public._koop_gorunen_ad(uuid) from public, anon, authenticated;

create or replace function public._koop_yem_once() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.ad := trim(new.ad);
  if tg_op = 'INSERT' then
    new.onceki_fiyat := null; new.guncelleme := now();
    new.guncelleyen := case when auth.uid() is null then new.guncelleyen else public._koop_gorunen_ad(new.kooperatif_id) end;
  elsif new.fiyat is distinct from old.fiyat then
    new.onceki_fiyat := old.fiyat; new.guncelleme := now();
    new.guncelleyen := case when auth.uid() is null then new.guncelleyen else public._koop_gorunen_ad(old.kooperatif_id) end;
  else
    new.onceki_fiyat := old.onceki_fiyat; new.guncelleme := old.guncelleme; new.guncelleyen := old.guncelleyen;
  end if;
  new.kooperatif_id := coalesce(old.kooperatif_id, new.kooperatif_id);
  return new;
end $$;
revoke all on function public._koop_yem_once() from public, anon, authenticated;

-- Daha önce e-posta olarak yazılmış "güncelleyen" bilgisi ada çevrilir
do $$ begin
  if to_regclass('public.kooperatif_yem_fiyatlari') is null then return; end if;
  alter table public.kooperatif_yem_fiyatlari disable trigger user;
  update public.kooperatif_yem_fiyatlari f set guncelleyen = coalesce(
      (select coalesce(y.ad, p.kullanici_adi) from public.kooperatif_yetkilileri y left join public.user_profiles p on p.user_id = y.user_id
       where y.kooperatif_id = f.kooperatif_id and y.eposta = lower(f.guncelleyen) limit 1),
      case when f.guncelleyen like '%@personel.agrovia.invalid' then split_part(f.guncelleyen, '@', 1) end,
      'Kooperatif yöneticisi')
  where f.guncelleyen like '%@%';
  alter table public.kooperatif_yem_fiyatlari enable trigger user;
end $$;

-- ---------------- 9) Platform yöneticisi ----------------
-- Kooperatif aç / düzenle: yalnız ANA yöneticinin e-postası değişir, diğer çalışanlar korunur
create or replace function public.platform_kooperatif_kaydet(p_id uuid, p_ad text, p_il text, p_ilce text, p_eposta text, p_aktif boolean default true) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid := p_id; v_e text := lower(trim(coalesce(p_eposta, ''))); v_eski text;
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu işlem yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  if v_e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Geçerli bir e-posta adresi yazın.' using errcode = '22023'; end if;
  if v_e like '%.invalid' then raise exception 'Ana yönetici için gerçek bir e-posta adresi yazın.' using errcode = '22023'; end if;
  if v_id is null then
    insert into public.kooperatifler (ad, il, ilce, aktif) values (trim(p_ad), trim(coalesce(p_il, '')), trim(coalesce(p_ilce, '')), coalesce(p_aktif, true)) returning id into v_id;
  else
    update public.kooperatifler set ad = trim(p_ad), il = trim(coalesce(p_il, '')), ilce = trim(coalesce(p_ilce, '')), aktif = coalesce(p_aktif, true) where id = v_id;
    if not found then raise exception 'Kooperatif bulunamadı.' using errcode = 'P0002'; end if;
  end if;
  select eposta into v_eski from public.kooperatif_yetkilileri where kooperatif_id = v_id and ana;
  if v_eski is distinct from v_e then
    update public.kooperatif_yetkilileri set ana = false where kooperatif_id = v_id and ana;
    if v_eski is not null then delete from public.kooperatif_yetkilileri where kooperatif_id = v_id and eposta = v_eski; end if;
  end if;
  insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol, ana, aktif) values (v_id, v_e, 'yonetici', true, true)
    on conflict (kooperatif_id, eposta) do update set rol = 'yonetici', ana = true, aktif = true;
  return v_id;
end $$;
revoke all on function public.platform_kooperatif_kaydet(uuid, text, text, text, text, boolean) from public, anon;
grant execute on function public.platform_kooperatif_kaydet(uuid, text, text, text, text, boolean) to authenticated;

-- Kooperatif listesinde ana yöneticinin e-postası gösterilir
create or replace function public.platform_kooperatifler() returns table (
  id uuid, ad text, il text, ilce text, aktif boolean, olusturma timestamptz, yonetici_eposta text, giris_yapti boolean, uye bigint, bagli bigint, son_alim date)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ekran yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  return query
  select k.id, k.ad, k.il, k.ilce, k.aktif, k.olusturma,
    (select y.eposta from public.kooperatif_yetkilileri y where y.kooperatif_id = k.id and y.rol = 'yonetici' order by y.ana desc, y.olusturma limit 1),
    exists (select 1 from public.kooperatif_yetkilileri y where y.kooperatif_id = k.id and y.user_id is not null),
    (select count(*) from public.kooperatif_uyeleri u where u.kooperatif_id = k.id and u.aktif),
    (select count(*) from public.kooperatif_uyeleri u where u.kooperatif_id = k.id and u.aktif and u.farm_id is not null),
    (select max(s.tarih) from public.kooperatif_sut s where s.kooperatif_id = k.id)
  from public.kooperatifler k order by k.olusturma desc;
end $$;
revoke all on function public.platform_kooperatifler() from public, anon;
grant execute on function public.platform_kooperatifler() to authenticated;

-- ---------------- 10) Canlı ekran ----------------
do $$ begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then return; end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'kooperatif_yetkilileri') then
    alter publication supabase_realtime add table public.kooperatif_yetkilileri;
  end if;
end $$;

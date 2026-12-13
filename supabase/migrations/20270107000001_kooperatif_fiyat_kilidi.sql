-- =====================================================================
-- Agrovia 39. veritabanı dosyası (Sürüm 3.95) – kooperatife bağlı çiftlikte süt ve yem fiyatını kooperatif belirler
-- (Bölüm 43.5.13 adım 3)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 37. dosyadan SONRA çalıştırın (38. dosyadan bağımsızdır).
--
-- 1) Süt fiyatı: kooperatifin Aylık hesap'ta girdiği ayın süt fiyatı, bağlı çiftliğin fiyat listesine o ayın 1'inden
--    geçerli olarak yazılır (kaynak: kooperatif duyurusu). Fiyat değişince düzelir, silinince çiftlikten de kalkar.
--    Üyenin kooperatifteki başlangıcından (üye kaydı veya ilk süt kaydı, hangisi önceyse) önceki aylar yazılmaz.
-- 2) Yem fiyatı: kooperatifin "süt / besi / buzağı yemi" olarak işaretlediği torba fiyatı (36. dosyadaki gibi) yazılır;
--    çiftçinin aynı gün girdiği fiyat artık kooperatifin yazmasını engellemez, kooperatif fiyatı geçerli olur.
-- 3) Kooperatifin fiyatı geçerli olduğu tarihten sonraya çiftçinin önceden girdiği fiyatlar kaldırılır (o kalemde
--    fiyat listesinin son değeri hep kooperatifinki olur). Çiftçinin bağlanmadan önceki fiyat geçmişine dokunulmaz.
-- 4) Kilit: çiftlik kooperatife bağlı ve aktif üyeyken, kooperatifin fiyatını verdiği kalemi (süt ve/veya ilgili yem)
--    çiftlik kendisi giremez ya da değiştiremez; uygulama bu kalemleri "borsa" gibi yalnız gösterir. Yem alımındaki
--    "fiyat listesine de yaz" kutusu bu kalemlerde sessizce atlanır (alım yine kaydedilir). Bağlantı kalkınca,
--    üye pasife alınınca veya kooperatif o yemi satmayı bırakınca çiftçi yine kendisi girer.
-- 5) Çiftlik kooperatife bağlandığında kooperatifin güncel fiyatları hemen fiyat listesine yazılır; bu dosya
--    çalıştırılınca şu an bağlı çiftlikler için de bir kez eşitlenir.
-- Kooperatif çiftçinin hiçbir kaydını GÖRMEZ; bu dosya yalnız kooperatifin fiyatını çiftliğe yazar.
-- Uygulama bu dosya çalıştırılmadan da çalışır (yem fiyatı kilidi yalnız ekranda olur, süt fiyatı kilitlenmez).
-- =====================================================================

do $$ begin
  if to_regprocedure('public.kooperatif_yonetici_mi(uuid)') is null then
    raise exception 'Önce 37. dosyayı (20270105000001_kooperatif_calisan.sql) çalıştırın, sonra bu dosyayı.';
  end if;
  if to_regclass('public.kooperatif_yem_fiyatlari') is null or to_regprocedure('public._tr_bugun()') is null then
    raise exception 'Önce 35. ve 36. dosyaları çalıştırın.';
  end if;
end $$;

-- ---------------- Yardımcılar ----------------
-- Üyenin kooperatifteki başlangıç ayı: üye kaydı ile ilk süt kaydından önce olanın ayı
create or replace function public._koop_uye_bas(p_uye uuid) returns date
language sql stable security definer set search_path = public as $$
  select date_trunc('month', least(u.olusturma::date, coalesce((select min(s.tarih) from public.kooperatif_sut s where s.uye_id = u.id), u.olusturma::date)))::date
  from public.kooperatif_uyeleri u where u.id = p_uye
$$;
revoke all on function public._koop_uye_bas(uuid) from public, anon, authenticated;

-- Bu kalemin fiyatını çiftliğin bağlı olduğu kooperatif mi belirliyor?
create or replace function public._koop_fiyat_kilitli(p_farm uuid, p_urun public.fiyat_urunu) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.kooperatif_uyeleri u join public.kooperatifler k on k.id = u.kooperatif_id
    where u.farm_id = p_farm and u.aktif and k.aktif and (
      (p_urun = 'sut' and exists (select 1 from public.kooperatif_fiyatlari f where f.kooperatif_id = u.kooperatif_id and f.ay >= public._koop_uye_bas(u.id)))
      or (p_urun in ('sut_yemi', 'besi_yemi', 'buzagi_yemi') and exists (select 1 from public.kooperatif_yem_fiyatlari y
            where y.kooperatif_id = u.kooperatif_id and y.urun = p_urun and y.aktif and y.birim = 'torba'))))
$$;
revoke all on function public._koop_fiyat_kilitli(uuid, public.fiyat_urunu) from public, anon, authenticated;

-- Oturumdaki kullanıcı için (yalnız üyesi olduğu çiftlik): kilit tetikleyicisi bunu kullanır
create or replace function public._koop_fiyat_kilitli_ben(p_farm uuid, p_urun public.fiyat_urunu) returns boolean
language sql stable security definer set search_path = public as $$
  select public.uye_mi(p_farm) and public._koop_fiyat_kilitli(p_farm, p_urun)
$$;
revoke all on function public._koop_fiyat_kilitli_ben(uuid, public.fiyat_urunu) from public, anon;
grant execute on function public._koop_fiyat_kilitli_ben(uuid, public.fiyat_urunu) to authenticated;

-- Çiftliğin fiyat listesinde kooperatifin belirlediği kalemler (uygulama bu kalemleri kilitli gösterir)
create or replace function public.ciftci_fiyat_kilitleri(p_farm uuid) returns text[]
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.uye_mi(p_farm) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  return coalesce((select array_agg(x::text order by x) from unnest(array['sut', 'sut_yemi', 'besi_yemi', 'buzagi_yemi']::public.fiyat_urunu[]) x
                   where public._koop_fiyat_kilitli(p_farm, x)), '{}');
end $$;
revoke all on function public.ciftci_fiyat_kilitleri(uuid) from public, anon;
grant execute on function public.ciftci_fiyat_kilitleri(uuid) to authenticated;

-- Kooperatif fiyatını çiftliğin listesine yazar: aynı gündeki kaydın yerine geçer; bu tarihten kooperatifin bir sonraki
-- kaydına kadar çiftçinin girdiği fiyatlar kaldırılır (kooperatif fiyatı geçerli olsun). Sunucu işlevi olarak çalışır.
create or replace function public._koop_fiyat_yaz(p_farm uuid, p_urun public.fiyat_urunu, p_tarih date, p_fiyat numeric, p_torba_kg numeric, p_aciklama text)
returns void language plpgsql security definer set search_path = public as $$
declare v_sonraki date;
begin
  select min(gecerlilik) into v_sonraki from public.price_entries
  where farm_id = p_farm and urun = p_urun and kaynak = 'kooperatif_duyurusu' and gecerlilik > p_tarih;
  delete from public.price_entries where farm_id = p_farm and urun = p_urun and kaynak <> 'kooperatif_duyurusu'
    and gecerlilik > p_tarih and (v_sonraki is null or gecerlilik < v_sonraki);
  insert into public.price_entries as p (farm_id, urun, torba_kg, fiyat, gecerlilik, kaynak, aciklama, created_by)
  values (p_farm, p_urun, p_torba_kg, round(p_fiyat, 2), p_tarih, 'kooperatif_duyurusu', left(p_aciklama, 200), null)
  on conflict (farm_id, urun, gecerlilik) do update set fiyat = excluded.fiyat, torba_kg = excluded.torba_kg, kaynak = excluded.kaynak,
    aciklama = excluded.aciklama, is_demo = false
  where p.fiyat is distinct from excluded.fiyat or p.kaynak is distinct from excluded.kaynak or p.torba_kg is distinct from excluded.torba_kg
     or p.aciklama is distinct from excluded.aciklama or p.is_demo;
end $$;
revoke all on function public._koop_fiyat_yaz(uuid, public.fiyat_urunu, date, numeric, numeric, text) from public, anon, authenticated;

create or replace function public._koop_ay_adi(p_ay date) returns text language sql immutable as $$
  select (array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'])[extract(month from p_ay)::int]
         || ' ' || extract(year from p_ay)::int
$$;

-- Bir üyenin (bağlı çiftliğin) fiyatlarını kooperatifinkiyle eşitler: güncel yem fiyatları ve başlangıcından beri süt ay fiyatları.
-- Yem: çiftliğin bugün geçerli fiyatı zaten kooperatifinki ise yeni kayıt açılmaz (geçmiş tekrarlanmasın).
create or replace function public._koop_uye_fiyat_esitle(p_uye uuid) returns void
language plpgsql security definer set search_path = public as $$
declare u record; y record; f record; v_bugun date := public._tr_bugun(); v_bas date; c record;
begin
  select ku.id, ku.farm_id, ku.kooperatif_id, ku.aktif, k.ad as koop_ad, k.aktif as koop_aktif into u
  from public.kooperatif_uyeleri ku join public.kooperatifler k on k.id = ku.kooperatif_id where ku.id = p_uye;
  if u.id is null or u.farm_id is null or not u.aktif or not u.koop_aktif then return; end if;
  for y in select * from public.kooperatif_yem_fiyatlari where kooperatif_id = u.kooperatif_id and urun is not null and aktif and birim = 'torba' loop
    select kaynak, fiyat into c from public.price_entries where farm_id = u.farm_id and urun = y.urun and gecerlilik <= v_bugun order by gecerlilik desc limit 1;
    if c.kaynak is distinct from 'kooperatif_duyurusu' or c.fiyat is distinct from round(y.fiyat, 2)
       or exists (select 1 from public.price_entries where farm_id = u.farm_id and urun = y.urun and gecerlilik > v_bugun and kaynak <> 'kooperatif_duyurusu') then
      perform public._koop_fiyat_yaz(u.farm_id, y.urun, v_bugun, y.fiyat, coalesce(y.torba_kg, 50), coalesce(u.koop_ad, 'Kooperatif') || ' – ' || y.ad);
    end if;
  end loop;
  v_bas := public._koop_uye_bas(u.id);
  for f in select ay, fiyat from public.kooperatif_fiyatlari where kooperatif_id = u.kooperatif_id and ay >= v_bas order by ay loop
    perform public._koop_fiyat_yaz(u.farm_id, 'sut', f.ay, f.fiyat, null, coalesce(u.koop_ad, 'Kooperatif') || ' – ' || public._koop_ay_adi(f.ay) || ' süt fiyatı');
  end loop;
end $$;
revoke all on function public._koop_uye_fiyat_esitle(uuid) from public, anon, authenticated;

-- ---------------- Tetikleyiciler ----------------
-- Yem fiyatı değişince bağlı (aktif) üyelerin çiftliğine yazılır; çiftlik salt okunursa o çiftlik atlanır
create or replace function public._koop_yem_ciftlige() returns trigger
language plpgsql security definer set search_path = public as $$
declare f record; v_bugun date := public._tr_bugun(); v_ad text;
begin
  if new.urun is null or not new.aktif or new.birim <> 'torba' then return null; end if;
  if tg_op = 'UPDATE' and new.fiyat = old.fiyat and new.urun is not distinct from old.urun and new.torba_kg is not distinct from old.torba_kg
     and new.aktif = old.aktif and new.birim = old.birim then return null; end if;
  select ad into v_ad from public.kooperatifler where id = new.kooperatif_id;
  for f in select distinct farm_id from public.kooperatif_uyeleri where kooperatif_id = new.kooperatif_id and farm_id is not null and aktif loop
    begin
      perform public._koop_fiyat_yaz(f.farm_id, new.urun, v_bugun, new.fiyat, coalesce(new.torba_kg, 50), coalesce(v_ad, 'Kooperatif') || ' – ' || new.ad);
    exception when others then null; -- çiftliğin aboneliği salt okunursa vb. o çiftlik atlanır; kooperatifin kaydı bozulmaz
    end;
  end loop;
  return null;
end $$;
revoke all on function public._koop_yem_ciftlige() from public, anon, authenticated;
drop trigger if exists kooperatif_yem_ciftlige on public.kooperatif_yem_fiyatlari;
create trigger kooperatif_yem_ciftlige after insert or update on public.kooperatif_yem_fiyatlari
  for each row execute function public._koop_yem_ciftlige();

-- Süt ay fiyatı girilince/değişince bağlı üyelerin çiftliğine yazılır; silinince (veya ayı değişince) eski ayınki kaldırılır
create or replace function public._koop_sut_fiyat_ciftlige() returns trigger
language plpgsql security definer set search_path = public as $$
declare f record; v_ad text;
begin
  if tg_op = 'UPDATE' and new.ay = old.ay and new.fiyat = old.fiyat then return null; end if;
  select ad into v_ad from public.kooperatifler where id = coalesce(new.kooperatif_id, old.kooperatif_id);
  for f in select id, farm_id from public.kooperatif_uyeleri where kooperatif_id = coalesce(new.kooperatif_id, old.kooperatif_id) and farm_id is not null and aktif loop
    begin
      if tg_op = 'DELETE' or (tg_op = 'UPDATE' and new.ay <> old.ay) then
        delete from public.price_entries where farm_id = f.farm_id and urun = 'sut' and gecerlilik = old.ay and kaynak = 'kooperatif_duyurusu';
      end if;
      if tg_op <> 'DELETE' and new.ay >= public._koop_uye_bas(f.id) then
        perform public._koop_fiyat_yaz(f.farm_id, 'sut', new.ay, new.fiyat, null, coalesce(v_ad, 'Kooperatif') || ' – ' || public._koop_ay_adi(new.ay) || ' süt fiyatı');
      end if;
    exception when others then null;
    end;
  end loop;
  return null;
end $$;
revoke all on function public._koop_sut_fiyat_ciftlige() from public, anon, authenticated;
drop trigger if exists kooperatif_fiyat_ciftlige on public.kooperatif_fiyatlari;
create trigger kooperatif_fiyat_ciftlige after insert or update or delete on public.kooperatif_fiyatlari
  for each row execute function public._koop_sut_fiyat_ciftlige();

-- Çiftlik bağlanınca (veya üye yeniden aktif olunca) kooperatifin fiyatları hemen yazılır; bağlantı hiçbir durumda bu yüzden bozulmaz
create or replace function public._koop_uye_fiyat_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.farm_id is null or not new.aktif then return null; end if;
  if tg_op = 'UPDATE' and new.farm_id is not distinct from old.farm_id and (old.aktif or not new.aktif) then return null; end if;
  begin
    perform public._koop_uye_fiyat_esitle(new.id);
  exception when others then null;
  end;
  return null;
end $$;
revoke all on function public._koop_uye_fiyat_trg() from public, anon, authenticated;
drop trigger if exists kooperatif_uye_fiyat on public.kooperatif_uyeleri;
create trigger kooperatif_uye_fiyat after insert or update of farm_id, aktif on public.kooperatif_uyeleri
  for each row execute function public._koop_uye_fiyat_trg();

-- Kilit: çiftlik kullanıcısı kooperatifin belirlediği kalemin fiyatını giremez/değiştiremez.
-- (Sunucu işlevleri – kooperatif yazması, temizlik – kullanıcı adına değil işlev sahibi olarak çalıştığı için etkilenmez.)
create or replace function public._fiyat_koop_kilit() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user <> 'authenticated' then return new; end if;
  if (tg_op = 'UPDATE' and public._koop_fiyat_kilitli_ben(old.farm_id, old.urun)) or public._koop_fiyat_kilitli_ben(new.farm_id, new.urun) then
    -- yem alımındaki "fiyat listesine de yaz" isteği sessizce atlanır; alımın kendisi kaydedilir
    if tg_op = 'INSERT' and new.kaynak = 'yem_alimi' then return null; end if;
    raise exception 'Bu fiyatı kooperatifiniz belirliyor; fiyat listenize kendiliğinden gelir ve değiştirilemez.';
  end if;
  return new;
end $$;
drop trigger if exists price_entries_koop_kilit on public.price_entries;
create trigger price_entries_koop_kilit before insert or update on public.price_entries
  for each row execute function public._fiyat_koop_kilit();

-- ---------------- Şu an bağlı çiftlikleri bir kez eşitle ----------------
do $$
declare r record;
begin
  for r in select id from public.kooperatif_uyeleri where farm_id is not null and aktif loop
    begin
      perform public._koop_uye_fiyat_esitle(r.id);
    exception when others then null;
    end;
  end loop;
end $$;

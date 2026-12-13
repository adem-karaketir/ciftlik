-- =====================================================================
-- Agrovia 43. veritabanı dosyası (Sürüm 4.00) – yem teslimi: götürülecek yem, işçiye atama, "Teslim ettim"
-- ve teslim edilen yemin çiftçinin uygulamasında görünmesi (Bölüm 43.5.9)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 38. dosyadan SONRA çalıştırın.
--
-- 1) Yönetici "Yem gönder" ile hangi üyeye hangi yemden kaç torba gideceğini yazar ve götürecek çalışanı seçer
--    (sonradan değiştirebilir). Kayıt "bekliyor" durumundadır: depodan düşmez, cariye yazılmaz.
-- 2) Götüren çalışan (veya yönetici) "Teslim ettim" deyince kayıt teslim olur: o gün depodan düşer, ödeme cariye ise
--    üyenin carisine borç yazılır (normal yem satışıyla aynı). Teslim eden ve saati kaydedilir.
-- 3) Çalışan yalnız kendisine atanan teslimleri görür: üye adı, köy, yem ve miktar. Fiyat ve tutar görünmez.
-- 4) Çiftçi, çiftliğine bağlı kooperatif üyeliklerinin yolda olan ve teslim edilen yemlerini görür (iptaller görünmez).
-- Bekleyen gönderi normal satış gibi gerekçeyle iptal edilir (koop_yem_satis_iptal).
-- Uygulama bu dosya çalıştırılmadan da eskisi gibi çalışır ("Götürülecek" bölümü "SQL eki gerekli" yazar).
-- =====================================================================

do $$ begin
  if to_regprocedure('public.koop_yem_sat(uuid,uuid,uuid,numeric,numeric,date,text,text,text)') is null then
    raise exception 'Önce 38. dosyayı (20270106000001_kooperatif_para.sql) çalıştırın, sonra bu dosyayı.';
  end if;
end $$;

-- ---------------- 1) Teslim alanları ----------------
alter table public.kooperatif_yem_satis add column if not exists teslim_calisan_id uuid references public.kooperatif_yetkilileri(id) on delete set null;
alter table public.kooperatif_yem_satis add column if not exists teslim_zaman timestamptz;
alter table public.kooperatif_yem_satis add column if not exists teslim_eden_ad text;
create index if not exists kooperatif_yem_satis_teslimci on public.kooperatif_yem_satis (teslim_calisan_id, durum) where teslim_calisan_id is not null;
create index if not exists kooperatif_yem_satis_bekleyen on public.kooperatif_yem_satis (kooperatif_id) where durum = 'bekliyor';

-- Çalışan bu kooperatifin aktif çalışanı mı (boşsa geçerli: henüz kimse atanmadı)
create or replace function public._koop_teslimci_sart(p_koop uuid, p_calisan uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if p_calisan is not null and not exists (select 1 from public.kooperatif_yetkilileri where id = p_calisan and kooperatif_id = p_koop and aktif) then
    raise exception 'Götürecek kişi bulunamadı veya pasif.' using errcode = 'P0002';
  end if;
end $$;
revoke all on function public._koop_teslimci_sart(uuid, uuid) from public, anon, authenticated;

-- ---------------- 2) Yönetici: götürülecek yem yazar ----------------
-- p_tarih: planlanan gün (bugün veya ileri bir gün; teslimde gerçek gün yazılır). Dönüş: kayıt id'si
create or replace function public.koop_yem_gonder(p_koop uuid, p_uye uuid, p_yem uuid, p_miktar numeric, p_birim_fiyat numeric,
  p_tarih date, p_odeme text, p_calisan uuid, p_aciklama text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare y record; v_id uuid; v_fiyat numeric; v_tarih date := coalesce(p_tarih, public._tr_bugun());
  v_acik text := nullif(left(trim(coalesce(p_aciklama, '')), 200), '');
begin
  perform public._koop_yonetici_sart(p_koop);
  if not exists (select 1 from public.kooperatif_uyeleri where id = p_uye and kooperatif_id = p_koop and aktif) then
    raise exception 'Üye bulunamadı veya pasif.' using errcode = 'P0002';
  end if;
  select * into y from public.kooperatif_yem_fiyatlari where id = p_yem and kooperatif_id = p_koop;
  if not found then raise exception 'Yem bulunamadı.' using errcode = 'P0002'; end if;
  if not y.aktif then raise exception 'Bu yem satışta değil. Önce yem listesinde "Satışta" anahtarını açın.' using errcode = '22023'; end if;
  if p_odeme is null or p_odeme not in ('cari', 'pesin') then raise exception 'Ödeme şekli cari veya peşin olmalı.' using errcode = '22023'; end if;
  if p_miktar is null or p_miktar <= 0 or p_miktar >= 1000000 then raise exception 'Miktarı yazın.' using errcode = '22023'; end if;
  v_fiyat := round(coalesce(p_birim_fiyat, y.fiyat), 2);
  if v_fiyat <= 0 or v_fiyat >= 1000000 then raise exception 'Birim fiyatı yazın.' using errcode = '22023'; end if;
  if v_tarih < public._tr_bugun() - 7 or v_tarih > public._tr_bugun() + 60 then
    raise exception 'Teslim gününü bugünden en fazla 60 gün sonrasına yazın.' using errcode = '22023';
  end if;
  perform public._koop_teslimci_sart(p_koop, p_calisan);
  insert into public.kooperatif_yem_satis (kooperatif_id, uye_id, yem_id, yem_ad, birim, torba_kg, tarih, miktar, birim_fiyat, odeme, teslim,
    aciklama, durum, olusturan_ad, teslim_calisan_id)
  values (p_koop, p_uye, p_yem, y.ad, y.birim, y.torba_kg, v_tarih, round(p_miktar, 2), v_fiyat, p_odeme, 'arac', v_acik, 'bekliyor',
    public._koop_gorunen_ad(p_koop), p_calisan)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.koop_yem_gonder(uuid, uuid, uuid, numeric, numeric, date, text, uuid, text) from public, anon;
grant execute on function public.koop_yem_gonder(uuid, uuid, uuid, numeric, numeric, date, text, uuid, text) to authenticated;

-- Yönetici: bekleyen gönderiyi götürecek kişiyi değiştirir (boş: kimse)
create or replace function public.koop_yem_gonderi_ata(p_id uuid, p_calisan uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s record;
begin
  select * into s from public.kooperatif_yem_satis where id = p_id for update;
  if not found then raise exception 'Kayıt bulunamadı.' using errcode = 'P0002'; end if;
  perform public._koop_yonetici_sart(s.kooperatif_id);
  if s.durum <> 'bekliyor' then raise exception 'Bu yem teslim edilmiş veya iptal edilmiş.' using errcode = '22023'; end if;
  perform public._koop_teslimci_sart(s.kooperatif_id, p_calisan);
  update public.kooperatif_yem_satis set teslim_calisan_id = p_calisan where id = p_id;
end $$;
revoke all on function public.koop_yem_gonderi_ata(uuid, uuid) from public, anon;
grant execute on function public.koop_yem_gonderi_ata(uuid, uuid) to authenticated;

-- ---------------- 3) Teslim ----------------
-- Götüren çalışan veya yönetici: "Teslim ettim". Bugünün tarihiyle depodan düşer; cariye ise üyenin carisine borç yazılır.
create or replace function public.koop_yem_teslim(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s record; v_ben uuid; v_ad text; v_tarih date := public._tr_bugun();
begin
  select * into s from public.kooperatif_yem_satis where id = p_id for update;
  if not found then raise exception 'Kayıt bulunamadı.' using errcode = 'P0002'; end if;
  v_ben := public._koop_calisan_id(s.kooperatif_id);
  if not public.kooperatif_yonetici_mi(s.kooperatif_id) and (v_ben is null or s.teslim_calisan_id is distinct from v_ben) then
    raise exception 'Bu teslim size atanmamış.' using errcode = '42501';
  end if;
  if s.durum = 'teslim' then raise exception 'Bu yem zaten teslim edilmiş.' using errcode = '22023'; end if;
  if s.durum <> 'bekliyor' then raise exception 'Bu gönderi iptal edilmiş.' using errcode = '22023'; end if;
  if s.odeme = 'cari' and v_tarih < public._koop_cari_sabitle(s.kooperatif_id) then
    raise exception 'Cari % tarihinde başlıyor.', to_char(public._koop_cari_baslangic(s.kooperatif_id), 'DD.MM.YYYY') using errcode = '22023';
  end if;
  v_ad := public._koop_gorunen_ad(s.kooperatif_id);
  update public.kooperatif_yem_satis set durum = 'teslim', tarih = v_tarih, teslim_zaman = now(), teslim_eden_ad = v_ad,
    teslim_calisan_id = coalesce(v_ben, teslim_calisan_id) where id = p_id;
  insert into public.kooperatif_depo_hareket (kooperatif_id, yem_id, tarih, tur, miktar, satis_id, olusturan_ad, zaman)
  values (s.kooperatif_id, s.yem_id, v_tarih, 'satis', -s.miktar, s.id, v_ad, clock_timestamp());
  if s.odeme = 'cari' then
    insert into public.kooperatif_cari (kooperatif_id, uye_id, tarih, tur, tutar, aciklama, satis_id, olusturan_ad)
    values (s.kooperatif_id, s.uye_id, v_tarih, 'yem', -s.tutar,
            left(s.yem_ad || ' – ' || public._tr_sayi(s.miktar) || ' ' || s.birim || ' × ₺' || public._tr_sayi(s.birim_fiyat, 2), 200),
            s.id, v_ad);
  end if;
end $$;
revoke all on function public.koop_yem_teslim(uuid) from public, anon;
grant execute on function public.koop_yem_teslim(uuid) to authenticated;

-- ---------------- 4) Çalışan: bana atanan teslimler (fiyatsız) ----------------
-- Bekleyenlerin hepsi ve p_bas tarihinden beri teslim ettiklerim
create or replace function public.koop_yem_gorevlerim(p_koop uuid, p_bas date)
returns table (id uuid, uye_id uuid, uye_ad text, uye_no text, koy text, yem_ad text, birim text, torba_kg numeric, miktar numeric,
  tarih date, durum text, teslim_zaman timestamptz, aciklama text)
language plpgsql stable security definer set search_path = public as $$
declare v_ben uuid := public._koop_calisan_id(p_koop);
begin
  if v_ben is null then raise exception 'Bu kooperatifte çalışan kaydınız yok.' using errcode = '42501'; end if;
  return query select s.id, s.uye_id, u.ad, u.uye_no, u.koy, s.yem_ad, s.birim, s.torba_kg, s.miktar, s.tarih, s.durum, s.teslim_zaman, s.aciklama
    from public.kooperatif_yem_satis s join public.kooperatif_uyeleri u on u.id = s.uye_id
    where s.kooperatif_id = p_koop and s.teslim_calisan_id = v_ben
      and (s.durum = 'bekliyor' or (s.durum = 'teslim' and s.teslim_zaman is not null and s.tarih >= greatest(coalesce(p_bas, public._tr_bugun()), public._tr_bugun() - 60)))
    order by (s.durum = 'bekliyor') desc, s.tarih, u.ad;
end $$;
revoke all on function public.koop_yem_gorevlerim(uuid, date) from public, anon;
grant execute on function public.koop_yem_gorevlerim(uuid, date) to authenticated;

-- ---------------- 5) Çiftçi: kooperatiften gelen yem ----------------
-- Yolda olanlar (bekliyor) ve p_bas tarihinden beri teslim edilenler. urun: kooperatif yem listesindeki ürün türü (ör. sut_yemi)
create or replace function public.ciftci_yem_teslimleri(p_farm uuid, p_bas date)
returns table (id uuid, kooperatif text, yem_ad text, urun text, birim text, torba_kg numeric, miktar numeric, birim_fiyat numeric,
  tutar numeric, odeme text, durum text, tarih date, teslim_zaman timestamptz, getiren text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.farm_members m where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif) then
    raise exception 'Bu çiftliğe erişiminiz yok.' using errcode = '42501';
  end if;
  return query select s.id, k.ad, s.yem_ad, f.urun::text, s.birim, s.torba_kg, s.miktar, s.birim_fiyat, s.tutar, s.odeme, s.durum, s.tarih, s.teslim_zaman,
      coalesce(case when s.durum = 'teslim' then s.teslim_eden_ad end, y.ad)
    from public.kooperatif_yem_satis s
    join public.kooperatif_uyeleri ku on ku.id = s.uye_id
    join public.kooperatifler k on k.id = s.kooperatif_id
    left join public.kooperatif_yem_fiyatlari f on f.id = s.yem_id
    left join public.kooperatif_yetkilileri y on y.id = s.teslim_calisan_id
    where ku.farm_id = p_farm and k.aktif
      and (s.durum = 'bekliyor' or (s.durum = 'teslim' and s.tarih >= greatest(coalesce(p_bas, current_date - 30), current_date - 400)))
    order by (s.durum = 'bekliyor') desc, s.tarih desc, s.zaman desc
    limit 200;
end $$;
revoke all on function public.ciftci_yem_teslimleri(uuid, date) from public, anon;
grant execute on function public.ciftci_yem_teslimleri(uuid, date) to authenticated;

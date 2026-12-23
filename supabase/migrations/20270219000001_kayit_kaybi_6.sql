-- Agrovia 82. veritabanı dosyası (Sürüm 5.2; canlıda hiç çalıştırılmadan 5.3'te 1. bölümü yenilendi) – 5.1'in bağımsız incelemesinden (ChatGPT, E1 ve E2) çıkan düzeltmeler.
-- 1) Var olan güne SONRADAN ilaçlı ölçüm yazılırsa: 81. dosya yalnız gün satırı ölçümden sonra kurulursa çalışıyordu. Artık ölçüm ya da gün
--    hangi sırayla, hangi yoldan yazılırsa yazılsın, işlem biterken günün ilaçlı sütü ölçümlerdekinin altında kalmaz: sığıyorsa yükseltilir,
--    sığmıyorsa işlemin tamamı reddedilir. İki toplu kayıt aynı günleri ters sırada yazsa da birbirini kilitlemez (5.3). Elle ayrılmış fazlası ve onaylı azaltma (79. dosya) eskisi gibi çalışır.
-- 2) Eskiden kalmış uyuşmayan günler DEĞİŞTİRİLMEZ; sut_ilacli_farklari ile listelenir, gün düzeltilene kadar fazlası tanktaki satılabilir
--    süte katılmaz. Gün açılıp kaydedilince düzelir.
-- 3) koop_cari_ekle_tekil: aynı yöneticinin AYNI içerikli kaydı son 10 dakikada başka bir numarayla yazılmışsa ikinci kez yazılmaz, "benzer"
--    döner ve kullanıcıya sorulur. Aynı kişinin kayıtları burada sıraya girer; tarayıcının sekmeleri sıraya koyabilmesine güvenilmez.
--    Kullanıcı "evet, yeni kayıt" derse gördüğü numara p_bilinen ile gelir ve kayıt yazılır: bilerek girilen ikinci ödeme engellenmez.
-- Var olan işlevler değişmez, var olan kayıtlara dokunmaz, eski ön yüzle de çalışır. Tekrar çalıştırılabilir. 81. dosyadan sonra.

do $$ begin
  if to_regprocedure('public._milk_days_yeni_gun()') is null or to_regprocedure('public.koop_cari_ekle_tek(uuid, text, date, text, jsonb, uuid)') is null then
    raise exception 'Önce 81. dosya (20270218000001_kayit_kaybi_5.sql) çalıştırılmalı.';
  end if;
end $$;

-- ---------------------------------------------------------------- 1) Gün ile ölçümler işlem sonunda uyuşur
create index if not exists cow_milk_records_farm_tarih_ix on public.cow_milk_records (farm_id, tarih);

-- İşlem biterken (deferred) çalışır: inek_sut_kaydet önce ölçümleri, sonra günü yazar; arada geçici uyuşmazlık olağandır.
-- Kilit sırası: işlemde dokunulan bütün günler önce bir listede toplanır (_sut_gunu_topla), işlem biterken İLK tetik hepsini tek seferde ve
-- hep aynı sırada (işletme, tarih) kilitler. Günler hangi sırayla, kaç komutla yazılmış olursa olsun iki işlem birbirini çapraz beklemez.
create or replace function public._sut_gunu_topla() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v text := coalesce(current_setting('agrovia.sut_gunleri', true), ''); a text := new.farm_id::text || '|' || to_char(new.tarih, 'YYYY-MM-DD') || ' ';
begin
  -- Ayar yalnız bu işlemde geçerlidir; yalnız hangi günlere BAKILACAĞINI söyler, yetki ya da veri taşımaz
  if position(a in v) = 0 then perform set_config('agrovia.sut_gunleri', v || a, true); end if;
  return null;
end $$;
revoke all on function public._sut_gunu_topla() from public, anon, authenticated;

-- "security definer": ölçümü yazabilen kişinin günü de düzeltilmiş olur; yalnız ilaçlı süt, yalnız yukarı doğru değişir.
create or replace function public._sut_gunu_esitle() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare g public.milk_days%rowtype; v_olcum numeric; x record; a text := new.farm_id::text || '|' || to_char(new.tarih, 'YYYY-MM-DD');
  v text := coalesce(current_setting('agrovia.sut_gunleri', true), '');
begin
  perform set_config('agrovia.sut_gunleri', '', true);
  for x in select distinct split_part(s, '|', 1)::uuid as farm, split_part(s, '|', 2)::date as tarih
             from unnest(string_to_array(trim(v || a), ' ')) s
            where s ~ '^[0-9a-f-]{36}\|\d{4}-\d{2}-\d{2}$' order by 1, 2
  loop
    -- Aynı anda biri günü, biri ölçümü yazıyorsa biri ötekini görmeden bitirmesin. Sıra hep aynı: önce satır, sonra kilit
    perform 1 from public.milk_days where farm_id = x.farm and tarih = x.tarih for update;
    perform pg_advisory_xact_lock(hashtextextended(x.farm::text || '|' || x.tarih::text, 82));
    select coalesce(round(sum(litre) filter (where ilacli), 1), 0) into v_olcum
      from public.cow_milk_records where farm_id = x.farm and tarih = x.tarih and litre is not null;
    select * into g from public.milk_days where farm_id = x.farm and tarih = x.tarih;
    if g.id is null or g.ilacli_l >= v_olcum then continue; end if;
    if g.toplam_l < g.buzagi_l + g.harici_l + g.dokulen_l + v_olcum then
      raise exception 'Bu günün inek ölçümlerinde % L ilaçlı süt var; ayrılan süt günün toplamını aşıyor. Önce ineklerin ölçümünü düzeltin.', replace(v_olcum::text, '.', ',');
    end if;
    update public.milk_days set ilacli_l = v_olcum where id = g.id;
  end loop;
  return null;
end $$;
revoke all on function public._sut_gunu_esitle() from public, anon, authenticated;
drop trigger if exists cow_milk_records_gun_topla on public.cow_milk_records;
create trigger cow_milk_records_gun_topla after insert or update on public.cow_milk_records
  for each row when (new.ilacli and new.litre is not null) execute function public._sut_gunu_topla();
drop trigger if exists milk_days_gun_topla on public.milk_days;
create trigger milk_days_gun_topla after insert or update on public.milk_days
  for each row execute function public._sut_gunu_topla();
drop trigger if exists cow_milk_records_gun_esitle on public.cow_milk_records;
create constraint trigger cow_milk_records_gun_esitle after insert or update on public.cow_milk_records deferrable initially deferred
  for each row when (new.ilacli and new.litre is not null) execute function public._sut_gunu_esitle();
drop trigger if exists milk_days_gun_esitle on public.milk_days;
create constraint trigger milk_days_gun_esitle after insert or update on public.milk_days deferrable initially deferred
  for each row execute function public._sut_gunu_esitle();

-- ---------------------------------------------------------------- 2) Eskiden kalmış uyuşmazlıklar
-- Yalnız okur; kişi yalnız kendi işletmesini görür (satır güvenliği geçerlidir)
create or replace function public.sut_ilacli_farklari(p_farm uuid) returns table (tarih date, gunde_l numeric, olcumde_l numeric, fark_l numeric)
language sql stable security invoker set search_path = public, pg_temp as $$
  select d.tarih, d.ilacli_l::numeric, o.l, o.l - d.ilacli_l
    from (select c.tarih, round(sum(c.litre), 1) as l from public.cow_milk_records c where c.farm_id = p_farm and c.ilacli and c.litre is not null group by c.tarih) o
    join public.milk_days d on d.farm_id = p_farm and d.tarih = o.tarih
   where o.l > d.ilacli_l order by d.tarih $$;
revoke all on function public.sut_ilacli_farklari(uuid) from public, anon;
grant execute on function public.sut_ilacli_farklari(uuid) to authenticated;
comment on function public.sut_ilacli_farklari(uuid) is 'Sürüm 5.2: ilaçlı sütü inek ölçümlerindekinden az yazılmış günler (82. dosyadan önceki kayıtlar). Kayıt değiştirmez.';

-- 62. dosyadaki hesabın aynısı; tek fark: uyuşmayan günün fazlası satılabilir sayılmaz
create or replace function public.tank_hesapla(p_farm uuid)
returns table (tank_l numeric, eksik_l numeric)
language plpgsql stable security invoker set search_path = public as $$
declare
  v_sayim_l numeric; v_sayim timestamptz; v_gun date;
  v_bak numeric; v_eksik numeric := 0; r record;
begin
  select s.tank_sayim_l, s.tank_sayim_zamani into v_sayim_l, v_sayim from public.farm_settings s where s.farm_id = p_farm;
  v_bak := coalesce(v_sayim_l, 0);
  v_gun := (v_sayim at time zone 'Europe/Istanbul')::date;
  for r in
    select d.tarih, 0 as sira, greatest(0, coalesce(d.satisa_ayrilan_l, 0) - coalesce(f.fark_l, 0))::numeric as l
      from public.milk_days d left join public.sut_ilacli_farklari(p_farm) f on f.tarih = d.tarih
     where d.farm_id = p_farm and (v_sayim is null or d.tarih > v_gun or (d.tarih = v_gun and d.created_at > v_sayim))
    union all
    select x.tarih, 1 as sira, -(x.teslim_kg / nullif(x.kg_l, 0))::numeric as l
      from public.milk_deliveries x
     where x.farm_id = p_farm and (v_sayim is null or x.tarih > v_gun or (x.tarih = v_gun and x.created_at > v_sayim))
    order by 1, 2
  loop
    v_bak := v_bak + coalesce(r.l, 0);
    if v_bak < 0 then v_eksik := v_eksik - v_bak; v_bak := 0; end if;
  end loop;
  return query select v_bak, v_eksik;
end $$;
revoke all on function public.tank_hesapla(uuid) from public, anon;
grant execute on function public.tank_hesapla(uuid) to authenticated;

-- ---------------------------------------------------------------- 3) Aynı cari kaydı iki ayrı numarayla gelirse
create index if not exists kooperatif_islem_benzer_ix on public.kooperatif_islem (kooperatif_id, olusturan, zaman desc);

-- Döner: {durum: 'yazildi', sonuc: satır sayısı} ya da {durum: 'benzer', islem, zaman} (hiçbir şey yazılmadı)
-- p_bilinen: bu ekranın kendi yazdığı ya da kullanıcının görüp "bu ayrı bir kayıt" dediği numaralar
create or replace function public.koop_cari_ekle_tekil(p_koop uuid, p_tur text, p_tarih date, p_aciklama text, p_satirlar jsonb, p_islem uuid, p_bilinen uuid[]) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_ozet text; r record;
begin
  perform public._koop_yonetici_sart(p_koop);
  if p_islem is null then raise exception 'İşlem numarası eksik.' using errcode = '22023'; end if;
  if cardinality(p_bilinen) > 1000 then raise exception 'Geçersiz istek.' using errcode = '22023'; end if;
  -- Aynı yöneticinin kayıtları birbirini bekler: ikinci istek, birincinin yazdığını görmeden karar veremez
  perform pg_advisory_xact_lock(hashtextextended(p_koop::text || '|' || coalesce(auth.uid()::text, ''), 82));
  if not exists (select 1 from public.kooperatif_islem where kooperatif_id = p_koop and islem = p_islem) then
    v_ozet := md5(jsonb_build_array(p_tur, p_tarih, coalesce(trim(p_aciklama), ''), p_satirlar)::text); -- 75. dosyadakiyle aynı
    select islem, zaman into r from public.kooperatif_islem
     where kooperatif_id = p_koop and olusturan = auth.uid() and zaman > now() - interval '10 minutes' and ozet = v_ozet and sonuc is not null
       and not (islem = any (coalesce(p_bilinen, '{}'))) order by zaman desc limit 1;
    if found then return jsonb_build_object('durum', 'benzer', 'islem', r.islem, 'zaman', r.zaman); end if;
  end if;
  return jsonb_build_object('durum', 'yazildi', 'sonuc', public.koop_cari_ekle_tek(p_koop, p_tur, p_tarih, p_aciklama, p_satirlar, p_islem));
end $$;
revoke all on function public.koop_cari_ekle_tekil(uuid, text, date, text, jsonb, uuid, uuid[]) from public, anon;
grant execute on function public.koop_cari_ekle_tekil(uuid, text, date, text, jsonb, uuid, uuid[]) to authenticated;

notify pgrst, 'reload schema';

-- Agrovia kooperatif çalışanları ve üye ataması (20270105000001_kooperatif_calisan.sql) testleri:
-- çalışan hesabı açma, rol bazlı erişim (yönetici / süt toplayıcı), üye ataması, pasifleştirme, ana yönetici koruması.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000ee01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000ee02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000ee03', 'mudur@koop-b.test', now()),
  ('00000000-0000-0000-0000-00000000ee04', 'sahip1@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000ee01');
insert into public.farms (id, ad) values ('e0000000-0000-0000-0000-000000000001', 'Çiftlik 1');
insert into public.farm_members (farm_id, user_id, rol) values ('e0000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000ee04', 'sahip');

create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;
create temp table _k (ad text primary key, id uuid);
grant all on _k to authenticated;
-- RLS'siz yardımcılar (yalnız test için)
create or replace function pg_temp.k(p text) returns uuid language sql security definer as $$ select id from _k where ad = p $$;
grant execute on function pg_temp.k(text) to authenticated;
create or replace function pg_temp.kullanici(p_kadi text) returns uuid language sql security definer as $$
  select user_id from public.user_profiles where kullanici_adi = p_kadi $$;
grant execute on function pg_temp.kullanici(text) to authenticated;
create or replace function pg_temp.teslim(p_farm uuid) returns bigint language sql security definer as $$
  select count(*) from public.milk_deliveries where farm_id = p_farm and koop_uye_id is not null $$;
grant execute on function pg_temp.teslim(uuid) to authenticated;

select pg_temp.olarak('00000000-0000-0000-0000-00000000ee01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Sivas', '', 'mudur@koop-b.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000ee02');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad, koy) select pg_temp.k('a'), g::text, 'Üye ' || g, 'Köy ' || g from generate_series(1, 3) g;
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri;
insert into public.kooperatif_fiyatlari (kooperatif_id, ay, fiyat) values (pg_temp.k('a'), date_trunc('month', public._tr_bugun())::date, 20),
  (pg_temp.k('a'), date_trunc('month', public._tr_bugun() - 1)::date, 20) on conflict do nothing;
insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (pg_temp.k('a'), pg_temp.k('u3'), public._tr_bugun() - 1, 90);
reset role;

-- 1: ana yönetici işaretlenir; giriş bilgisi çalışan kaydını ve rolü döndürür
select pg_temp.olarak('00000000-0000-0000-0000-00000000ee02');
do $$ declare j jsonb := public.kooperatif_bilgisi(); begin
  if j->>'rol' <> 'yonetici' or (j->>'ana')::boolean is not true or j->>'calisan_id' is null then raise exception 'T1 bilgi yanlış: %', j; end if;
  insert into _k values ('ana', (j->>'calisan_id')::uuid);
  insert into _sonuc values (1, 'Platformun tanımladığı yönetici ana yöneticidir; giriş bilgisi rolü ve çalışan kaydını döndürür', 'geçti');
end $$;

-- 2: yönetici kullanıcı adıyla süt toplayıcı hesabı açar; kurallar uygulanır
do $$ begin
  insert into _k select 'ali', public.koop_calisan_ac(pg_temp.k('a'), 'Ali.Toplayici', 'Ali  Toplayıcı', '0532 111 22 33', 'personel', 'gecici123');
  insert into _k select 'veli', public.koop_calisan_ac(pg_temp.k('a'), 'veli_t', 'Veli Toplayıcı', null, 'personel', 'gecici456');
  begin perform public.koop_calisan_ac(pg_temp.k('a'), 'ali.toplayici', 'Başka Ali', null, 'personel', 'gecici123'); raise exception 'T2 aynı kullanıcı adı';
  exception when raise_exception then if sqlerrm not like '%alınmış%' then raise; end if; end;
  begin perform public.koop_calisan_ac(pg_temp.k('a'), 'zayif', 'Zayıf Şifre', null, 'personel', 'kisa'); raise exception 'T2 zayıf şifre';
  exception when raise_exception then if sqlerrm not like '%Şifre%' then raise; end if; end;
  begin perform public.koop_calisan_ac(pg_temp.k('b'), 'baskasi', 'Başka Koop', null, 'personel', 'gecici123'); raise exception 'T2 başka kooperatife açtı';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  if not exists (select 1 from auth.users where id = pg_temp.kullanici('ali.toplayici') and email = 'ali.toplayici@personel.agrovia.invalid'
                 and (raw_user_meta_data->>'sifre_degistir')::boolean and email_confirmed_at is not null) then raise exception 'T2 hesap yanlış'; end if;
  if public.kullanici_eposta('ali.toplayici', 'gecici123') <> 'ali.toplayici@personel.agrovia.invalid' then raise exception 'T2 kullanıcı adıyla giriş olmuyor'; end if;
  if (select ad from public.kooperatif_yetkilileri where id = pg_temp.k('ali')) <> 'Ali Toplayıcı' then raise exception 'T2 ad düzeltilmedi'; end if;
  insert into _sonuc values (2, 'Yönetici kullanıcı adı + geçici şifreyle çalışan açar; aynı ad, zayıf şifre ve başka kooperatif reddedilir', 'geçti');
end $$;

-- 3: toplayıcı girer; atama yokken hiçbir üyeyi görmez, yöneticiye özel işleri yapamaz
select pg_temp.olarak(pg_temp.kullanici('ali.toplayici'));
do $$ declare j jsonb := public.kooperatif_bilgisi(); n int; begin
  if j->>'rol' <> 'personel' or (j->>'calisan_id')::uuid <> pg_temp.k('ali') or j->>'calisan_ad' <> 'Ali Toplayıcı' then raise exception 'T3 bilgi yanlış: %', j; end if;
  if exists (select 1 from public.kooperatif_uyeleri) or exists (select 1 from public.kooperatif_sut) then raise exception 'T3 atamasız üye gördü'; end if;
  if exists (select 1 from public.kooperatif_fiyatlari) then raise exception 'T3 süt fiyatını gördü'; end if;
  if (select count(*) from public.kooperatif_yetkilileri) <> 1 then raise exception 'T3 başka çalışanları gördü'; end if;
  begin perform public.koop_calisanlar(pg_temp.k('a')); raise exception 'T3 çalışan listesini aldı'; exception when insufficient_privilege then null; end;
  begin perform public.koop_calisan_ac(pg_temp.k('a'), 'sahte', 'Sahte Kişi', null, 'yonetici', 'gecici123'); raise exception 'T3 hesap açtı'; exception when insufficient_privilege then null; end;
  begin insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('a'), '99', 'Sahte Üye'); raise exception 'T3 üye ekledi';
  exception when insufficient_privilege then null; end;
  begin insert into public.kooperatif_fiyatlari (kooperatif_id, ay, fiyat) values (pg_temp.k('a'), date_trunc('month', current_date)::date, 1); raise exception 'T3 fiyat girdi';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (3, 'Süt toplayıcı girer; atama yokken üye, süt ve fiyat görmez; hesap açamaz, üye ekleyemez, fiyat giremez', 'geçti');
end $$;

-- 4: yönetici üyeleri atar; toplayıcı yalnız kendi üyelerini görür
select pg_temp.olarak('00000000-0000-0000-0000-00000000ee02');
do $$ begin
  if public.koop_uye_ata(pg_temp.k('a'), pg_temp.k('ali'), array[pg_temp.k('u1'), pg_temp.k('u2')]) <> 2 then raise exception 'T4 atama sayısı'; end if;
  if public.koop_uye_ata(pg_temp.k('a'), pg_temp.k('veli'), array[pg_temp.k('u3')]) <> 1 then raise exception 'T4 veli ataması'; end if;
  begin perform public.koop_uye_ata(pg_temp.k('a'), pg_temp.k('ana'), array[pg_temp.k('u1')]); exception when others then raise exception 'T4 yöneticiye atanamadı: %', sqlerrm; end;
  perform public.koop_uye_ata(pg_temp.k('a'), pg_temp.k('ali'), array[pg_temp.k('u1'), pg_temp.k('u2')]); -- geri al: u1 yeniden Ali'ye
  if (select atama from public.kooperatif_yetkilileri where id = pg_temp.k('ali')) is null then raise exception 'T4 atama zamanı yok'; end if;
end $$;
select pg_temp.olarak(pg_temp.kullanici('ali.toplayici'));
do $$ begin
  if (select string_agg(uye_no, ',' order by uye_no) from public.kooperatif_uyeleri) <> '1,2' then raise exception 'T4 toplayıcının üyeleri yanlış'; end if;
  if exists (select 1 from public.kooperatif_sut where uye_id = pg_temp.k('u3')) then raise exception 'T4 başkasının sütünü gördü'; end if;
  insert into _sonuc values (4, 'Yönetici üyeleri toplayıcılara atar; toplayıcı yalnız kendisine atanan üyeleri ve sütlerini görür', 'geçti');
end $$;

-- 5: toplayıcı atanan üyeye bugün süt girer; atanmamış üyeye, eski tarihe ve kayıtlı değeri değiştirmeye izin yok
do $$ declare n int; begin
  perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun(), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'kg', 120.5)));
  perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun() - 2, jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u2'), 'kg', 80)));
  if (select kg from public.kooperatif_sut where uye_id = pg_temp.k('u1') and tarih = public._tr_bugun()) <> 120.5 then raise exception 'T5 kaydedilmedi'; end if;
  -- aynı değeri yeniden göndermek sorun değil
  perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun(), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'kg', '120.5')));
  -- Sürüm 4.96 (77. dosya): yeniden gönderilen listede yeni üye de varsa onun sütü yazılır, kayıtlı olan değişmez
  perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun() - 1, jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'kg', 90)));
  n := public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun() - 1, jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'kg', 90), jsonb_build_object('uye_id', pg_temp.k('u2'), 'kg', 40)));
  if n <> 2 or (select sum(kg) from public.kooperatif_sut where tarih = public._tr_bugun() - 1) <> 130 then raise exception 'T5 yeniden gönderim'; end if;
  begin perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun(), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'kg', 130))); raise exception 'T5 kayıtlı değeri değiştirdi';
  exception when insufficient_privilege then if sqlerrm not like '%düzeltebilir%' then raise; end if; end;
  begin perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun(), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'kg', ''))); raise exception 'T5 kaydı sildi';
  exception when insufficient_privilege then null; end;
  begin perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun(), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u3'), 'kg', 50))); raise exception 'T5 atanmamış üyeye yazdı';
  exception when insufficient_privilege then if sqlerrm not like '%atanmamış%' then raise; end if; end;
  begin perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun() - 5, jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u2'), 'kg', 70))); raise exception 'T5 eski tarihe yazdı';
  exception when insufficient_privilege then null; end;
  update public.kooperatif_sut set kg = 1; get diagnostics n = row_count; if n <> 0 then raise exception 'T5 doğrudan güncelledi'; end if;
  delete from public.kooperatif_sut; get diagnostics n = row_count; if n <> 0 then raise exception 'T5 doğrudan sildi'; end if;
  begin insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (pg_temp.k('a'), pg_temp.k('u3'), public._tr_bugun(), 10); raise exception 'T5 doğrudan atanmamışa yazdı';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (5, 'Toplayıcı atanan üyeye bugün ve önceki iki gün için süt girer; kayıtlı değeri değiştiremez, silemez; atanmamış üyeye ve eski tarihe yazamaz', 'geçti');
end $$;

-- 6: yönetici toplayıcının kaydını gerekçeyle düzeltir; geçmişte yapan toplayıcı görünür
select pg_temp.olarak('00000000-0000-0000-0000-00000000ee02');
do $$ begin
  perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun(), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'kg', 125, 'gerekce', 'Tartı hatası')));
  if (select kg from public.kooperatif_sut where uye_id = pg_temp.k('u1') and tarih = public._tr_bugun()) <> 125 then raise exception 'T6 düzeltilmedi'; end if;
  if (select yapan_eposta from public.kooperatif_sut_gecmis where uye_id = pg_temp.k('u1') and islem = 'ekle' order by id limit 1) <> 'ali.toplayici@personel.agrovia.invalid' then raise exception 'T6 geçmişte yapan yok'; end if;
  insert into _sonuc values (6, 'Yönetici toplayıcının kaydını düzeltir; geçmişte kaydı hangi toplayıcının girdiği görünür', 'geçti');
end $$;

-- 7: çalışan listesi (yönetici): bugünkü kayıt ve atama sayıları
do $$ declare r record; begin
  select * into r from public.koop_calisanlar(pg_temp.k('a')) where id = pg_temp.k('ali');
  if r.kullanici_adi <> 'ali.toplayici' or r.eposta is not null or r.uye_sayisi <> 2 or r.rol <> 'personel' or r.ben then raise exception 'T7 liste yanlış: %', row_to_json(r); end if;
  if (select count(*) from public.koop_calisanlar(pg_temp.k('a'))) <> 3 then raise exception 'T7 sayı'; end if;
  if not (select ben and ana from public.koop_calisanlar(pg_temp.k('a')) where id = pg_temp.k('ana')) then raise exception 'T7 ana/ben'; end if;
  if (select count(*) from public.kooperatif_yetkilileri) <> 3 then raise exception 'T7 yönetici çalışanları göremedi'; end if;
  insert into _sonuc values (7, 'Yönetici çalışan listesini, kullanıcı adlarını ve atanan üye sayılarını görür', 'geçti');
end $$;

-- 8: toplayıcı itiraza cevap veremez, yem fiyatını değiştiremez (görebilir)
reset role;
insert into public.kooperatif_itirazlar (kooperatif_id, uye_id, tarih, sebep) values (pg_temp.k('a'), pg_temp.k('u1'), public._tr_bugun(), 'miktar');
do $$ begin
  if to_regclass('public.kooperatif_yem_fiyatlari') is not null then
    execute 'insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, fiyat) values (pg_temp.k(''a''), ''Saman'', ''balya'', 250)';
  end if;
end $$;
select pg_temp.olarak(pg_temp.kullanici('ali.toplayici'));
do $$ declare n int; begin
  if (select count(*) from public.kooperatif_itirazlar) <> 1 then raise exception 'T8 kendi üyesinin itirazını göremedi'; end if;
  begin perform public.koop_itiraz_cevapla((select id from public.kooperatif_itirazlar limit 1), 'doğru'); raise exception 'T8 itiraza cevap verdi';
  exception when insufficient_privilege then null; end;
  if to_regclass('public.kooperatif_yem_fiyatlari') is not null then
    execute 'select count(*) from public.kooperatif_yem_fiyatlari' into n; if n <> 1 then raise exception 'T8 yem fiyatını göremedi'; end if;
    execute 'update public.kooperatif_yem_fiyatlari set fiyat = 1'; get diagnostics n = row_count; if n <> 0 then raise exception 'T8 yem fiyatını değiştirdi'; end if;
  end if;
  insert into _sonuc values (8, 'Toplayıcı itirazı görür ama "Kayıt doğru" diyemez; yem fiyatlarını görür ama değiştiremez', 'geçti');
end $$;

-- 9: toplayıcının girdiği süt bağlı çiftliğin karnesine yazılır (bağlı süt modu korunur)
reset role;
create temp table _kod (uye text primary key, kod text);
grant all on _kod to authenticated;
insert into _kod select uye_no, davet_kodu from public.kooperatif_uyeleri;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ee04');
select public.kooperatif_baglan((select kod from _kod where uye = '2'));
select pg_temp.olarak(pg_temp.kullanici('ali.toplayici'));
do $$ declare once bigint := pg_temp.teslim('e0000000-0000-0000-0000-000000000001'); begin
  perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun(), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u2'), 'kg', 75)));
  if pg_temp.teslim('e0000000-0000-0000-0000-000000000001') <> once + 1 then raise exception 'T9 karneye yazılmadı (% → %)', once, pg_temp.teslim('e0000000-0000-0000-0000-000000000001'); end if;
  insert into _sonuc values (9, 'Toplayıcının girdiği süt bağlı çiftçinin karnesine kendiliğinden yazılır', 'geçti');
end $$;

-- 10: yönetici toplayıcıyı pasifleştirir: hesap kilitlenir, oturum kapanır, erişim kalmaz; yeniden açılınca geri gelir
reset role;
insert into auth.sessions (user_id) select pg_temp.kullanici('ali.toplayici');
select pg_temp.olarak('00000000-0000-0000-0000-00000000ee02');
select public.koop_calisan_guncelle(pg_temp.k('a'), pg_temp.k('ali'), 'Ali Toplayıcı', '0532 111 22 33', 'personel', false);
reset role;
do $$ begin
  if (select banned_until from auth.users where id = pg_temp.kullanici('ali.toplayici')) is null then raise exception 'T10 hesap kilitlenmedi'; end if;
  if exists (select 1 from auth.sessions where user_id = pg_temp.kullanici('ali.toplayici')) then raise exception 'T10 oturum kapanmadı'; end if;
end $$;
select pg_temp.olarak(pg_temp.kullanici('ali.toplayici'));
do $$ declare j jsonb := public.kooperatif_bilgisi(); begin
  if (j->>'kapali')::boolean is not true or j ? 'id' then raise exception 'T10 pasif bilgi: %', j; end if;
  if exists (select 1 from public.kooperatif_uyeleri) or exists (select 1 from public.kooperatif_sut) or exists (select 1 from public.kooperatifler) then raise exception 'T10 pasif çalışan veri gördü'; end if;
  -- yalnız kendi (pasif) kaydını görür: pasifleştirme canlı ekranla anında ulaşsın
  if (select count(*) from public.kooperatif_yetkilileri) <> 1 or (select aktif from public.kooperatif_yetkilileri) then raise exception 'T10 pasif çalışan kendi kaydını göremedi veya başkasını gördü'; end if;
  begin perform public.koop_sut_kaydet(pg_temp.k('a'), public._tr_bugun(), '[]'::jsonb); raise exception 'T10 pasif kayıt yaptı'; exception when insufficient_privilege then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ee02');
select public.koop_calisan_guncelle(pg_temp.k('a'), pg_temp.k('ali'), 'Ali Toplayıcı', '0532 111 22 33', 'personel', true);
select pg_temp.olarak(pg_temp.kullanici('ali.toplayici'));
do $$ begin
  if (select count(*) from public.kooperatif_uyeleri) <> 2 then raise exception 'T10 yeniden açılınca üyeler gelmedi'; end if;
  insert into _sonuc values (10, 'Pasifleştirilen çalışanın hesabı kilitlenir, oturumu kapanır, hiçbir kaydı göremez; yeniden açılınca ataması korunur', 'geçti');
end $$;
reset role;
do $$ begin if (select banned_until from auth.users where id = pg_temp.kullanici('ali.toplayici')) is not null then raise exception 'T10 kilit kalkmadı'; end if; end $$;

-- 11: ana yönetici ve kişinin kendisi korunur; ikinci yönetici çalışanları yönetir ama ana yöneticiyi kaldıramaz
select pg_temp.olarak('00000000-0000-0000-0000-00000000ee02');
do $$ begin
  begin perform public.koop_calisan_guncelle(pg_temp.k('a'), pg_temp.k('ana'), 'Müdür', null, 'personel', true); raise exception 'T11 ana rolü değişti';
  exception when raise_exception then if sqlerrm not like '%Ana yönetici%' then raise; end if; end;
  perform public.koop_calisan_guncelle(pg_temp.k('a'), pg_temp.k('ana'), 'Mehmet Müdür', '0555', 'yonetici', true); -- ad/telefon değişebilir
  insert into _k select 'ayse', public.koop_calisan_ac(pg_temp.k('a'), 'ayse.yonetici', 'Ayşe Yönetici', null, 'yonetici', 'gecici789');
end $$;
select pg_temp.olarak(pg_temp.kullanici('ayse.yonetici'));
do $$ begin
  if (select count(*) from public.kooperatif_uyeleri) <> 3 then raise exception 'T11 ikinci yönetici tüm üyeleri görmedi'; end if;
  begin perform public.koop_calisan_sil(pg_temp.k('a'), pg_temp.k('ana')); raise exception 'T11 ana silindi'; exception when raise_exception then if sqlerrm not like '%Ana yönetici%' then raise; end if; end;
  begin perform public.koop_calisan_guncelle(pg_temp.k('a'), pg_temp.k('ayse'), 'Ayşe', null, 'personel', true); raise exception 'T11 kendi rolünü düşürdü';
  exception when raise_exception then if sqlerrm not like '%Kendi%' then raise; end if; end;
  perform public.koop_calisan_guncelle(pg_temp.k('a'), pg_temp.k('veli'), 'Veli Toplayıcı', null, 'personel', true);
  insert into _sonuc values (11, 'Ana yöneticinin rolü/durumu değişmez ve kaldırılamaz; kimse kendi rolünü değiştiremez; ikinci yönetici çalışanları yönetir', 'geçti');
end $$;

-- 12: atama doğrulaması: başka kooperatifin çalışanına veya pasif çalışana atanamaz; toplayıcı atama değiştiremez
reset role;
insert into _k select 'bmudur', id from public.kooperatif_yetkilileri where eposta = 'mudur@koop-b.test';
select pg_temp.olarak('00000000-0000-0000-0000-00000000ee02');
do $$ begin
  begin update public.kooperatif_uyeleri set toplayici_id = pg_temp.k('bmudur') where id = pg_temp.k('u3'); raise exception 'T12 başka kooperatife atandı';
  exception when foreign_key_violation then null; end;
  begin perform public.koop_uye_ata(pg_temp.k('a'), pg_temp.k('bmudur'), array[pg_temp.k('u3')]); raise exception 'T12 ata başka kooperatif';
  exception when no_data_found then null; end;
  update public.kooperatif_uyeleri set toplayici_id = pg_temp.k('ali') where id = pg_temp.k('u3');
  if (select toplayici_id from public.kooperatif_uyeleri where id = pg_temp.k('u3')) <> pg_temp.k('ali') then raise exception 'T12 doğrudan atama olmadı'; end if;
end $$;
select pg_temp.olarak(pg_temp.kullanici('ali.toplayici'));
do $$ declare n int; begin
  update public.kooperatif_uyeleri set toplayici_id = null, ad = 'Değişti'; get diagnostics n = row_count; if n <> 0 then raise exception 'T12 toplayıcı üye değiştirdi'; end if;
  insert into _sonuc values (12, 'Üye yalnız aynı kooperatifin aktif çalışanına atanır; toplayıcı üye bilgisini ve atamayı değiştiremez', 'geçti');
end $$;

-- 13: çalışan kaldırılınca üyeleri atamasız kalır, hesabı kapanır ve kullanıcı adı boşa çıkar
select pg_temp.olarak('00000000-0000-0000-0000-00000000ee02');
insert into _k select 'ali_uid', pg_temp.kullanici('ali.toplayici');
select public.koop_calisan_sil(pg_temp.k('a'), pg_temp.k('ali'));
reset role;
do $$ begin
  if exists (select 1 from public.kooperatif_uyeleri where toplayici_id is not null and toplayici_id not in (select id from public.kooperatif_yetkilileri)) then raise exception 'T13 yetim atama'; end if;
  if (select count(*) from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a') and toplayici_id is null) <> 3 then raise exception 'T13 atama kalkmadı'; end if;
  if pg_temp.kullanici('ali.toplayici') is not null then raise exception 'T13 kullanıcı adı boşa çıkmadı'; end if;
  if (select banned_until from auth.users where id = pg_temp.k('ali_uid')) is null or (select email from auth.users where id = pg_temp.k('ali_uid')) not like '%@silindi.agrovia.invalid' then raise exception 'T13 hesap kapanmadı'; end if;
  if not exists (select 1 from public.kooperatif_sut_gecmis where yapan = pg_temp.k('ali_uid')) then raise exception 'T13 geçmiş silindi'; end if;
  insert into _sonuc values (13, 'Kaldırılan çalışanın üyeleri atamasız kalır, hesabı kapanır, kullanıcı adı boşa çıkar; geçmiş kayıtları kalır', 'geçti');
end $$;

-- 14: platform yöneticisi kooperatifi yeniden kaydedince yalnız ana yönetici değişir, diğer çalışanlar korunur
select pg_temp.olarak('00000000-0000-0000-0000-00000000ee01');
select public.platform_kooperatif_kaydet(pg_temp.k('a'), 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
select public.platform_kooperatif_kaydet(pg_temp.k('a'), 'A Kooperatifi', 'Konya', '', 'yeni.mudur@koop-a.test');
reset role;
do $$ begin
  if (select eposta from public.kooperatif_yetkilileri where kooperatif_id = pg_temp.k('a') and ana) <> 'yeni.mudur@koop-a.test' then raise exception 'T14 yeni ana yok'; end if;
  if exists (select 1 from public.kooperatif_yetkilileri where eposta = 'mudur@koop-a.test') then raise exception 'T14 eski ana duruyor'; end if;
  if (select count(*) from public.kooperatif_yetkilileri where kooperatif_id = pg_temp.k('a') and not ana) <> 2 then raise exception 'T14 diğer çalışanlar silindi'; end if;
  if (select yonetici_eposta from public.platform_kooperatifler() where id = pg_temp.k('a')) is not null then null; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ee01');
do $$ begin
  if (select yonetici_eposta from public.platform_kooperatifler() where id = pg_temp.k('a')) <> 'yeni.mudur@koop-a.test' then raise exception 'T14 listede ana yok'; end if;
  begin perform public.platform_kooperatif_kaydet(pg_temp.k('a'), 'A Kooperatifi', 'Konya', '', 'x@personel.agrovia.invalid'); raise exception 'T14 .invalid kabul edildi';
  exception when invalid_parameter_value then null; end;
  insert into _sonuc values (14, 'Kooperatif yeniden kaydedilince yalnız ana yöneticinin e-postası değişir; diğer çalışanlar korunur', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ee02');
do $$ begin
  if public.kooperatif_bilgisi() is not null then raise exception 'T14 eski müdür hâlâ giriyor'; end if;
end $$;

-- 15: yem fiyatını değiştirenin e-postası değil adı tutulur; çalışanlar tablosu canlı yayında
reset role;
do $$ begin
  if to_regclass('public.kooperatif_yem_fiyatlari') is not null then
    perform pg_temp.olarak(pg_temp.kullanici('ayse.yonetici'));
    execute 'update public.kooperatif_yem_fiyatlari set fiyat = 270 where ad = ''Saman''';
    reset role;
    if (select guncelleyen from public.kooperatif_yem_fiyatlari where ad = 'Saman') <> 'Ayşe Yönetici' then
      raise exception 'T15 güncelleyen adı yanlış: %', (select guncelleyen from public.kooperatif_yem_fiyatlari where ad = 'Saman');
    end if;
  end if;
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'kooperatif_yetkilileri') then raise exception 'T15 yayında yok'; end if;
  if (select pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.kooperatif_yetkilileri'::regclass and contype = 'p') <> 'PRIMARY KEY (id)' then raise exception 'T15 birincil anahtar id değil'; end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.kooperatif_yetkilileri'::regclass and contype = 'u' and pg_get_constraintdef(oid) = 'UNIQUE (kooperatif_id, eposta)') then raise exception 'T15 (kooperatif, e-posta) benzersizliği yok'; end if;
  insert into _sonuc values (15, 'Yem fiyatını değiştirenin adı tutulur (e-posta çiftçiye gitmez); çalışan listesi canlı yayında', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;

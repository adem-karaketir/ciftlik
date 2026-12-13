-- =====================================================================
-- Agrovia 42. veritabanı dosyası (Sürüm 3.99) – süt toplama rotaları ve toplayıcının günlük rotası
-- (Bölüm 43.5.13 adım 5 – saha: rota, durak sırası, "Toplamaya başla / Bitir")
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 37. dosyadan SONRA çalıştırın.
--
-- 1) Rota: kooperatif yöneticisi rotaları kurar: ad, süt toplayıcı, vakit (sabah / akşam / gün içinde) ve sıklık
--    (her gün / 2 günde bir / seçili günler / serbest – toplayıcı çıkınca başlar). Rota değiştirilebilir.
-- 2) Durak: rotadaki üyeler ve uğrama sırası. Bir üye yalnız BİR rotada olur. Üye rotaya eklenince sütünü o rotanın
--    toplayıcısı toplar (üyenin toplayıcısı rotanın toplayıcısı olur); rotanın toplayıcısı değişince üyeleri de geçer.
--    Çalışanlar sayfasından üye başka toplayıcıya atanırsa rotadan çıkar.
-- 3) Sefer: toplayıcı o günkü rotasında "Toplamaya başla" ve "Bitir" der; yönetici kim hangi rotada, ne kadarını
--    tamamladı görür (tamamlanan durak = o gün sütü girilen üye).
-- 4) Bu dosya ilk çalıştırıldığında, rotası olmayan kooperatiflerde her süt toplayıcının mevcut üyeleri
--    "<Toplayıcı adı> rotası" adıyla bir başlangıç rotasına konur (köy ve üye numarası sırasıyla). Hiçbir atama değişmez.
-- =====================================================================

do $$ begin
  if to_regprocedure('public._koop_calisan_id(uuid)') is null or to_regprocedure('public.kooperatif_yonetici_mi(uuid)') is null then
    raise exception 'Önce 37. dosyayı (20270105000001_kooperatif_calisan.sql) çalıştırın, sonra bu dosyayı.';
  end if;
end $$;

-- ---------------- Tablolar ----------------
create table if not exists public.kooperatif_rota (
  id uuid primary key default gen_random_uuid(),
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  ad text not null check (length(btrim(ad)) between 1 and 60),
  calisan_id uuid references public.kooperatif_yetkilileri(id) on delete set null,
  vakit text not null default 'gun' check (vakit in ('gun', 'sabah', 'aksam')),
  siklik text not null default 'her_gun' check (siklik in ('her_gun', 'iki_gunde', 'gunler', 'serbest')),
  gunler smallint[] not null default '{1,2,3,4,5,6,7}' check (cardinality(gunler) between 1 and 7 and gunler <@ '{1,2,3,4,5,6,7}'::smallint[]),
  baslangic date not null default current_date,
  aktif boolean not null default true,
  olusturma timestamptz not null default now()
);
create index if not exists kooperatif_rota_koop on public.kooperatif_rota (kooperatif_id);
create index if not exists kooperatif_rota_calisan on public.kooperatif_rota (calisan_id) where calisan_id is not null;

create table if not exists public.kooperatif_rota_durak (
  uye_id uuid primary key references public.kooperatif_uyeleri(id) on delete cascade,   -- bir üye yalnız bir rotada
  rota_id uuid not null references public.kooperatif_rota(id) on delete cascade,
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  sira integer not null check (sira > 0)
);
create index if not exists kooperatif_rota_durak_rota on public.kooperatif_rota_durak (rota_id, sira);

create table if not exists public.kooperatif_sefer (
  id uuid primary key default gen_random_uuid(),
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  rota_id uuid not null references public.kooperatif_rota(id) on delete cascade,
  calisan_id uuid references public.kooperatif_yetkilileri(id) on delete set null,
  tarih date not null,
  basla timestamptz not null default now(),
  bitis timestamptz,
  unique (rota_id, tarih)
);
create index if not exists kooperatif_sefer_koop_tarih on public.kooperatif_sefer (kooperatif_id, tarih);

-- Okuma: yönetici hepsini, süt toplayıcı kendi rotalarını görür. Yazma yalnız aşağıdaki işlevlerle.
alter table public.kooperatif_rota enable row level security;
alter table public.kooperatif_rota_durak enable row level security;
alter table public.kooperatif_sefer enable row level security;
revoke all on public.kooperatif_rota, public.kooperatif_rota_durak, public.kooperatif_sefer from anon, authenticated;
grant select on public.kooperatif_rota, public.kooperatif_rota_durak, public.kooperatif_sefer to authenticated;
drop policy if exists koop_rota_oku on public.kooperatif_rota;
create policy koop_rota_oku on public.kooperatif_rota for select to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id) or (calisan_id is not null and calisan_id = public._koop_calisan_id(kooperatif_id)));
drop policy if exists koop_rota_durak_oku on public.kooperatif_rota_durak;
create policy koop_rota_durak_oku on public.kooperatif_rota_durak for select to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id) or exists (select 1 from public.kooperatif_rota r
         where r.id = rota_id and r.calisan_id is not null and r.calisan_id = public._koop_calisan_id(r.kooperatif_id)));
drop policy if exists koop_sefer_oku on public.kooperatif_sefer;
create policy koop_sefer_oku on public.kooperatif_sefer for select to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id) or exists (select 1 from public.kooperatif_rota r
         where r.id = rota_id and r.calisan_id is not null and r.calisan_id = public._koop_calisan_id(r.kooperatif_id)));

-- Üye Çalışanlar sayfasından başka toplayıcıya atanırsa rotasından çıkar (rota ile atama hep uyumlu kalsın).
-- Toplayıcı silinince (atama boşalınca) rota ve durakları kalır.
create or replace function public._koop_uye_rota_uyum() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.toplayici_id is not null and new.toplayici_id is distinct from old.toplayici_id then
    delete from public.kooperatif_rota_durak d using public.kooperatif_rota r
    where d.uye_id = new.id and r.id = d.rota_id and r.calisan_id is distinct from new.toplayici_id;
  end if;
  return new;
end $$;
revoke all on function public._koop_uye_rota_uyum() from public, anon, authenticated;
drop trigger if exists kooperatif_uyeleri_rota_uyum on public.kooperatif_uyeleri;
create trigger kooperatif_uyeleri_rota_uyum after update of toplayici_id on public.kooperatif_uyeleri
  for each row execute function public._koop_uye_rota_uyum();

-- Rotanın toplayıcısı geçerli mi (aynı kooperatifin aktif süt toplayıcısı)
create or replace function public._koop_rota_calisan_sart(p_koop uuid, p_calisan uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if p_calisan is not null and not exists (select 1 from public.kooperatif_yetkilileri
       where id = p_calisan and kooperatif_id = p_koop and aktif and rol = 'personel') then
    raise exception 'Rotanın toplayıcısı bu kooperatifin aktif süt toplayıcısı olmalı.' using errcode = 'P0002';
  end if;
end $$;
revoke all on function public._koop_rota_calisan_sart(uuid, uuid) from public, anon, authenticated;

-- ---------------- Yönetici: rota ekle / düzenle ----------------
create or replace function public.koop_rota_kaydet(p_koop uuid, p_id uuid, p_ad text, p_calisan uuid, p_vakit text, p_siklik text,
                                                   p_gunler smallint[], p_baslangic date, p_aktif boolean default true) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_eski uuid;
begin
  if not public.kooperatif_yonetici_mi(p_koop) then raise exception 'Rotaları yalnız kooperatif yöneticisi düzenler.' using errcode = '42501'; end if;
  if p_ad is null or length(btrim(p_ad)) = 0 then raise exception 'Rotaya bir ad verin.'; end if;
  if coalesce(p_vakit, 'gun') not in ('gun', 'sabah', 'aksam') then raise exception 'Vakit geçersiz.'; end if;
  if coalesce(p_siklik, 'her_gun') not in ('her_gun', 'iki_gunde', 'gunler', 'serbest') then raise exception 'Sıklık geçersiz.'; end if;
  if p_siklik = 'gunler' and coalesce(cardinality(p_gunler), 0) = 0 then raise exception 'En az bir gün seçin.'; end if;
  perform public._koop_rota_calisan_sart(p_koop, p_calisan);
  if p_id is null then
    insert into public.kooperatif_rota (kooperatif_id, ad, calisan_id, vakit, siklik, gunler, baslangic, aktif)
    values (p_koop, left(btrim(p_ad), 60), p_calisan, coalesce(p_vakit, 'gun'), coalesce(p_siklik, 'her_gun'),
            coalesce((select array_agg(distinct g order by g) from unnest(p_gunler) g), '{1,2,3,4,5,6,7}'), coalesce(p_baslangic, public._tr_bugun()), coalesce(p_aktif, true))
    returning id into v_id;
    return v_id;
  end if;
  select calisan_id into v_eski from public.kooperatif_rota where id = p_id and kooperatif_id = p_koop for update;
  if not found then raise exception 'Rota bulunamadı.'; end if;
  update public.kooperatif_rota set ad = left(btrim(p_ad), 60), calisan_id = p_calisan, vakit = coalesce(p_vakit, 'gun'), siklik = coalesce(p_siklik, 'her_gun'),
         gunler = coalesce((select array_agg(distinct g order by g) from unnest(p_gunler) g), gunler), baslangic = coalesce(p_baslangic, baslangic),
         aktif = coalesce(p_aktif, true)
   where id = p_id;
  -- toplayıcı değiştiyse rotanın üyeleri de yeni toplayıcıya geçer
  if p_calisan is distinct from v_eski then
    update public.kooperatif_uyeleri u set toplayici_id = p_calisan
      from public.kooperatif_rota_durak d where d.rota_id = p_id and u.id = d.uye_id and u.toplayici_id is distinct from p_calisan;
  end if;
  return p_id;
end $$;
revoke all on function public.koop_rota_kaydet(uuid, uuid, text, uuid, text, text, smallint[], date, boolean) from public, anon;
grant execute on function public.koop_rota_kaydet(uuid, uuid, text, uuid, text, text, smallint[], date, boolean) to authenticated;

-- Yönetici: rotayı siler (üyelerin toplayıcı ataması kalır; üyeler "rotasız" olur)
create or replace function public.koop_rota_sil(p_koop uuid, p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.kooperatif_yonetici_mi(p_koop) then raise exception 'Rotaları yalnız kooperatif yöneticisi düzenler.' using errcode = '42501'; end if;
  delete from public.kooperatif_rota where id = p_id and kooperatif_id = p_koop;
end $$;
revoke all on function public.koop_rota_sil(uuid, uuid) from public, anon;
grant execute on function public.koop_rota_sil(uuid, uuid) to authenticated;

-- Yönetici: rotanın durak listesini sırasıyla ayarlar. Listede olmayan eski duraklar rotadan çıkar (toplayıcıları kalır);
-- başka rotadaki üye bu rotaya taşınır. Üyelerin toplayıcısı rotanın toplayıcısı olur. Dönüş: durak sayısı.
create or replace function public.koop_rota_duraklar(p_koop uuid, p_rota uuid, p_uyeler uuid[]) returns integer
language plpgsql security definer set search_path = public as $$
declare v_calisan uuid; v_n integer;
begin
  if not public.kooperatif_yonetici_mi(p_koop) then raise exception 'Rotaları yalnız kooperatif yöneticisi düzenler.' using errcode = '42501'; end if;
  select calisan_id into v_calisan from public.kooperatif_rota where id = p_rota and kooperatif_id = p_koop for update;
  if not found then raise exception 'Rota bulunamadı.'; end if;
  if coalesce(cardinality(p_uyeler), 0) > 2000 then raise exception 'Geçersiz liste.'; end if;
  if exists (select 1 from unnest(coalesce(p_uyeler, '{}')) x where not exists (select 1 from public.kooperatif_uyeleri u where u.id = x and u.kooperatif_id = p_koop)) then
    raise exception 'Üye bulunamadı.';
  end if;
  delete from public.kooperatif_rota_durak where rota_id = p_rota and not (uye_id = any(coalesce(p_uyeler, '{}')));
  insert into public.kooperatif_rota_durak (uye_id, rota_id, kooperatif_id, sira)
  select x.uye, p_rota, p_koop, row_number() over (order by x.n)
    from (select distinct on (uye) uye, n from unnest(coalesce(p_uyeler, '{}')) with ordinality as t(uye, n) order by uye, n) x
  on conflict (uye_id) do update set rota_id = excluded.rota_id, sira = excluded.sira;
  get diagnostics v_n = row_count;
  -- üyelerin toplayıcısı rotanınki olur (rotanın toplayıcısı yoksa üyeler atanmamış olur)
  perform set_config('agrovia.toplu_atama', '1', true);
  update public.kooperatif_uyeleri set toplayici_id = v_calisan
   where kooperatif_id = p_koop and id = any(coalesce(p_uyeler, '{}')) and toplayici_id is distinct from v_calisan;
  perform set_config('agrovia.toplu_atama', '', true);
  if v_calisan is not null then update public.kooperatif_yetkilileri set atama = now() where id = v_calisan; end if;
  return v_n;
end $$;
revoke all on function public.koop_rota_duraklar(uuid, uuid, uuid[]) from public, anon;
grant execute on function public.koop_rota_duraklar(uuid, uuid, uuid[]) to authenticated;

-- ---------------- Toplayıcı: "Toplamaya başla" / "Bitir" (bugün, Türkiye saati) ----------------
create or replace function public.koop_sefer(p_koop uuid, p_rota uuid, p_basla boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_id uuid := public._koop_calisan_id(p_koop); r record;
begin
  if v_id is null then raise exception 'Bu kooperatifin çalışanı değilsiniz.' using errcode = '42501'; end if;
  select * into r from public.kooperatif_rota where id = p_rota and kooperatif_id = p_koop;
  if not found then raise exception 'Rota bulunamadı.'; end if;
  if r.calisan_id is distinct from v_id and not public.kooperatif_yonetici_mi(p_koop) then
    raise exception 'Bu rota size ait değil.' using errcode = '42501';
  end if;
  if p_basla then
    insert into public.kooperatif_sefer (kooperatif_id, rota_id, calisan_id, tarih) values (p_koop, p_rota, v_id, public._tr_bugun())
    on conflict (rota_id, tarih) do update set bitis = null;
  else
    update public.kooperatif_sefer set bitis = now() where rota_id = p_rota and tarih = public._tr_bugun() and bitis is null;
    if not found then
      insert into public.kooperatif_sefer (kooperatif_id, rota_id, calisan_id, tarih, bitis) values (p_koop, p_rota, v_id, public._tr_bugun(), now())
      on conflict (rota_id, tarih) do nothing;
    end if;
  end if;
end $$;
revoke all on function public.koop_sefer(uuid, uuid, boolean) from public, anon;
grant execute on function public.koop_sefer(uuid, uuid, boolean) to authenticated;

-- ---------------- Rotalar, duraklar ve seferler (tek çağrı) ----------------
-- Yönetici bütün rotaları, toplayıcı yalnız kendi rotalarını alır. p_bas: bu tarihten bugüne seferler.
create or replace function public.koop_rotalar(p_koop uuid, p_bas date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_yon boolean := public.kooperatif_yonetici_mi(p_koop); v_id uuid := public._koop_calisan_id(p_koop);
begin
  if v_id is null then raise exception 'Bu kooperatifin çalışanı değilsiniz.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'rotalar', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'ad', r.ad, 'calisan_id', r.calisan_id, 'vakit', r.vakit, 'siklik', r.siklik,
                              'gunler', to_jsonb(r.gunler), 'baslangic', r.baslangic, 'aktif', r.aktif,
                              'duraklar', coalesce((select jsonb_agg(d.uye_id order by d.sira) from public.kooperatif_rota_durak d where d.rota_id = r.id), '[]'::jsonb))
                            order by r.olusturma, r.ad)
                         from public.kooperatif_rota r where r.kooperatif_id = p_koop and (v_yon or r.calisan_id = v_id)), '[]'::jsonb),
    'seferler', coalesce((select jsonb_agg(jsonb_build_object('rota_id', s.rota_id, 'calisan_id', s.calisan_id, 'tarih', s.tarih, 'basla', s.basla, 'bitis', s.bitis) order by s.tarih, s.basla)
                          from public.kooperatif_sefer s join public.kooperatif_rota r on r.id = s.rota_id
                          where s.kooperatif_id = p_koop and s.tarih >= coalesce(p_bas, public._tr_bugun()) and (v_yon or r.calisan_id = v_id)), '[]'::jsonb));
end $$;
revoke all on function public.koop_rotalar(uuid, date) from public, anon;
grant execute on function public.koop_rotalar(uuid, date) to authenticated;

-- ---------------- Başlangıç rotaları (yalnız hiç rotası olmayan kooperatiflerde, bir kez) ----------------
do $$
declare c record; v_rota uuid;
begin
  for c in select y.id, y.kooperatif_id, coalesce(nullif(btrim(y.ad), ''), split_part(y.eposta, '@', 1), 'Toplayıcı') as ad
             from public.kooperatif_yetkilileri y
            where y.rol = 'personel'
              and exists (select 1 from public.kooperatif_uyeleri u where u.toplayici_id = y.id and u.aktif)
              and not exists (select 1 from public.kooperatif_rota r where r.kooperatif_id = y.kooperatif_id)
  loop
    insert into public.kooperatif_rota (kooperatif_id, ad, calisan_id) values (c.kooperatif_id, left(c.ad || ' rotası', 60), c.id) returning id into v_rota;
    insert into public.kooperatif_rota_durak (uye_id, rota_id, kooperatif_id, sira)
    select u.id, v_rota, c.kooperatif_id, row_number() over (order by coalesce(u.koy, ''), length(u.uye_no), u.uye_no)
      from public.kooperatif_uyeleri u where u.toplayici_id = c.id and u.aktif
    on conflict (uye_id) do nothing;
  end loop;
end $$;

-- ---------------- Canlı ekran ----------------
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['kooperatif_rota', 'kooperatif_rota_durak', 'kooperatif_sefer'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

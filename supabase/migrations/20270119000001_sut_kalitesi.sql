-- Agrovia 51. veritabanı dosyası (Sürüm 4.17) – süt kalitesi ve kalite primi (rakip/pazar raporu, madde 5).
-- 1) Kooperatif üyelerinin süt tahlil sonuçları: yağ (%), protein (%), somatik hücre (bin/ml), bakteri (bin kob/ml).
--    Bir üyenin aynı gün tek tahlili olur; ay içindeki tahlillerin ortalaması o ayın kalitesidir.
-- 2) Kooperatifin kalite prim/kesinti kuralları (yağ ve protein için referans + her 0,1 puan için ₺/kg; somatik hücre ve
--    bakteri için üç kademe). Prim tutarı uygulamada hesaplanır ve yönetici isterse cariye "düzeltme" olarak işlenir
--    (mevcut koop_cari_ekle ile; cari yapısı değişmez).
-- 3) Çiftçi, bağlı olduğu kooperatifin kendisi için girdiği tahlilleri ve kuralları okuyabilir (yalnız okuma).
-- Yalnız kooperatif YÖNETİCİSİ yazar ve okur; süt toplayıcı göremez (fiyat/tutar kuralı, Bölüm 43.5.10).
-- Tekrar çalıştırılabilir. 50. dosyadan sonra çalıştırılır.

create table if not exists public.kooperatif_sut_kalite (
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  uye_id uuid not null references public.kooperatif_uyeleri(id) on delete cascade,
  tarih date not null,
  yag numeric(4,2) check (yag is null or (yag > 0 and yag < 15)),
  protein numeric(4,2) check (protein is null or (protein > 0 and protein < 10)),
  shs integer check (shs is null or (shs >= 0 and shs < 100000)),
  bakteri integer check (bakteri is null or (bakteri >= 0 and bakteri < 1000000)),
  guncelleyen uuid default auth.uid(),
  guncelleme timestamptz not null default now(),
  primary key (uye_id, tarih),
  constraint kooperatif_sut_kalite_bos check (yag is not null or protein is not null or shs is not null or bakteri is not null)
);
create index if not exists kooperatif_sut_kalite_tarih on public.kooperatif_sut_kalite (kooperatif_id, tarih);

create or replace function public._koop_kalite_kontrol() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.kooperatif_uyeleri u where u.id = new.uye_id and u.kooperatif_id = new.kooperatif_id) then
    raise exception 'Üye bu kooperatife ait değil.' using errcode = '42501';
  end if;
  if new.tarih > public._tr_bugun() then raise exception 'İleri bir tarihe tahlil girilemez.' using errcode = '22023'; end if;
  if new.tarih < public._tr_bugun() - 400 then raise exception 'Bir yıldan eski tahlil girilemez.' using errcode = '22023'; end if;
  new.guncelleyen := auth.uid(); new.guncelleme := now();
  return new;
end $$;
revoke all on function public._koop_kalite_kontrol() from public, anon, authenticated;
drop trigger if exists kooperatif_sut_kalite_kontrol on public.kooperatif_sut_kalite;
create trigger kooperatif_sut_kalite_kontrol before insert or update on public.kooperatif_sut_kalite
  for each row execute function public._koop_kalite_kontrol();

alter table public.kooperatif_sut_kalite enable row level security;
revoke all on public.kooperatif_sut_kalite from anon, authenticated;
grant select, insert, update, delete on public.kooperatif_sut_kalite to authenticated;
drop policy if exists koop_kalite_hepsi on public.kooperatif_sut_kalite;
create policy koop_kalite_hepsi on public.kooperatif_sut_kalite for all to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id)) with check (public.kooperatif_yonetici_mi(kooperatif_id));

-- Kurallar: {"yagRef":3.6,"yagTL":0.1,"proteinRef":3.2,"proteinTL":0.15,
--            "shs":{"iyi":250,"iyiTL":0.2,"sinir":500,"kotuTL":0.5},"bakteri":{"iyi":50,"iyiTL":0.2,"sinir":100,"kotuTL":0.5}}
create table if not exists public.kooperatif_kalite_ayar (
  kooperatif_id uuid primary key references public.kooperatifler(id) on delete cascade,
  kurallar jsonb not null check (jsonb_typeof(kurallar) = 'object' and length(kurallar::text) < 2000),
  guncelleme timestamptz not null default now()
);
alter table public.kooperatif_kalite_ayar enable row level security;
revoke all on public.kooperatif_kalite_ayar from anon, authenticated;
grant select, insert, update, delete on public.kooperatif_kalite_ayar to authenticated;
drop policy if exists koop_kalite_ayar_hepsi on public.kooperatif_kalite_ayar;
create policy koop_kalite_ayar_hepsi on public.kooperatif_kalite_ayar for all to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id)) with check (public.kooperatif_yonetici_mi(kooperatif_id));

-- Çiftçi: kendi çiftliğine bağlı üyelik(ler)in tahlilleri ve kooperatifin kuralları
create or replace function public.ciftci_kooperatif_kalite(p_farm uuid, p_bas date)
returns table (uye_id uuid, tarih date, yag numeric, protein numeric, shs integer, bakteri integer, kurallar jsonb)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.farm_members m where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif) then
    raise exception 'Bu çiftliğe erişiminiz yok.' using errcode = '42501';
  end if;
  return query select q.uye_id, q.tarih, q.yag, q.protein, q.shs, q.bakteri, a.kurallar from public.kooperatif_sut_kalite q
    join public.kooperatif_uyeleri ku on ku.id = q.uye_id
    left join public.kooperatif_kalite_ayar a on a.kooperatif_id = q.kooperatif_id
    where ku.farm_id = p_farm and q.tarih >= greatest(p_bas, public._tr_bugun() - 400) order by q.tarih;
end $$;
revoke all on function public.ciftci_kooperatif_kalite(uuid, date) from public, anon;
grant execute on function public.ciftci_kooperatif_kalite(uuid, date) to authenticated;

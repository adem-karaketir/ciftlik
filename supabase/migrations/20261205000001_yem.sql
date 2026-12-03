-- Agrovia – yem alımı, cari bağlantısı, günlük rasyon tüketimi, rasyon kaydı
-- 1) Yem alımına torba sayısı ve torba fiyatı eklenir.
-- 2) Kooperatiften alınan yem, cariye kendiliğinden borç olarak yazılır; alım iptal edilirse ters kayıt düşülür.
-- 3) Her gün, rasyon × o gün o gruptaki hayvan sayısı kadar yem stoktan düşülür (yem_tuketim_isle).
-- 4) Bir grubun rasyonu tek seferde değiştirilir (rasyon_kaydet): eski rasyon bugün kapanır, yenisi bugün başlar.
-- Tekrar çalıştırılması güvenlidir.

alter table public.stock_movements add column if not exists torba_adet numeric(8,1);
alter table public.stock_movements add column if not exists torba_fiyat numeric(12,2);
alter table public.stock_movements add column if not exists aciklama text;

-- Bir hareket yalnız bir kez iptal edilebilir
create unique index if not exists stock_ters_tekil on public.stock_movements (ters_kayit_id) where ters_kayit_id is not null;

-- ---------- İptal (ters kayıt) doğrulaması ----------
-- İptal satırı asıl hareketin tam tersidir: miktar ve torba sayısı eksi, yem ve tür aynı.
create or replace function public.stok_ters_hazirla() returns trigger
language plpgsql security definer set search_path = public as $$
declare o public.stock_movements;
begin
  if new.ters_kayit_id is null then return new; end if;
  select * into o from public.stock_movements where id = new.ters_kayit_id;
  if not found or o.farm_id <> new.farm_id then raise exception 'İptal edilecek kayıt bulunamadı.'; end if;
  if o.ters_kayit_id is not null then raise exception 'İptal kaydı tekrar iptal edilemez.'; end if;
  if o.tur not in ('alim', 'duzeltme', 'fire', 'iade') then raise exception 'Otomatik tüketim kayıtları iptal edilemez; stok sayımı yapın.'; end if;
  new.feed_id := o.feed_id; new.tur := o.tur; new.kg := -o.kg;
  new.torba_adet := -o.torba_adet; new.torba_fiyat := o.torba_fiyat; new.birim_fiyat_kg := o.birim_fiyat_kg;
  new.tedarikci := o.tedarikci; new.is_demo := o.is_demo;
  return new;
end $$;
drop trigger if exists stock_movements_ters on public.stock_movements;
create trigger stock_movements_ters before insert on public.stock_movements for each row execute function public.stok_ters_hazirla();

-- ---------- Kooperatif yem alımı → cari ----------
create or replace function public.yem_alim_cari() returns trigger
language plpgsql security definer set search_path = public as $$
declare f public.feeds; l public.coop_ledger; v_tutar numeric;
begin
  if new.tur <> 'alim' then return new; end if;
  if new.ters_kayit_id is not null then
    -- İptal: asıl alımın cari satırı varsa ters kaydı yazılır
    select * into l from public.coop_ledger where kaynak_tablo = 'stock_movements' and kaynak_id = new.ters_kayit_id;
    if found then
      insert into public.coop_ledger (farm_id, tarih, tur, aciklama, miktar, birim, birim_fiyat, tutar, yem_urunu, kaynak_tablo, kaynak_id, ters_kayit_id, is_demo)
      values (new.farm_id, new.tarih, 'yem', 'İptal: ' || l.aciklama, -l.miktar, l.birim, l.birim_fiyat, -l.tutar, l.yem_urunu, 'stock_movements', new.id, l.id, l.is_demo);
    end if;
    return new;
  end if;
  if coalesce(new.tedarikci, '') <> 'Kooperatif' then return new; end if;
  select * into f from public.feeds where id = new.feed_id;
  v_tutar := coalesce(new.torba_adet * new.torba_fiyat, new.kg * new.birim_fiyat_kg);
  if v_tutar is null or v_tutar <= 0 then raise exception 'Kooperatiften alınan yemin fiyatını girin (cariye borç yazılacak).'; end if;
  insert into public.coop_ledger (farm_id, tarih, tur, aciklama, miktar, birim, birim_fiyat, tutar, yem_urunu, kaynak_tablo, kaynak_id, is_demo)
  values (new.farm_id, new.tarih, 'yem',
          'Yem alımı – ' || f.ad || case when new.torba_adet is not null then ' (' || trim(to_char(new.torba_adet, 'FM999990.0')) || ' torba)' else '' end,
          coalesce(new.torba_adet, new.kg), case when new.torba_adet is not null then 'torba' else 'kg' end,
          coalesce(new.torba_fiyat, new.birim_fiyat_kg), -round(v_tutar, 2), f.fiyat_urunu, 'stock_movements', new.id, new.is_demo)
  on conflict (kaynak_tablo, kaynak_id) where kaynak_id is not null do nothing;
  return new;
end $$;
drop trigger if exists stock_movements_cari on public.stock_movements;
create trigger stock_movements_cari after insert on public.stock_movements for each row execute function public.yem_alim_cari();

-- ---------- Günlük rasyon tüketimi ----------
-- Son işlenen günden dünün sonuna kadar (en çok 90 gün) her gün için:
-- o gün aktif olan grup rasyonu × o gün o gruptaki hayvan sayısı kadar 'tuketim' satırı yazar. Aynı gün iki kez yazılmaz.
-- Hayvanın grubu o güne göre hesaplanır: <6 ay Buzağı, <12 ay Dana, erkek Tosun, doğurmuşsa İnek
-- (son doğum/kuruya çıkarma olayına göre Sağmal/Kuru), değilse Düve.
create or replace function public.yem_tuketim_isle(p_farm uuid) returns integer
language plpgsql security definer set search_path = public as $$
declare v_son date := public.bugun_tr() - 1; v_bas date; n integer;
begin
  if not public.uye_mi(p_farm) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  select greatest(
           coalesce((select max(tarih) + 1 from public.stock_movements where farm_id = p_farm and tur = 'tuketim' and kaynak = 'rasyon'),
                    (select min(tarih) from public.stock_movements where farm_id = p_farm)),
           v_son - 89)
    into v_bas;
  if v_bas is null or v_bas > v_son then return 0; end if;

  with gun as (select g::date d from generate_series(v_bas, v_son, interval '1 day') g),
  hay as (
    select g.d,
      case
        when (g.d - a.dogum_tarihi) < 182.64 then 'Buzağı'
        when (g.d - a.dogum_tarihi) < 365.28 then 'Dana'
        when a.cinsiyet = 'E' then 'Tosun'
        when exists (select 1 from public.breeding_events b where b.animal_id = a.id and b.olay = 'dogum' and b.tarih <= g.d) then
          case (select b.olay from public.breeding_events b
                where b.animal_id = a.id and b.olay in ('dogum', 'kuruya_cikarma') and b.tarih <= g.d
                order by b.tarih desc, (b.olay = 'kuruya_cikarma') desc limit 1)
            when 'kuruya_cikarma' then 'Kuru İnek' else 'Sağmal İnek' end
        else 'Düve'
      end grup
    from gun g join public.animals a on a.farm_id = p_farm and a.dogum_tarihi <= g.d
      and (a.yasam = 'Aktif' or a.cikis_tarihi > g.d)
  ),
  sayi as (select d, grup, count(*) n from hay group by d, grup),
  tuk as (
    select s.d, ri.feed_id, sum(ri.kg_bas_gun * s.n) kg
    from sayi s
    join public.rations r on r.farm_id = p_farm and r.hedef = 'grup' and r.grup_adi = s.grup
      and r.baslangic <= s.d and (r.bitis is null or r.bitis > s.d)
    join public.ration_items ri on ri.ration_id = r.id
    group by s.d, ri.feed_id
  )
  insert into public.stock_movements (farm_id, feed_id, tarih, tur, kg, kaynak, is_demo)
  select p_farm, t.feed_id, t.d, 'tuketim', -round(t.kg, 1), 'rasyon', f.is_demo
  from tuk t join public.feeds f on f.id = t.feed_id
  where t.kg > 0
  on conflict (feed_id, tarih, kaynak) where tur = 'tuketim' and kaynak = 'rasyon' do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.yem_tuketim_isle(uuid) from public, anon;
grant execute on function public.yem_tuketim_isle(uuid) to authenticated;

-- ---------- Rasyon kaydı (tek seferde) ----------
-- p_kalemler: [{"feed_id": "...", "kg": 8.5}, ...]; boş dizi grubun rasyonunu kaldırır.
-- Bugün başlamış rasyon hiç uygulanmadığı için silinir; daha eskisi bugün kapanır.
create or replace function public.rasyon_kaydet(p_farm uuid, p_grup text, p_kalemler jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_bugun date := public.bugun_tr(); v_id uuid; k jsonb;
begin
  if not public.yonetici_mi(p_farm) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  if p_grup not in ('Sağmal İnek', 'Kuru İnek', 'Düve', 'Tosun', 'Dana', 'Buzağı') then raise exception 'Geçersiz grup.'; end if;
  delete from public.rations where farm_id = p_farm and hedef = 'grup' and grup_adi = p_grup and bitis is null and baslangic >= v_bugun;
  update public.rations set bitis = v_bugun where farm_id = p_farm and hedef = 'grup' and grup_adi = p_grup and bitis is null;
  if jsonb_array_length(coalesce(p_kalemler, '[]'::jsonb)) = 0 then return null; end if;
  insert into public.rations (farm_id, hedef, grup_adi, baslangic) values (p_farm, 'grup', p_grup, v_bugun) returning id into v_id;
  for k in select * from jsonb_array_elements(p_kalemler) loop
    if not exists (select 1 from public.feeds where id = (k->>'feed_id')::uuid and farm_id = p_farm) then raise exception 'Yem bulunamadı.'; end if;
    if (k->>'kg')::numeric > 0 then
      insert into public.ration_items (ration_id, feed_id, kg_bas_gun) values (v_id, (k->>'feed_id')::uuid, (k->>'kg')::numeric);
    end if;
  end loop;
  return v_id;
end $$;
revoke execute on function public.rasyon_kaydet(uuid, text, jsonb) from public, anon;
grant execute on function public.rasyon_kaydet(uuid, text, jsonb) to authenticated;

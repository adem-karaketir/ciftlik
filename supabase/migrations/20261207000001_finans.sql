-- Agrovia – kooperatif carisi: elle girilen hareketin iptali, ay kapatma ve yeniden açma
-- Tekrar çalıştırılması güvenlidir.

-- Bir hareket yalnız bir kez iptal edilebilir
create unique index if not exists coop_ters_tekil on public.coop_ledger (ters_kayit_id) where ters_kayit_id is not null;

-- ---------- Elle girilen hareketin iptali ----------
-- Uygulama yalnız "ters_kayit_id" gönderir; tutar, tür ve miktar asıl kayıttan alınıp ters çevrilir.
-- Teslimat ve yem alımından gelen kayıtlar buradan iptal edilmez (kendi ekranlarından iptal edilir).
create or replace function public.koop_ters_hazirla() returns trigger
language plpgsql security definer set search_path = public as $$
declare o public.coop_ledger;
begin
  if new.ters_kayit_id is null or new.kaynak_tablo is not null then return new; end if;
  select * into o from public.coop_ledger where id = new.ters_kayit_id;
  if not found or o.farm_id <> new.farm_id then raise exception 'İptal edilecek hareket bulunamadı.'; end if;
  if o.ters_kayit_id is not null then raise exception 'İptal kaydı tekrar iptal edilemez.'; end if;
  if o.kaynak_tablo is not null then raise exception 'Bu hareket süt teslimatından veya yem alımından geliyor; oradan iptal edin.'; end if;
  new.tur := o.tur; new.tutar := -o.tutar; new.miktar := -o.miktar; new.birim := o.birim; new.birim_fiyat := o.birim_fiyat;
  new.yem_urunu := o.yem_urunu; new.is_demo := o.is_demo;
  new.aciklama := 'İptal: ' || o.aciklama;
  return new;
end $$;
drop trigger if exists coop_ledger_ters on public.coop_ledger;
-- kapalı ay kontrolünden ÖNCE çalışsın diye adı alfabede önde: "coop_ledger_a_ters"
drop trigger if exists coop_ledger_a_ters on public.coop_ledger;
create trigger coop_ledger_a_ters before insert on public.coop_ledger for each row execute function public.koop_ters_hazirla();

-- ---------- Ay kapatma ----------
-- Biten bir ayı kapatır: karnedeki rakamlar kayda geçer, o aya artık hareket eklenemez.
create or replace function public.koop_ay_kapat(p_farm uuid, p_ay date) returns void
language plpgsql security definer set search_path = public as $$
declare v_ay date := date_trunc('month', p_ay)::date; k record;
begin
  if not public.yonetici_mi(p_farm) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  if v_ay >= date_trunc('month', public.bugun_tr())::date then raise exception 'Yalnız bitmiş aylar kapatılabilir.'; end if;
  select * into k from public.koop_karne(p_farm, v_ay);
  insert into public.coop_month_close (farm_id, ay, devreden, ay_net, para, kapanis, durum, kapatan, kapatma_zamani, gerekce)
  values (p_farm, v_ay, k.devreden + k.acilis, k.ay_net, k.para, k.ay_sonu, 'kapali', auth.uid(), now(), null)
  on conflict (farm_id, ay) do update set devreden = excluded.devreden, ay_net = excluded.ay_net, para = excluded.para, kapanis = excluded.kapanis,
    durum = 'kapali', kapatan = excluded.kapatan, kapatma_zamani = excluded.kapatma_zamani;
end $$;

-- Kapalı ayı gerekçe yazarak yeniden açar (yalnız işletme sahibi)
create or replace function public.koop_ay_ac(p_farm uuid, p_ay date, p_gerekce text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.sahip_mi(p_farm) then raise exception 'Kapalı ayı yalnız işletme sahibi açabilir.' using errcode = '42501'; end if;
  if length(trim(coalesce(p_gerekce, ''))) < 3 then raise exception 'Ayı neden açtığınızı kısaca yazın.'; end if;
  update public.coop_month_close set durum = 'yeniden_acik', gerekce = trim(p_gerekce)
  where farm_id = p_farm and ay = date_trunc('month', p_ay)::date and durum = 'kapali';
  if not found then raise exception 'Bu ay kapalı değil.'; end if;
end $$;

revoke execute on function public.koop_ay_kapat(uuid, date) from public, anon;
revoke execute on function public.koop_ay_ac(uuid, date, text) from public, anon;
grant execute on function public.koop_ay_kapat(uuid, date) to authenticated;
grant execute on function public.koop_ay_ac(uuid, date, text) to authenticated;

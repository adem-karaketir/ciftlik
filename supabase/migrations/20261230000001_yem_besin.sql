-- Sürüm 3.68 – Yem besin değerleri (etiket değerleri)
-- Yem kartına isteğe bağlı olarak etiketteki değerler girilir (yem hâlinde):
--   km = kuru madde %, hp = ham protein %, me = metabolik enerji kcal/kg
-- Boş bırakılırsa uygulama yem türüne göre tablo değerlerini kullanır.
-- Tekrar çalıştırılabilir.

alter table public.feeds add column if not exists besin jsonb;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'feeds_besin_kontrol') then
    alter table public.feeds add constraint feeds_besin_kontrol check (
      besin is null or (
        jsonb_typeof(besin) = 'object'
        and (besin->'km' is null or jsonb_typeof(besin->'km') = 'null' or ((besin->>'km')::numeric between 5 and 100))
        and (besin->'hp' is null or jsonb_typeof(besin->'hp') = 'null' or ((besin->>'hp')::numeric between 0 and 70))
        and (besin->'me' is null or jsonb_typeof(besin->'me') = 'null' or ((besin->>'me')::numeric between 0 and 4000))
      )
    );
  end if;
end $$;

comment on column public.feeds.besin is 'Etiketteki besin değerleri (yem hâlinde): km %, hp %, me kcal/kg. Sürüm 3.68';

-- Agrovia – işletme kurulumu: konum (ülke, il, ilçe, köy/mahalle, koordinat) ve kurulum durumu
-- Konum hava durumu için kullanılır. Yalnız işletme sahibi değiştirir (mevcut farms_guncelle kuralı).
-- Tekrar çalıştırılması güvenlidir.

alter table public.farms add column if not exists ulke text not null default 'Türkiye';
alter table public.farms add column if not exists mahalle text;
alter table public.farms add column if not exists enlem numeric(9,6) check (enlem between -90 and 90);
alter table public.farms add column if not exists boylam numeric(9,6) check (boylam between -180 and 180);
alter table public.farms add column if not exists kurulum_tamam boolean not null default false;

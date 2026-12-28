-- Agrovia 93. veritabanı dosyası – Çekirdek defteri (/cekirdek/): işletme sahibinin kişisel satış listesi, Agrovia özelliği değildir.
-- 28 Aralık 2026'da canlıda kuruldu. Hiçbir Agrovia tablosuna dokunmaz; tekrar çalıştırılabilir.
-- Erişim kuralı (cekirdek_sahip) tek hesabın kimliğine bağlıdır. Depo herkese açık olduğu için burada yazılmaz, canlıda elle kuruldu.
-- Kural yoksa tablo kapalıdır: kimse okuyamaz ve yazamaz.
create table if not exists public.cekirdek_kayitlar (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tur text not null check (tur in ('siparisler','cesitler')),
  id text not null,
  veri jsonb not null check (jsonb_typeof(veri) = 'object'),
  primary key (user_id, tur, id)
);
alter table public.cekirdek_kayitlar enable row level security;
revoke all on public.cekirdek_kayitlar from anon, authenticated;
grant select, insert, update, delete on public.cekirdek_kayitlar to authenticated;

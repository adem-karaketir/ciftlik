-- Agrovia 53. veritabanı dosyası (Sürüm 4.19) – WhatsApp destek hattı (rakip/pazar raporu, madde 7).
-- Platform yöneticisi destek numarasını Yönetim › Ayarlar'dan yazar; uygulama (giriş sayfası, yardım) ve tanıtım sitesi
-- destek_bilgisi() ile okur ve "WhatsApp'tan yazın" düğmesini gösterir. Numara boşsa düğme görünmez.
-- Numara uluslararası biçimde, yalnız rakamlarla tutulur (ör. 905321234567). Tekrar çalıştırılabilir. 52. dosyadan sonra.

create table if not exists public.platform_ayarlari (
  anahtar text primary key check (anahtar in ('whatsapp_destek', 'destek_saatleri')),
  deger text check (deger is null or length(deger) <= 120),
  guncelleme timestamptz not null default now()
);
alter table public.platform_ayarlari enable row level security;
revoke all on public.platform_ayarlari from anon, authenticated;

-- Herkese açık (giriş yapmadan da): yalnız destek bilgisi
create or replace function public.destek_bilgisi() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'whatsapp', (select deger from public.platform_ayarlari where anahtar = 'whatsapp_destek'),
    'saatler', (select deger from public.platform_ayarlari where anahtar = 'destek_saatleri'))
$$;
revoke all on function public.destek_bilgisi() from public;
grant execute on function public.destek_bilgisi() to anon, authenticated;

-- Yalnız platform yöneticisi yazar. Numara: rakamlar alınır; 0 ile başlayan 11 haneli (05xx) 90'lı biçime çevrilir.
create or replace function public.destek_ayarla(p_whatsapp text, p_saatler text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_no text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g'); v_saat text := nullif(left(trim(coalesce(p_saatler, '')), 120), '');
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu işlem yalnız platform yöneticisine açık.' using errcode = '42501'; end if;
  if v_no ~ '^0[0-9]{10}$' then v_no := '9' || v_no; end if;
  if v_no ~ '^5[0-9]{9}$' then v_no := '90' || v_no; end if;
  if v_no <> '' and v_no !~ '^[1-9][0-9]{9,14}$' then
    raise exception 'Numarayı ülke koduyla yazın (ör. 0532 123 45 67 veya +90 532 123 45 67).' using errcode = '22023';
  end if;
  insert into public.platform_ayarlari (anahtar, deger) values ('whatsapp_destek', nullif(v_no, '')), ('destek_saatleri', v_saat)
  on conflict (anahtar) do update set deger = excluded.deger, guncelleme = now();
  return public.destek_bilgisi();
end $$;
revoke all on function public.destek_ayarla(text, text) from public, anon;
grant execute on function public.destek_ayarla(text, text) to authenticated;

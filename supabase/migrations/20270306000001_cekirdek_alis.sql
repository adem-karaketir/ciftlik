-- Agrovia 94. veritabanı dosyası – Çekirdek defteri (/cekirdek/): alış ve gider kayıtları ('alislar'), IBAN bilgisi ('ayarlar').
-- Yalnız cekirdek_kayitlar tablosunun izinli tür listesini genişletir; kayıtlara ve Agrovia tablolarına dokunmaz. Tekrar çalıştırılabilir.
alter table public.cekirdek_kayitlar drop constraint if exists cekirdek_kayitlar_tur_check;
alter table public.cekirdek_kayitlar add constraint cekirdek_kayitlar_tur_check check (tur in ('siparisler','cesitler','alislar','ayarlar'));

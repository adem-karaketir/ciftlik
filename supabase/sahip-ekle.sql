-- İşletme sahibini örnek işletmeye bağlar.
-- ÖNCE: Supabase > Authentication > Users > "Add user" > "Send invitation" ile kendi e-postanızı davet edin.
-- SONRA: aşağıdaki e-postayı kendi adresinizle değiştirip çalıştırın.
insert into public.farm_members (farm_id, user_id, rol, ad_soyad)
select '0a000000-0000-4000-8000-000000000001', id, 'sahip', 'İşletme sahibi'
from auth.users where email = 'BURAYA-EPOSTANIZ@ornek.com'
on conflict (farm_id, user_id) do update set rol = 'sahip', aktif = true;

-- Kontrol: 1 satır görmelisiniz
select m.rol, u.email from public.farm_members m join auth.users u on u.id = m.user_id;

#!/usr/bin/env bash
# 84. dosya: iki işletme aynı kişiyi AYNI ANDA çıkarır. İkisi de "öbüründe var" sanıp hesabı açık bırakmamalı. Yalnız yerel, boş deneme veritabanında çalıştırılır.
set -u
PSQL="${PSQL:-psql -d agrovia_test}"; Q="$PSQL -qAt -v ON_ERROR_STOP=1"
A=a8410000-0000-4000-8000-00000000000a; B=a8410000-0000-4000-8000-00000000000b; SA=a8410000-0000-4000-8000-0000000000a1; SB=a8410000-0000-4000-8000-0000000000b1; O=a8410000-0000-4000-8000-0000000000c1
temizle() { $Q -c "set session_replication_role=replica; delete from public.farm_members where farm_id in ('$A','$B'); delete from public.farm_settings where farm_id in ('$A','$B'); delete from public.farms where id in ('$A','$B'); delete from auth.sessions where user_id='$O'; delete from auth.users where id in ('$SA','$SB','$O');" >/dev/null 2>&1; }
temizle; trap temizle EXIT
$Q >/dev/null <<S || exit 1
insert into auth.users(id,email,email_confirmed_at) values('$SA','uesa@t.test',now()),('$SB','uesb@t.test',now()),('$O','uesortak@personel.agrovia.invalid',now());
insert into auth.sessions(user_id) values('$O');
insert into public.farms(id,ad) values('$A','Eş A'),('$B','Eş B');
insert into public.farm_members(farm_id,user_id,rol) values('$A','$SA','sahip'),('$B','$SB','sahip'),('$A','$O','personel'),('$B','$O','personel');
S
hata=0; bak() { if [ "$2" = "$3" ]; then echo "✓ $1"; else echo "✗ $1 (beklenen $3, gelen $2)"; hata=1; fi; }
sil() { echo "begin; select set_config('request.jwt.claims','{\"sub\":\"$2\",\"role\":\"authenticated\"}',true), set_config('request.jwt.claim.sub','$2',true); set local role authenticated; select public.personel_sil('$1','$O'); $3 commit;"; }
sil $A $SA "select pg_sleep(1.5);" | $PSQL -qAt >/dev/null 2>&1 &
sleep 0.5; sil $B $SB "" | $PSQL -qAt >/dev/null 2>&1; wait
bak "İki işletme aynı anda çıkarınca üyelik kalmaz" "$($Q -c "select count(*) from public.farm_members where user_id='$O' and silindi is null")" 0
bak "Hesap sahipsiz açık kalmaz, oturum kapanır" "$($Q -c "select (banned_until is not null)::text||'/'||(select count(*) from auth.sessions where user_id='$O') from auth.users where id='$O'")" true/0
# KOOPDURUM: çiftlik ve kooperatif aynı kişiyi AYNI ANDA pasifleştirir; ardından aynı çiftlikte biri pasifleştirirken öbürü siler (kilitlenme olmamalı)
K=a8410000-0000-4000-8000-00000000000c; M=a8410000-0000-4000-8000-0000000000d1; O2=a8410000-0000-4000-8000-0000000000c2; Y=a8410000-0000-4000-8000-0000000000e2; Y1=a8410000-0000-4000-8000-0000000000e1
temizle2() { $Q -c "set session_replication_role=replica; delete from public.kooperatif_yetkilileri where kooperatif_id='$K'; delete from public.kooperatifler where id='$K'; delete from public.farm_members where user_id='$O2'; delete from auth.sessions where user_id='$O2'; delete from auth.users where id in ('$M','$O2');" >/dev/null 2>&1; temizle; }
trap temizle2 EXIT
$Q >/dev/null <<S || exit 1
insert into auth.users(id,email,email_confirmed_at) values('$M','uesm@t.test',now()),('$O2','uesiki@personel.agrovia.invalid',now());
insert into auth.sessions(user_id) values('$O2');
insert into public.kooperatifler(id,ad,aktif) values('$K','Eş Koop',true);
insert into public.kooperatif_yetkilileri(id,kooperatif_id,eposta,user_id,rol,aktif,ana,ad) values('$Y1','$K','uesm@t.test','$M','yonetici',true,true,'Müdür'),('$Y','$K','uesiki@personel.agrovia.invalid','$O2','personel',true,false,'Sütçü');
insert into public.farm_members(farm_id,user_id,rol) values('$A','$O2','personel');
S
kisi() { echo "begin; select set_config('request.jwt.claims','{\"sub\":\"$1\",\"role\":\"authenticated\"}',true), set_config('request.jwt.claim.sub','$1',true); set local role authenticated; $2 commit;"; }
h1=$(mktemp); h2=$(mktemp)
kisi $SA "select public.personel_durum('$A','$O2',false); select pg_sleep(1.2);" | $PSQL -qAt >"$h1" 2>&1 &
sleep 0.4; kisi $M "select public.koop_calisan_guncelle('$K','$Y','Sütçü',null,'personel',false);" | $PSQL -qAt >"$h2" 2>&1; wait
bak "Çiftlik ve kooperatif aynı anda pasifleştirince hesap ve oturum kapanır" "$($Q -c "select (banned_until is not null)::text||'/'||(select count(*) from auth.sessions where user_id='$O2')||'/'||(select aktif::text from public.farm_members where user_id='$O2')||'/'||(select aktif::text from public.kooperatif_yetkilileri where id='$Y') from auth.users where id='$O2'")/$(cat "$h1" "$h2" | grep -c ERROR)" true/0/false/false/0
kisi $SA "select 1 from public.farm_members where farm_id='$A' and user_id='$O2'; select public.personel_durum('$A','$O2',true); select pg_sleep(1);" | $PSQL -qAt >"$h1" 2>&1 &
sleep 0.3; kisi $SA "select public.personel_sil('$A','$O2');" | $PSQL -qAt >"$h2" 2>&1; wait
bak "Aynı çiftlikte durum değişikliği ile silme çakışınca kilitlenme olmaz, son işlem geçerlidir" "$($Q -c "select (silindi is not null)::text from public.farm_members where user_id='$O2'")/$(cat "$h1" "$h2" | grep -c ERROR)" true/0
rm -f "$h1" "$h2"
exit $hata

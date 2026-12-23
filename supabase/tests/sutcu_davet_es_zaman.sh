#!/usr/bin/env bash
# 80. dosya: aynı sütçü kodu AYNI ANDA iki telefondan. Yalnız yerel, boş deneme veritabanında çalıştırılır.
set -u
PSQL="${PSQL:-psql -d agrovia_test}"; Q="$PSQL -qAt -v ON_ERROR_STOP=1"
K=fa000000-0000-4000-8000-0000000000e1; U=00000000-0000-0000-0000-00000000fae1
temizle() { $Q -c "set session_replication_role=replica; delete from public.kooperatif_sutcu_davetleri where kooperatif_id='$K'; delete from public.kooperatif_yetkilileri where kooperatif_id='$K'; delete from public.kooperatifler where id='$K'; delete from public.user_profiles where kullanici_adi like 'es.sutcu%'; delete from auth.identities where user_id in (select id from auth.users where email like 'es.sutcu%'); delete from auth.users where id='$U' or email like 'es.sutcu%'; delete from public.sutcu_kod_denemeleri;" >/dev/null; }
temizle; trap temizle EXIT
$Q >/dev/null <<S || exit 1
insert into auth.users(id,email,email_confirmed_at) values('$U','sde@t.test',now());
insert into public.kooperatifler(id,ad) values('$K','Eş Davet'); insert into public.kooperatif_yetkilileri(kooperatif_id,eposta,rol,user_id) values('$K','sde@t.test','yonetici','$U');
S
kod=$( ( echo "begin; select set_config('request.jwt.claims','{\"sub\":\"$U\",\"role\":\"authenticated\",\"email\":\"sde@t.test\"}',true), set_config('request.jwt.claim.sub','$U',true); set local role authenticated;"
  echo "select 'KOD='||(public.koop_sutcu_davet_ver('$K','Eş Sütçü',null)->>'kod'); commit;" ) | $Q | sed -n 's/^KOD=//p')
hata=0; bak() { if [ "$2" = "$3" ]; then echo "✓ $1"; else echo "✗ $1 (beklenen $3, gelen $2)"; hata=1; fi; }
kullan() { echo "select coalesce(public.sutcu_davet_kullan('$kod','$1','kendisifrem7')->>'tamam','red');"; }
( echo "begin; set local role anon;"; kullan es.sutcu1; echo "select pg_sleep(1.5); commit;" ) | $PSQL -qAt >/dev/null 2>&1 &
sleep 0.5; r=$( ( echo "begin; set local role anon;"; kullan es.sutcu2; echo "commit;" ) | $PSQL -qAt 2>&1 | tail -1 ); wait
bak "Aynı kod aynı anda iki kez: ikincisi reddedilir" "$r" red
bak "Tek hesap açıldı" "$($Q -c "select count(*) from public.kooperatif_yetkilileri where kooperatif_id='$K' and rol='personel'")" 1
exit $hata

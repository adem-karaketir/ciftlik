#!/usr/bin/env bash
# Sürüm 4.92 (75. dosya): AYNI ANDA iki bağlantı. Yalnız yerel, boş deneme veritabanında çalıştırılır; veri yazar ve sonunda siler.
# Kullanım: PSQL="psql -h /tmp/agpg -U postgres -d t" bash supabase/tests/kayit_kaybi_es_zaman.sh
set -u
PSQL="${PSQL:-psql -d agrovia_test}"; Q="$PSQL -qAt -v ON_ERROR_STOP=1"
F=e1000000-0000-0000-0000-0000000000f1; U=00000000-0000-0000-0000-00000000e1f4; M=00000000-0000-0000-0000-00000000e1f2; A1=e3000000-0000-0000-0000-0000000000f1; A2=e3000000-0000-0000-0000-0000000000f2; K=e4000000-0000-0000-0000-0000000000f1; UY=e6000000-0000-0000-0000-0000000000f1
OTUR() { echo "select set_config('request.jwt.claims','{\"sub\":\"$1\",\"role\":\"authenticated\",\"email\":\"$2\"}',true), set_config('request.jwt.claim.sub','$1',true); set local role authenticated;"; }
temizle() { $Q -c "set session_replication_role=replica; delete from public.kooperatif_islem where kooperatif_id='$K'; delete from public.kooperatif_cari where kooperatif_id='$K'; delete from public.kooperatif_uyeleri where kooperatif_id='$K'; delete from public.kooperatif_yetkilileri where kooperatif_id='$K'; delete from public.kooperatifler where id='$K'; delete from public.cow_milk_records where farm_id='$F'; delete from public.milk_days where farm_id='$F'; delete from public.animals where farm_id='$F'; delete from public.farm_members where farm_id='$F'; delete from public.farms where id='$F'; delete from auth.users where id in ('$U','$M');" >/dev/null; }
temizle; trap temizle EXIT
$Q >/dev/null <<S || exit 1
insert into auth.users(id,email,email_confirmed_at) values('$U','es@t.test',now()),('$M','esm@t.test',now());
insert into public.farms(id,ad) values('$F','Eş zaman'); insert into public.farm_members(farm_id,user_id,rol) values('$F','$U','sahip');
insert into public.animals(id,farm_id,kupe,cinsiyet,dogum_tarihi) values('$A1','$F','TRE1','D','2022-01-01'),('$A2','$F','TRE2','D','2022-01-01');
insert into public.kooperatifler(id,ad) values('$K','Eş K'); insert into public.kooperatif_yetkilileri(kooperatif_id,eposta,rol) values('$K','esm@t.test','yonetici');
insert into public.kooperatif_uyeleri(id,kooperatif_id,uye_no,ad) values('$UY','$K','1','Üye');
S
hata=0; bak() { if [ "$2" = "$3" ]; then echo "✓ $1"; else echo "✗ $1 (beklenen $3, gelen $2)"; hata=1; fi; }
sut() { echo "select public.inek_sut_kaydet_surumlu('$F',current_date-$4,'sabah','[{\"animal_id\":\"$1\",\"litre\":$2,\"ilacli\":false}]',0,0,0,false,null,$3);"; }
# 1) İki telefon aynı boş güne aynı anda: biri yazar, öteki PT409 alır ve sıfır iz bırakır
( echo "begin;"; OTUR $U es@t.test; sut $A1 10 0 1; echo "select pg_sleep(1.5); commit;" ) | $PSQL -qAt >/dev/null 2>&1 &
sleep 0.5; r=$( ( echo "\\set VERBOSITY verbose"; echo "begin;"; OTUR $U es@t.test; sut $A2 14 0 1; echo "commit;" ) | $PSQL -qAt 2>&1 | grep -o PT409 | head -1 ); wait
bak "Aynı anda iki sağım: ikincisi PT409 alır" "$r" PT409
bak "Reddedilen telefonun ölçümü yazılmadı" "$($Q -c "select count(*) from public.cow_milk_records where farm_id='$F'")" 1
# 2) Günlük toplamı doğrudan ekleyen telefon ile sağım kaydı aynı boş günde
( echo "begin;"; OTUR $U es@t.test; echo "insert into public.milk_days(farm_id,tarih,aksam_l,toplam_l) values('$F',current_date-2,80,80); select pg_sleep(1.5); commit;" ) | $PSQL -qAt >/dev/null 2>&1 &
sleep 0.5; r=$( ( echo "\\set VERBOSITY verbose"; echo "begin;"; OTUR $U es@t.test; sut $A1 10 0 2; echo "commit;" ) | $PSQL -qAt 2>&1 | grep -o PT409 | head -1 ); wait
bak "Günlük toplam ile sağım aynı anda: sağım PT409 alır" "$r" PT409
bak "Akşam sütü yerinde" "$($Q -c "select aksam_l::int||'/'||toplam_l::int||'/'||version from public.milk_days where farm_id='$F' and tarih=current_date-2")" 80/80/1
# 3) Aynı ödeme aynı numarayla aynı anda iki kez
ode() { echo "select public.koop_cari_ekle_tek('$K','odeme',public._tr_bugun(),'Es','[{\"uye_id\":\"$UY\",\"tutar\":500}]','e5000000-0000-4000-8000-0000000000f1');"; }
( echo "begin;"; OTUR $M esm@t.test; ode; echo "select pg_sleep(1.5); commit;" ) | $PSQL -qAt >/dev/null 2>&1 &
sleep 0.5; r=$( ( echo "begin;"; OTUR $M esm@t.test; ode; echo "commit;" ) | $PSQL -qAt 2>&1 | tail -1 ); wait
bak "Aynı ödeme aynı anda iki kez: ikisi de 1 döner" "$r" 1
bak "Defterde tek ödeme" "$($Q -c "select count(*) from public.kooperatif_cari where kooperatif_id='$K'")" 1
# 4) Sürüm 4.93 (76. dosya): ödeme sürerken "yazıldı mı?" sorulursa bitmesi beklenir ve "yazıldı" (1) döner
no4=e5000000-0000-4000-8000-0000000000f4; sor() { echo "select coalesce(public.koop_islem_kapat('$K','$1')::text,'yok');"; }
( echo "begin;"; OTUR $M esm@t.test; ode | sed "s/e5000000-0000-4000-8000-0000000000f1/$no4/"; echo "select pg_sleep(1.5); commit;" ) | $PSQL -qAt >/dev/null 2>&1 &
sleep 0.5; r=$( ( echo "begin;"; OTUR $M esm@t.test; sor $no4; echo "commit;" ) | $PSQL -qAt 2>&1 | tail -1 ); wait
bak "Süren ödeme sorulunca sonucu beklenir" "$r" 1
# 5) Önce soru numarayı kapatıyor, geciken ödeme onu bekleyip 22023 alıyor
no5=e5000000-0000-4000-8000-0000000000f5
( echo "begin;"; OTUR $M esm@t.test; sor $no5; echo "select pg_sleep(1.5); commit;" ) | $PSQL -qAt >/dev/null 2>&1 &
sleep 0.5; r=$( ( echo "\\set VERBOSITY verbose"; echo "begin;"; OTUR $M esm@t.test; ode | sed "s/e5000000-0000-4000-8000-0000000000f1/$no5/"; echo "commit;" ) | $PSQL -qAt 2>&1 | grep -o 22023 | head -1 ); wait
bak "Kapanan numarayla geciken ödeme yazamaz" "$r" 22023
bak "Defterde iki ödeme" "$($Q -c "select count(*) from public.kooperatif_cari where kooperatif_id='$K'")" 2
# 6) Sürüm 4.97 (78. dosya): iki sekme aynı belirsiz ödemeyi aynı anda sorar; ikisi de aynı halef numarasını alır ve onunla gönderir
no6=e5000000-0000-4000-8000-0000000000f6; son() { echo "select public.koop_islem_sonuc('$K','$no6')->>'halef';"; }
c6=$(mktemp); ( echo "begin;"; OTUR $M esm@t.test; son; echo "select pg_sleep(1.5); commit;" ) | $PSQL -qAt >"$c6" 2>&1 &
sleep 0.5; h2=$( ( echo "begin;"; OTUR $M esm@t.test; son; echo "commit;" ) | $PSQL -qAt 2>&1 | grep -E '^[0-9a-f-]{36}$' | tail -1 ); wait; h1=$(grep -E '^[0-9a-f-]{36}$' "$c6" | tail -1); rm -f "$c6"
bak "İki sekme aynı halef numarasını alır" "$h2" "${h1:-boş}"
( echo "begin;"; OTUR $M esm@t.test; ode | sed "s/e5000000-0000-4000-8000-0000000000f1/$h1/"; echo "select pg_sleep(1.5); commit;" ) | $PSQL -qAt >/dev/null 2>&1 &
sleep 0.5; r=$( ( echo "begin;"; OTUR $M esm@t.test; ode | sed "s/e5000000-0000-4000-8000-0000000000f1/$h2/"; echo "commit;" ) | $PSQL -qAt 2>&1 | tail -1 ); wait
bak "İki sekmenin yeniden gönderimi: ikisi de 1 döner" "$r" 1
bak "Defterde yalnız bir ödeme daha" "$($Q -c "select count(*) from public.kooperatif_cari where kooperatif_id='$K'")" 3
# 7) Sürüm 5.2 (82. dosya): iki sekme İLK KEZ, iki AYRI numarayla, aynı anda aynı ödemeyi gönderir (tarayıcı kilidi olmasa da)
tekil() { echo "select public.koop_cari_ekle_tekil('$K','odeme',public._tr_bugun(),'Es iki','[{\"uye_id\":\"$UY\",\"tutar\":500}]','e5000000-0000-4000-8000-0000000000$1','{}')->>'durum';"; }
( echo "begin;"; OTUR $M esm@t.test; tekil a1; echo "select pg_sleep(1.5); commit;" ) | $PSQL -qAt >/dev/null 2>&1 &
sleep 0.5; r=$( ( echo "begin;"; OTUR $M esm@t.test; tekil a2; echo "commit;" ) | $PSQL -qAt 2>&1 | tail -1 ); wait
bak "İki ayrı numaralı aynı ödeme aynı anda: ikincisi yazılmaz, sorulur" "$r" benzer
bak "Defterde tek ödeme, -500" "$($Q -c "select count(*)||'/'||sum(tutar)::int from public.kooperatif_cari where kooperatif_id='$K' and aciklama='Es iki'")" 1/-500
# 8) Biri günü, biri ilaçlı ölçümü aynı anda yazar; hangisi önce biterse bitsin gün ölçümün altında kalmaz
gunl() { echo "insert into public.milk_days(farm_id,tarih,sabah_l,toplam_l) values('$F',current_date-$1,10,10) on conflict (farm_id,tarih) do update set toplam_l=10, ilacli_l=0;"; }
olc() { echo "insert into public.cow_milk_records(farm_id,animal_id,tarih,sagim,litre,ilacli) values('$F','$A1',current_date-$1,'sabah',4,true);"; }
son82() { $Q -c "select ilacli_l::int||'/'||satisa_ayrilan_l::int from public.milk_days where farm_id='$F' and tarih=current_date-$1"; }
g=3; for ikili in "gunl olc" "olc gunl"; do for onceden in "" var; do set -- $ikili
  [ -z "$onceden" ] || gunl $g | $Q >/dev/null
  ( echo "begin;"; OTUR $U es@t.test; $1 $g; echo "select pg_sleep(1.2); commit;" ) | $PSQL -qAt >/dev/null 2>&1 &
  sleep 0.4; r=$( ( echo "begin;"; OTUR $U es@t.test; $2 $g; echo "select pg_sleep(0.2); commit;" ) | $PSQL -qAt 2>&1 | grep -ciE 'error|hata' ); wait
  bak "Aynı anda $1 + $2${onceden:+ (gün önceden var)}: hatasız, 4 ilaçlı / 6 satılabilir" "$r $(son82 $g)" "0 4/6"; g=$((g + 1)); done; done
# 9) Sürüm 5.3: iki toplu ölçüm aynı günleri TERS sırada yazar. Üçüncü bağlantı ilk günün kilidini kısa süre tutar ki ikisi de işlem sonunda buluşsun;
# 5.2'de biri "deadlock detected" (40P01) ile geri alınıyordu. Günler tek komutta da, ayrı komutlarda da ters gelse sonuç aynıdır
toplu() { echo "insert into public.cow_milk_records(farm_id,animal_id,tarih,sagim,litre,ilacli) values('$F','$1',current_date-$2,'sabah',2,true),('$F','$1',current_date-$3,'sabah',2,true);"; }
ayri() { for x in $2 $3; do echo "insert into public.cow_milk_records(farm_id,animal_id,tarih,sagim,litre,ilacli) values('$F','$1',current_date-$x,'sabah',2,true);"; done; }
g=20; for tur in toplu ayri toplu ayri; do a=$g; b=$((g + 1)); for x in $a $b; do gunl $x | $Q >/dev/null; done
  echo "begin; select pg_advisory_xact_lock(hashtextextended('$F|'||(current_date-$b),82)); select pg_sleep(1.4); commit;" | $PSQL -qAt >/dev/null 2>&1 &
  sleep 0.2; c1=$(mktemp); ( echo "\\set VERBOSITY verbose"; echo "begin;"; OTUR $U es@t.test; $tur $A1 $b $a; echo "select pg_sleep(0.3); commit;" ) | $PSQL -qAt >"$c1" 2>&1 &
  sleep 0.2; r=$( ( echo "\\set VERBOSITY verbose"; echo "begin;"; OTUR $U es@t.test; $tur $A2 $a $b; echo "select pg_sleep(0.3); commit;" ) | $PSQL -qAt 2>&1; cat "$c1" ); wait; r=$( (echo "$r"; cat "$c1") | grep -cE 'ERROR|40P01' ); rm -f "$c1"
  bak "Ters gün sırası ($tur): kilitlenme yok, iki gün de 4 ilaçlı / 6 satılabilir" "$r $(son82 $a) $(son82 $b)" "0 4/6 4/6"; g=$((g + 2)); done
exit $hata

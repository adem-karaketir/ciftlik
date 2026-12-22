#!/bin/bash
# Agrovia AI – aynı anda 12 istek, 5 hak: tam 5 tanesi geçmeli. YALNIZ yerel test veritabanında çalıştırılır (kayıt ekler ve siler).
# Kullanım: PSQL="psql -h /tmp/... -d agrovia_test" bash supabase/tests/asistan_es_zaman.sh
set -e
: "${PSQL:?PSQL tanımlanmalı}"
U=00000000-0000-0000-0000-00000000a2; F=a2000000-0000-0000-0000-000000000001
$PSQL -qc "insert into auth.users(id,email) select ('$U'||lpad(i::text,2,'0'))::uuid,'es'||i||'@agrovia.test' from generate_series(1,12) i;
 insert into public.farms(id,ad) values('$F','Eş zaman'); insert into public.farm_members(farm_id,user_id,rol) select '$F',('$U'||lpad(i::text,2,'0'))::uuid,'personel' from generate_series(1,12) i;
 update public.ai_ayar set durum='acik',saglayici='taklit',kisi_sinir=10,isletme_sinir=5,genel_sinir=100;"
T=$(mktemp -d)
for i in $(seq -w 1 12); do $PSQL -qtA -c "set role service_role" -c "select 'R:'||(public.ai_sunucu_baslat('{\"sub\":\"$U$i\",\"role\":\"authenticated\"}','$F')->>'izin')" >"$T/$i" 2>&1 & done
wait
N=$(cat "$T"/* | grep -c 'R:true' || true)
# Servis kotası: 12 bekleyen soru aynı anda yer ayırır, 4 çağrılık yer var
$PSQL -qc "delete from public.ai_kullanim where farm_id='$F'; delete from public.ai_servis_cagri; delete from public.ai_servis_durum;
 update public.ai_ayar set durum='acik',saglayici='groq',zdr_onay=now(),sinir_onay=now(),servis_dk_istek=10,servis_gun_istek=100,servis_dk_parca=4000,servis_gun_parca=100000;
 insert into public.ai_kullanim(id,user_id,farm_id) select ('$U'||lpad(i::text,2,'0'))::uuid,('$U'||lpad(i::text,2,'0'))::uuid,'$F' from generate_series(1,12) i;"
for i in $(seq -w 1 12); do $PSQL -qtA -c "set role service_role" -c "select 'R:'||(public.ai_servis_ayir('$U$i',1000,'{\"sub\":\"$U$i\",\"role\":\"authenticated\"}')->>'izin')" >"$T/s$i" 2>&1 & done
wait
M=$(cat "$T"/s* | grep -c 'R:true' || true)
$PSQL -qc "delete from public.farms where id='$F'; delete from auth.users where id::text like '$U%'; delete from public.ai_servis_cagri; update public.ai_ayar set durum='kapali',zdr_onay=null,sinir_onay=null,isletme_sinir=25,genel_sinir=45,servis_dk_istek=8,servis_gun_istek=90,servis_dk_parca=7000,servis_gun_parca=180000;"
rm -rf "$T"
[ "$N" = 5 ] && echo "Aynı anda 12 istek, 5 hak: 5 geçti – tamam" || { echo "HATA: $N istek geçti (5 olmalı)"; exit 1; }
[ "$M" = 4 ] && echo "Aynı anda 12 servis çağrısı, 4 çağrılık yer: 4 geçti – tamam" || { echo "HATA: $M çağrı geçti (4 olmalı)"; exit 1; }

#!/usr/bin/env bash
# Veritabanı sınaması (Sürüm 4.96): GEÇİCİ, boş bir PostgreSQL açar, bütün veritabanı dosyalarını kurar, bütün testleri çalıştırır ve kapatır.
# Canlı veritabanına bağlanmaz, bağlantı bilgisi istemez, uydurma veriyle çalışır. Her gönderimde kendiliğinden de çalışır (.github/workflows/test.yml).
# Kullanım: npm run veritabani     Başka sürüm için: PGBIN=/usr/lib/postgresql/17/bin npm run veritabani
set -uo pipefail
cd "$(dirname "$0")/../.."
PGBIN=${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}
[ -x "$PGBIN/initdb" ] || { echo "PostgreSQL bulunamadı (PGBIN=$PGBIN)"; exit 2; }
G=$(mktemp -d); chmod 755 "$G"; mkdir "$G/pg" "$G/c"
sunucu() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }   # PostgreSQL root olarak açılmaz
[ "$(id -u)" != 0 ] || chown postgres "$G/pg"
bitir() { sunucu "'$PGBIN/pg_ctl' -D '$G/pg/d' stop -m immediate" >/dev/null 2>&1; rm -rf "${G:?}"; }; trap bitir EXIT
sunucu "'$PGBIN/initdb' -D '$G/pg/d' -A trust -U postgres -E UTF8 --locale=C.UTF-8" >"$G/c/initdb" 2>&1 &&
  sunucu "'$PGBIN/pg_ctl' -D '$G/pg/d' -o '-k $G/pg -c listen_addresses= -c fsync=off -c synchronous_commit=off -c full_page_writes=off' -l '$G/pg/log' -w start" >>"$G/c/initdb" 2>&1 || { echo "✗ PostgreSQL açılamadı"; tail -5 "$G/c/initdb"; exit 1; }
# Dışarıdan gelen bağlantı ayarları yok sayılır: yalnız bu geçici sunucu kullanılır
unset PGHOSTADDR PGSERVICE PGSERVICEFILE PGPASSWORD PGPORT PGDATABASE PGOPTIONS DATABASE_URL
export PGHOST="$G/pg" PGUSER=postgres PGCLIENTENCODING=UTF8 LC_ALL=C.UTF-8
hata=0; Q="psql -X -q -At -v ON_ERROR_STOP=1"
kaldi() { hata=1; echo "✗ $1"; grep -m3 -E "ERROR|HATA|KALDI|✗" "$2" || tail -3 "$2"; }

# 1) Kurulum. İkinci veritabanında her dosya ÜST ÜSTE İKİ KEZ çalışır: dosyalar tekrar çalıştırılabilir olmalıdır.
kur() { # veritabanı, kaç kez
  local f k; for f in supabase/migrations/*.sql; do for ((k = 1; k <= $2; k++)); do
    [ $k = 1 ] || [[ $f != *_temel_sema.sql ]] || continue   # ilk kurulum dosyası yalnız boş veritabanı içindir
    # pg_cron ve pg_net eklentileri yerelde yoktur; yerlerine hazırlık dosyasındaki taklitleri kullanılır
    sed -E '/^create extension if not exists pg_(cron|net)( |;)/d' "$f" | $Q -d "$1" >/dev/null 2>"$G/c/$1" || { echo "HATA: ${f##*/} ($k. çalıştırma)" >>"$G/c/$1"; return 1; }; done; done; }
# Roller bütün sunucuda ortaktır; bu yüzden hazırlık sırayla, kurulum aynı anda yapılır
for d in kalip iki_kez; do $Q -d postgres -c "create database $d" && $Q -d $d -f supabase/tests/_yerel_supabase_taklidi.sql >/dev/null 2>"$G/c/$d" || { kaldi "hazırlık" "$G/c/$d"; exit 1; }; done
kur kalip 1 & a=$!; kur iki_kez 2 & b=$!
n=$(ls supabase/migrations/*.sql | wc -l)
if wait $a; then echo "✓ $n veritabanı dosyası sırayla kuruldu ($($Q -d kalip -c 'show server_version'))"; else kaldi "kurulum" "$G/c/kalip"; exit 1; fi
if wait $b; then echo "✓ her dosya üst üste iki kez çalıştırılabiliyor"; else kaldi "tekrar çalıştırma" "$G/c/iki_kez"; fi

# 2) Testler: her biri kurulu veritabanının kendi kopyasında, dördü aynı anda
bir_test() { local t=$1 d="t_$2" c="$G/c/$2"
  $Q -d "$d" -f "supabase/tests/$t.sql" >"$c" 2>&1 && ! grep -q KALDI "$c" && echo gecti >"$c.tamam"; }
i=0; for f in supabase/tests/*_testleri.sql; do i=$((i + 1)); $Q -d postgres -c "create database t_$i template kalip" || exit 1; done
i=0; for f in supabase/tests/*_testleri.sql; do i=$((i + 1)); t=${f##*/}; bir_test "${t%.sql}" $i & (( i % 4 )) || wait; done; wait
i=0; g=0; for f in supabase/tests/*_testleri.sql; do i=$((i + 1)); if [ -f "$G/c/$i.tamam" ]; then g=$((g + 1)); else kaldi "${f##*/}" "$G/c/$i"; fi; done
echo "$([ $g = $i ] && echo ✓ || echo ✗) test dosyaları: $g / $i geçti"

# 3) Aynı anda iki bağlantı isteyen testler
for f in supabase/tests/*_es_zaman.sh; do t=${f##*/}; d="e_${t%.sh}"; $Q -d postgres -c "create database $d template kalip"
  if PSQL="psql -X -d $d" bash "$f" >"$G/c/$d" 2>&1 && ! grep -q "✗" "$G/c/$d"; then echo "✓ $t"; else kaldi "$t" "$G/c/$d"; fi; done

# 4) Yedekten dönüş tatbikatı
if PATH="$PGBIN:$PATH" bash scripts/yedek/tatbikat.sh >"$G/c/yedek" 2>&1; then echo "✓ yedekten dönüş tatbikatı"; else kaldi "yedekten dönüş tatbikatı" "$G/c/yedek"; fi
echo "Süre $SECONDS sn"; exit $hata

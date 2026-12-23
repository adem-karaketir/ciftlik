#!/usr/bin/env bash
# Sürüm 5.2 – ikisekme.js, para çağrılarını taklit sunucu yerine GEÇİCİ ve boş bir gerçek PostgreSQL'e gönderir. Canlıya bağlanmaz.
# Önce Vite: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299
# Kullanım: PGBIN=/usr/lib/postgresql/17/bin bash tests/e2e/yardimci/ikisekme_pg.sh [ekran-görüntüsü-klasörü]
set -uo pipefail
cd "$(dirname "$0")/../../.."
PGBIN=${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}
G=$(mktemp -d); chmod 755 "$G"; mkdir "$G/pg"
sunucu() { if [ "$(id -u)" = 0 ]; then su postgres -c "$*"; else bash -c "$*"; fi; }
[ "$(id -u)" != 0 ] || chown postgres "$G/pg"
bitir() { sunucu "'$PGBIN/pg_ctl' -D '$G/pg/d' stop -m immediate" >/dev/null 2>&1; rm -rf "${G:?}"; }; trap bitir EXIT
sunucu "'$PGBIN/initdb' -D '$G/pg/d' -A trust -U postgres -E UTF8 --locale=C.UTF-8" >/dev/null 2>&1
sunucu "'$PGBIN/pg_ctl' -D '$G/pg/d' -o '-k $G/pg -c listen_addresses= -c fsync=off' -l '$G/pg/log' -w start" >/dev/null 2>&1 || { echo "✗ PostgreSQL açılamadı"; exit 1; }
unset PGHOSTADDR PGSERVICE PGSERVICEFILE PGPASSWORD PGPORT PGOPTIONS DATABASE_URL
export PGHOST="$G/pg" PGUSER=postgres PGDATABASE=postgres PGCLIENTENCODING=UTF8
psql -X -q -v ON_ERROR_STOP=1 -f supabase/tests/_yerel_supabase_taklidi.sql >/dev/null 2>&1 || { echo "✗ hazırlık"; exit 1; }
for f in supabase/migrations/*.sql; do sed -E '/^create extension if not exists pg_(cron|net)( |;)/d' "$f" | psql -X -q -v ON_ERROR_STOP=1 >/dev/null 2>"$G/hata" || { echo "✗ ${f##*/}"; head -3 "$G/hata"; exit 1; }; done
echo "$(ls supabase/migrations/*.sql | wc -l) dosya kuruldu"
mkdir "$G/t" && cp tests/e2e/ikisekme.js "$G/t/ikisekme.cjs" && cp -r tests/e2e/yardimci "$G/t/" # depo ESM olduğu için .cjs kopyası çalışır
PG_GERCEK=1 NODE_PATH="${NODE_PATH:-$PWD/node_modules}" node "$G/t/ikisekme.cjs" ${1:-}

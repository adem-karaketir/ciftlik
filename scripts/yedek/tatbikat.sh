#!/usr/bin/env bash
# Yedekten dönüş tatbikatı (Sürüm 4.95) – YALNIZ yerel PostgreSQL ve uydurma verilerle. Canlı veritabanına bağlanmaz, bağlantı bilgisi istemez.
# 1) Kaynak veritabanı bütün veritabanı dosyalarıyla kurulur, test dosyalarının uydurma kayıtlarıyla doldurulur.
# 2) Yedek alınır (kişiler + uygulama tabloları), boş bir veritabanına dönülür.
# 3) Satırlar, erişim kuralları, işlevler, tetikler ve kısıtlar karşılaştırılır; yetki testi DÖNÜLEN veritabanında çalıştırılır.
# Satır kısıtlarında yalnız parantez yazımı farklı olabildiği için parantezler karşılaştırılmaz.
# Kullanım: PGHOST=/tmp/agpg PGUSER=postgres bash scripts/yedek/tatbikat.sh   (yerel soket; süper kullanıcı)
set -euo pipefail
case "${PGHOST:-}" in /*) ;; *) echo "Güvenlik: PGHOST yerel soket klasörü olmalı (ör. /tmp/agpg)."; exit 2;; esac
KOK=$(cd "$(dirname "$0")/../.." && pwd); G=$(mktemp -d); trap 'rm -rf "${G:?}"' EXIT
K=yedek_kaynak H=yedek_hedef; Q="psql -X -q -At"; bas=$SECONDS
for d in $K $H; do $Q -d postgres -c "drop database if exists $d" -c "create database $d" 2>/dev/null; $Q -d $d -f "$KOK/supabase/tests/_yerel_supabase_taklidi.sql" >/dev/null 2>&1; done
for f in "$KOK"/supabase/migrations/*.sql; do $Q -d $K -f "$f" >/dev/null 2>>"$G/kurulum.txt" || true; done
for t in rls kooperatif_7; do sed 's/^rollback;$/commit;/' "$KOK/supabase/tests/${t}_testleri.sql" | $Q -d $K >"$G/$t.txt" 2>&1; ! grep -q "ERROR" "$G/$t.txt" || { echo "✗ $t doldurulamadı"; grep -m2 ERROR "$G/$t.txt"; exit 1; }; done

y=$SECONDS
pg_dump -d $K -n public -Fc -f "$G/uygulama.dump"
pg_dump -d $K -t auth.users --data-only -Fc -f "$G/kisiler.dump"
yedekSn=$((SECONDS - y)); d=$SECONDS
$Q -d $H -c "drop schema public cascade"
# kişiler önce: uygulama tabloları kişilere bağlıdır
pg_restore -d $H --disable-triggers --exit-on-error "$G/kisiler.dump"
pg_restore -d $H --exit-on-error "$G/uygulama.dump"
donusSn=$((SECONDS - d))

cat >"$G/say.sql" <<'S'
select format('select %L, count(*), md5(coalesce(string_agg(x::text, chr(10) order by x::text), '''')) from %I.%I x;', n.nspname || '.' || c.relname, n.nspname, c.relname)
from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and (n.nspname = 'public' or (n.nspname, c.relname) = ('auth', 'users')) order by 1 \gexec
S
cat >"$G/yapi.sql" <<'S'
select 'kural', tablename, policyname, cmd, roles::text, qual, with_check from pg_policies where schemaname = 'public' order by 1, 2, 3;
select 'işlev', p.oid::regprocedure, md5(pg_get_functiondef(p.oid)), (select string_agg(a::text, ',' order by a::text) from unnest(coalesce(proacl, acldefault('f', proowner))) a) from pg_proc p join pg_namespace n on n.oid = pronamespace where nspname = 'public' and prokind = 'f';
select 'tetik', n.nspname, c.relname, tgname, tgenabled, pg_get_triggerdef(t.oid) from pg_trigger t join pg_class c on c.oid = tgrelid join pg_namespace n on n.oid = relnamespace where not tgisinternal order by 2, 3, 4;
select 'tablo', c.relname, relkind, relrowsecurity, (select string_agg(a::text, ',' order by a::text) from unnest(coalesce(relacl, acldefault('r', relowner))) a), reloptions::text from pg_class c join pg_namespace n on n.oid = relnamespace where nspname = 'public' and relkind in ('r', 'v') order by 2;
select 'kısıt', conrelid::regclass, conname, translate(pg_get_constraintdef(oid), '()', '') from pg_constraint where connamespace = 'public'::regnamespace;
select 'dizin', indexname, indexdef from pg_indexes where schemaname = 'public' order by 2;
S
# Denetimin kendisini sınamak için: BOZ=1 ile dönülen veritabanı bilerek bozulur, tatbikat başarısız olmalıdır
[ -z "${BOZ:-}" ] || $Q -d $H -c "delete from public.price_entries where id = (select id from public.price_entries limit 1)" -c "alter table public.milk_days disable row level security" -c "grant execute on function public._koop_depo_stok(uuid) to anon"
hata=0
for v in $K $H; do $Q -d $v -f "$G/say.sql" >"$G/$v.say"; $Q -d $v -f "$G/yapi.sql" | LC_ALL=C sort >"$G/$v.yapi"; done
dolu=$(awk -F'|' '$2>0{t++;s+=$2}END{print t+0" dolu tablo, "s+0" satır"}' "$G/$K.say")
diff "$G/$K.say" "$G/$H.say" >"$G/f1" && echo "✓ Bütün satırlar aynı ($(wc -l <"$G/$K.say") tablo; $dolu)" || { hata=1; echo "✗ Satırlar farklı"; head -10 "$G/f1"; }
for t in kural işlev tetik tablo kısıt dizin; do
  diff <(grep "^$t|" "$G/$K.yapi") <(grep "^$t|" "$G/$H.yapi") >"$G/f2" && echo "✓ $t: $(grep -c "^$t|" "$G/$K.yapi") tanım aynı" || { hata=1; echo "✗ $t farklı"; head -10 "$G/f2" | cut -c1-300; }
done
$Q -d $H -f "$KOK/supabase/tests/yetki_matrisi_testleri.sql" >"$G/yetki.txt" 2>&1 || true
[ "$(grep -c 'GECTI' "$G/yetki.txt")" = 5 ] && echo "✓ Yetki testi dönülen veritabanında 5/5" || { hata=1; echo "✗ Yetki testi"; grep -m3 -E "ERROR|KALDI" "$G/yetki.txt"; }
echo "Yedek $yedekSn sn, dönüş $donusSn sn, toplam $((SECONDS - bas)) sn; yedek boyu $(du -ch "$G"/*.dump | tail -1 | cut -f1)"
for v in $K $H; do $Q -d postgres -c "drop database $v"; done
exit $hata

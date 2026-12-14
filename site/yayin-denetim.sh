#!/bin/sh
# Vercel "Ignored Build Step" (site/vercel.json → ignoreCommand).
# Çıkış 0: tanıtım sitesini etkileyen dosya değişmedi, yayın atlanır.
# Çıkış 1: yayın yapılır. Emin olunamayan her durumda 1 döner.
# İzlenen dosyalar site/izlenen-dosyalar.txt içinde; site/izlenen.test.ts listenin eksiksiz olduğunu denetler.
KOK=$(git rev-parse --show-toplevel 2>/dev/null) || exit 1
cd "$KOK" || exit 1
ONCEKI="${VERCEL_GIT_PREVIOUS_SHA:-}"
[ -n "$ONCEKI" ] || exit 1
git cat-file -e "$ONCEKI^{commit}" 2>/dev/null || exit 1
YOLLAR=$(grep -v '^\s*$' site/izlenen-dosyalar.txt) || exit 1
# shellcheck disable=SC2086
if git diff --quiet "$ONCEKI" HEAD -- $YOLLAR; then
  echo "Tanıtım sitesini etkileyen değişiklik yok, yayın atlandı."
  exit 0
fi
exit 1

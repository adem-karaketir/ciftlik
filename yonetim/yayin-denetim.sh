#!/bin/sh
# Vercel "Ignored Build Step": 0 = yönetim sitesini etkileyen değişiklik yok, yayın atlanır; 1 = yayın yapılır. Emin olunamazsa 1.
KOK=$(git rev-parse --show-toplevel 2>/dev/null) || exit 1
cd "$KOK" || exit 1
[ -n "${VERCEL_GIT_PREVIOUS_SHA:-}" ] || exit 1
git cat-file -e "$VERCEL_GIT_PREVIOUS_SHA^{commit}" 2>/dev/null || exit 1
git diff --quiet "$VERCEL_GIT_PREVIOUS_SHA" HEAD -- src yonetim vite.yonetim.config.ts package.json package-lock.json public/brand public/foto/giris-800.webp public/foto/giris-1280.webp && exit 0
exit 1

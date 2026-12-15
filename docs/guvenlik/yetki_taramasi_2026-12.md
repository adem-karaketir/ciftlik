# Veritabanı işlevleri yetki taraması – 15 Aralık 2026 (Sürüm 4.33)

**Amaç:** Giriş yapmış her kullanıcının (`authenticated`) çağırabildiği `SECURITY DEFINER` işlevlerin her birinin "çağıran kişinin bu kayıtta yetkisi var mı?" diye kontrol edip etmediğini görmek. Bu işlevler satır güvenliğini (RLS) aşar. Kontrol yapmayan bir işlev, başka bir işletmenin ya da kooperatifin verisini açabilir.

**Yöntem:** `scripts/guvenlik/yetki_tarama.py`, `supabase/migrations/` dosyalarını sırayla okur ve her işlevin **son** tanımını ve `grant` / `revoke` durumunu çıkarır. Ardından iki şey arar:

1. Gövdesinde hiçbir yetki kontrolü görünmeyen işlevler. Aranan kontroller: `auth.uid()`, `*_mi(…)`, `*_sart(…)`, `_sahip_ciftlik`, `farm_members`, `kooperatif_yetkilileri` ve benzerleri.
2. `p_farm` veya `p_koop` alıp bu parametreyi bir yetki işlevine vermeyen işlevler.

Bulunan her işlev elle okundu. Betik her zaman yeniden çalıştırılabilir:

```bash
python3 scripts/guvenlik/yetki_tarama.py
```

## Sonuç

- 193 işlevden **125'i** hem `SECURITY DEFINER` hem de `authenticated` tarafından çağrılabilir.
- **107'sinde** yetki kontrolü doğrudan görülüyor.
- Kontrolü görünmeyen **18 işlev** elle incelendi. **Hepsi güvenli**; düzeltme gerekmedi:

| İşlev | Neden güvenli |
|---|---|
| `_koop_fiyat_karne_trg`, `_koop_sut_karne_trg`, `_koop_tek_ciftlik`, `_koop_teslimat_cift`, `_koop_teslimat_koru`, `abonelik_deneme_ac`, `abonelik_hayvan_siniri`, `abonelik_yazma_kontrol`, `denetim_trg`, `farm_ayar_olustur`, `koop_ters_hazirla`, `soy_kontrol`, `stok_ters_hazirla` | `returns trigger`: PostgreSQL bu işlevlerin doğrudan (RPC ile) çağrılmasına izin vermez; yalnız tetikleyici olarak çalışırlar. |
| `destek_bilgisi()` | Yalnız herkese açık WhatsApp destek numarasını ve saatlerini döndürür. |
| `kullanici_eposta(text, text)` | Kullanıcı adıyla giriş için tasarlanmıştır. E-postayı yalnız şifre doğruysa verir. Kullanıcı adı, IP ve toplam deneme sınırı vardır. |
| `gorev_tamamla(uuid, text)` | 3 parametreli sürümü çağırır; kontrol (`uye_mi`, atanan kişi) oradadır. |
| `koop_yem_teslim(uuid)` | 2 parametreli sürümü çağırır; kontrol (`kooperatif_yonetici_mi` / atanan toplayıcı) oradadır. |
| `personel_sifre(uuid, uuid, text)` | `_personel_hedef` → `sahip_mi(p_farm)` ve hedefin o işletmenin personeli olması kontrol edilir. |

Parametre kontrolünde işaretlenen 9 işlev de incelendi:

- `koop_konum_ben`, `koop_konum_ekle`, `koop_konum_onay`, `koop_yem_gorevlerim`: `_koop_calisan_id(p_koop)` boş dönerse "çalışan değilsiniz" hatası verir.
- `platform_abonelik_guncelle`: `platform_yonetici_mi()` ister.
- `_koop_calisan_id`, `kooperatif_ciftcisi_mi`, `kooperatif_yetkili_mi`, `kooperatif_yonetici_mi`: yalnız çağıranın kendi durumunu söyleyen yardımcı işlevlerdir.

## Bu sürümde ayrıca

- Davet kodu artık `random()` ile değil, güvenli rastgele kaynakla (`gen_random_uuid`, eşit dağılımlı) üretiliyor ve 30 gün geçerli. Yeni işlevler `koop_davet_bilgi` ve `koop_davet_yenile` yönetici kontrolüyle eklendi (55. dosya: `20270123000001_davet_kodu_suresi.sql`).
- Canlı veritabanında, kaydedilmeden yapılan denemede 20.000 kodun hepsi doğru biçimde çıktı; ilk harfte 24 karakterin hepsi kullanıldı.

## Sınır

Tarama, bir kontrolün **var olduğunu** gösterir; kontrolün her durumda doğru kayda uygulandığını kanıtlamaz. Yeni bir işlev eklendiğinde betik yeniden çalıştırılmalı ve yeni çıkan işlevler elle okunmalıdır.

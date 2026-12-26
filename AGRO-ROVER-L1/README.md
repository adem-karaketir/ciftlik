# AGRO ROVER L1

Yabani otu tanıyan elektrikli tarım roveri. **Sürüm 0.13:** lazerin elektrik ve güvenlik hattı çizildi (`electronics/AGRO_ROVER_L1_lazer_semasi.pdf`, belge 14). **0.12, asıl amaç lazer:** satın alınabilir kapalı bir lazer modülü bulundu ve gövdenin içine yerleşti; altına ışık muhafazası çizildi (belge 03, `renders/png/14`). Güvenlik belgesi bulunamadığı için gerçek modül henüz çalıştırılamaz. **0.11:** elektronik kutusunun içi çizildi (`electronics/AGRO_ROVER_L1_elektronik_kutusu.pdf`, belge 12). **0.10:** gerçek batarya (Orbus 48 V 50 Ah) ve gerçek kaldırıcı (SLA019) çizime yerleşti; ayrıntı `documentation/11_SADE_ARAC.md`. **0.9:** ürün, fiyat ve bağlantı listesi (`bom/`, `documentation/13_URUN_FIYAT_LINK.md`). **0.8:** ilk aracın elektrik şeması eklendi (`electronics/`, `documentation/12_ELEKTRIK.md`). **0.7, sade ilk araç:** lidar, ön kamera, RTK, Jetson ve X-Y ünitesi ilk araçta yok; 50 Ah değiştirilebilir batarya, daha küçük dört park freni. Karar ve sayılar: `documentation/11_SADE_ARAC.md`.

- Önce okuyun: `documentation/10_IS_PLANI.md` (sonuç ve kararlar), ardından 01…14 ve `documentation/ARACLAR_VE_DURUM.md` (ne yapıldı, ne yapılmadı).
- Kurulum: `pip install cadquery`; analiz için `gmsh`, `calculix-ccx`; görüntü için `blender`.
- İş modeli: `business/AGRO_ROVER_L1_is_modeli.xlsx`. Teknik resimler: `drawings/`. Çizim: `python cad/agro_rover_l1.py` (sade), `--lazer` (lazerli, ana hedef), `--capa` (altında çapa), `--tam` (X-Y ve bütün sensörler).
- **Bu bir ön tasarımdır.** Üretimden önce yetkili bir makine mühendisi denetlemelidir. Lazer modülü yalnız dış kutusuyla çizilidir; belgesi ve uzman onayı olmadan çalıştırılmaz.
- Agrovia uygulamasının koduyla bağlantısı yoktur; yayına (Vercel) girmez.

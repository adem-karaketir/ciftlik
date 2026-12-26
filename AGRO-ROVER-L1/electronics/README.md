# electronics

- `AGRO_ROVER_L1_elektrik_semasi.pdf`: 8 sayfalık şema (0.16).
- `AGRO_ROVER_L1_elektronik_kutusu.pdf`: kutunun iç yerleşimi, delik planı, cihaz ve klemens listesi (4 sayfa, 0.15: filtreli fan). `kutu_yerlesimi.py` çizer ve denetler, sonuç `kutu_denetim_sonuc.md`; ölçüler `cad/elektronik_kutusu.py` ve `cad/elektronik_cekmece.py` içindedir.
- `sema.py`: şemayı çizer ve sınar (`pip install matplotlib`; `python electronics/sema.py`). `cizim.py` semboller, `devre_denetimi.py` kontak sınaması.
- `AGRO_ROVER_L1_lazer_semasi.pdf`: lazerin elektrik ve güvenlik hattı ve lazer kutusunun içi, 6 sayfa (0.14). `lazer_sema.py` çizer, `lazer_denetimi.py` ana devreyle birlikte sınar, sonuç `lazer_denetim_sonuc.md`. Açıklama: `documentation/14_LAZER_ELEKTRIK.md`.
- `denetim_sonuc.md`: son denetim. Açıklama: `documentation/12_ELEKTRIK.md`.

**Ön tasarımdır; yetkili elektrik mühendisi onaylamadan enerji verilmez.** Kontrol kartının devre kartı çizilmedi.

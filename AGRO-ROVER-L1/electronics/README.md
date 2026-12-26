# electronics

- `AGRO_ROVER_L1_elektrik_semasi.pdf`: 8 sayfalık şema (0.11).
- `AGRO_ROVER_L1_elektronik_kutusu.pdf`: kutunun iç yerleşimi, delik planı, cihaz ve klemens listesi (4 sayfa). `kutu_yerlesimi.py` çizer ve denetler, sonuç `kutu_denetim_sonuc.md`; ölçüler `cad/elektronik_kutusu.py` içindedir.
- `sema.py`: şemayı çizer ve sınar (`pip install matplotlib`; `python electronics/sema.py`). `cizim.py` semboller, `devre_denetimi.py` kontak sınaması.
- `denetim_sonuc.md`: son denetim. Açıklama: `documentation/12_ELEKTRIK.md`.

**Ön tasarımdır; yetkili elektrik mühendisi onaylamadan enerji verilmez.** Kontrol kartının devre kartı çizilmedi.

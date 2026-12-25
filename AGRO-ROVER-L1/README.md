# AGRO ROVER L1

Yabani otu tanıyan elektrikli tarım roveri. **Sürüm 0.6:** bacağın içi (zincir, dişli, rulman, kama, gergi) detaylandı; çapa ünitesi, 9 sayfalık teknik resim, rakip karşılaştırması, malzeme seçimi ve iş modeli eklendi.

- Önce okuyun: `documentation/10_IS_PLANI.md` (sonuç ve kararlar), ardından 01…09 ve `documentation/ARACLAR_VE_DURUM.md` (ne yapıldı, ne yapılmadı).
- Kurulum: `pip install cadquery`; analiz için `gmsh`, `calculix-ccx`; görüntü için `blender`.
- İş modeli: `business/AGRO_ROVER_L1_is_modeli.xlsx`. Teknik resimler: `drawings/`. Çapalı çizim: `python cad/agro_rover_l1.py --capa`.
- **Bu bir ön tasarımdır.** Üretimden önce yetkili bir makine mühendisi denetlemelidir. Lazer yoktur; X-Y ünitesinin ucunda LED işaret ışığı vardır.
- Agrovia uygulamasının koduyla bağlantısı yoktur; yayına (Vercel) girmez.

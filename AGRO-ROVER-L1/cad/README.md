# cad

Parametrik CAD. `parametreler.py` ölçüler, `agro_rover_l1.py` model (`python cad/agro_rover_l1.py [iz] [--kaldir] [--salin=6] [--zarf]`), `lazer_unite.py` lazer modülü ve muhafaza, `elektronik_cekmece.py` elektronik kutusunun kızağı, ön kapı ve fan (`--kapi=100 --cek=305` açık hâli çizer), `lazer_kutusu.py` lazerin güç ve güvenlik kutusu (`--lazer`), `xy_unite.py` X-Y ünitesi, `xy_kontrol.py` çarpışma denetimi, `fcstd_yap.py` FreeCAD dosyası. Çıktılar: `step/`, `stl/`, `dxf/`, `ozet_*.json` (ağırlık, zarf, çakışma).

`kablo_listesi.py`, `kablo_rota.py`, `kablo_yollari.py`, `kablo_denetim.py` (0.18): kablo uçları, yol arama, çizim ve çarpma denemesi; ayrıntı belge 15. Kablolar yalnız `--lazer` ile ve kapalı çekmecede çizilir; `--kablosuz` kapatır.

# Gerçek ürün STEP dosyaları: kaynak ve lisans

Dosyalar `cad/urun_hazirla.py` ile sadeleştirildi (iç parçalar atıldı, dış ölçü aynı). "Depoda yok" yazanlarda açık bir yayın lisansı bulunamadı veya dosya büyük; depo herkese açık olduğu için konmadı. Onların yerine kod aynı dış ölçüde basit kalıp çizer.

| Dosya | Ürün | Kaynak | Lisans | Depoda |
|---|---|---|---|---|
| `robstride_04` | RobStride 04 motor (gerçek marka) | [step.parts](https://github.com/earthtojake/step.parts); dış ölçüsü üreticinin [kendi dosyasıyla](https://github.com/RobStride/Product_Information) aynı | belirtilmemiş | Yok |
| `skf_6005` | SKF 6005 rulman (gerçek marka) | [Preally/ProjectBachelor](https://github.com/Preally/ProjectBachelor) `20693b9`, üçüncü kişi | belirtilmemiş | Yok |
| `oak_d_sr` | Luxonis OAK-D SR kamera (üreticinin dosyası) | [luxonis/depthai-hardware](https://github.com/luxonis/depthai-hardware) `0df22b2`, DM2080 | MIT | Yok (10 MB) |
| `oak_d_pro_w` | Luxonis OAK-D Pro W kamera (sade model) | [RoamView](https://github.com/RoamView-Technologies/roamview) `69035af`, üçüncü kişi | MIT | Var |
| `raspberry_pi_5` | Raspberry Pi 5 | step.parts | belirtilmemiş | Yok |
| `mgn12h_araba` | MGN12H ray arabası (standart ölçü, marka değil) | step.parts | belirtilmemiş | Yok |
| `mgn12_ray_100mm` | MGN12 ray (standart ölçü, marka değil) | [FreeCAD-library](https://github.com/FreeCAD/FreeCAD-library) `abe9eaf` | CC-BY 3.0 | Var |
| `nema17_40mm` | NEMA 17, 40 mm motor (standart ölçü) | FreeCAD-library `abe9eaf` | CC-BY 3.0 | Var |
| `acil_stop_*` | 22 mm mantar acil stop ve kutusu (genel) | FreeCAD-library `abe9eaf` | CC-BY 3.0 | Var |
| `fren_bfk458_12` | Kendrion INTORQ BFK458-12E fren, flanşlı ve elle açma kollu (üreticinin kendi STEP'i) | [Kendrion ürün sayfası](https://www.kendrion.com/en/productfinder/group/product/brakes/bfk458-12) | belirtilmemiş | Yok |
| `kaldirici_sla019` | SLA019 lineer kaldırıcı, 24 V, 150 mm, 1000 N (satıcının kendi STEP'i; delik arası kapalı 291 mm, 310×79×45 mm). **İndirildi, araca henüz takılmadı** | [Keskinler Elektronik ürün sayfası](https://keskinlerelektronik.com/sla019-24v-150mm-1000n-linear-actuator) | belirtilmemiş | Yok |
| `sigma_4040_2000mm` | 40×40 hafif sigma profil, 8 mm kanal (standart ölçü, marka değil) | step.parts `profile_4040l_i_slot8` | kaynağın genel lisansı MIT; parçada ayrı hak sahibi yazmıyor | Var |
| `sigma_2040_500mm` | 20×40 sigma profil, 6 mm kanal (standart ölçü) | step.parts `profile_2040_b_slot6` | aynı | Var |

Fren dosyasında kablo ucu kesildi, göbek 15 mm'den katalogdaki 25 mm'ye açıldı.

CC-BY dosyaları değiştirildi: ray istenen boya uzatılıp kesildi, acil stop iki parçaya ayrıldı. Yazarları FreeCAD-library geçmişindedir.

Not: depodaki toplam STEP ve FCStd dosyalarında ürünler basit kalıptır; yalnız MGN12H arabası step.parts modelinin kendisidir (standart ölçülü genel parça, dosyada ayrı bir hak sahibi belirtilmemiş).

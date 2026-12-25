# Araçlar ve gerçek durum

| Araç | Durum |
|---|---|
| CadQuery 2.8 (Python) | Kuruldu, **ana CAD kaynağı** |
| FreeCAD | Kuruldu; FCStd üretildi ve yeniden açılıp denetlendi (geçersiz şekil 0) |
| gmsh + CalculiX | Kuruldu, şase analizi çalıştırıldı |
| Blender 4.0 | Kuruldu, görüntüler CAD'den alındı |
| OpenSCAD | Kurulabilir, gerek olmadı |
| Zoo Text-to-CAD / KCL | Kurulu değil; ücretli servis, onay istenmeden kullanılmadı |
| ROS 2, Gazebo | Kurulu değil, denenmedi |

## Teslim durumu

| Bölüm | Durum |
|---|---|
| Gereksinimler, 3 konsept, ön boyutlandırma, varsayımlar | Tamam (0.1) |
| Parametrik CAD: 18 bileşenin tamamı ilk ayrıntıda | Tamam (0.1); zincir, rulman, cıvata, conta, kablo yok |
| Çakışma: iz 900/1400, modül kalkık (iki izde), salınım ±6° | Çalıştırıldı; iç içe geçen parça yalnız lastik salınım stoperidir (bilerek). **Ama iz 900'de kalkan modül ile motorlar arasında boşluk 0 mm**: boşluk kontrolü geçmedi |
| Şase analizi | Çalıştırıldı (statik) |
| STEP, STL, FCStd, 5 parçanın DXF'i | Tamam |
| Ölçülü PDF resimler, bacak/kiriş analizi, yorulma testi | **Yapılmadı** |
| CAD 0.1 güvenlik bulgularının giderilmesi (`safety/01`), elektrik şemaları, FMEA, BOM/Excel, yatırım analizi, yapay zekâ, ROS 2/URDF/Gazebo, Agrovia veritabanı tasarımı, sunum, 10 sunum görseli | **Yapılmadı** (sıradaki aşamalar) |

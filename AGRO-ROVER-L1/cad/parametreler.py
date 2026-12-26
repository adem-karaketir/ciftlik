"""AGRO ROVER L1 - tek parametre kaynagi (mm, kg). Hem hesaplar hem CAD buradan okur.
Eksenler: X = genislik, Y = uzunluk (on taraf -Y), Z = yukari, zemin z = 0."""
# --- iz ve tekerlek ---
IZ_MIN, IZ_MAX, IZ_ADIM = 900, 1400, 50     # tekerlek merkezleri arasi
IZ = 900                                     # modelin cizildigi konum
DINGIL = 836                                 # 0.4: genis motorla X-Y unitesi arasinda 25 mm kalsin diye 800'den buyutuldu
TEK_CAP, TEK_GEN, JANT_CAP = 400, 100, 203.2   # 4.00-8 traktor desenli el arabasi / capa makinesi tekeri (satici olculeri)
BIJON_DAIRE = 100                            # Knott 401716.001 jant (2.50Ax8, 4x100, orta delik 60, ET0, 275 kg)
FREN_FL, FREN_NM, FREN_W = 14, 46, 40        # 0.7: Kendrion INTORQ BFK458-12, tutma freni 46 Nm (calisma ayari 32 Nm), 40 W, 3,5 kg, mil 25
FREN_CAP, FREN_DAIRE = 150, 132              # flans capi ve 3 x M6 delik dairesi (katalog)
BAT_AH, BAT_KG = 50, 22                      # 0.10: Orbus 48 V 50 Ah (satici: 480 x 360 x 90 mm, 22 kg); ustune ikincisi konabilir
BAT_OLCU = (480, 360, 90)                    # yatik durur, uclari arkaya bakar
# --- bacak (kapali zincir kutusu) ---
BACAK_BOSLUK, BACAK_KAL = 10, 45             # lastik-bacak boslugu, kutu kalinligi
MOTOR_DY, MOTOR_Z = 129, 470                 # motor ekseni; 470: 70 baklali 08B zincir tam gelsin (eksen araligi 299,2 mm)
MOTOR_CAP, MOTOR_BOY = 120, 52.2             # RobStride 04 (icinde 9:1 reduktor)
MOTOR_NM, MOTOR_TEPE, MOTOR_DEV, ZINCIR = 40, 120, 200, 2   # surekli Nm (sogutucu levhayla), tepe Nm, bosta d/dk, zincir orani 15/30
# --- teleskopik kiris: yan yana iki dis profil, her bacak kendi kizaginda ---
KIRIS, KIRIS_ET, KIRIS_BOY = 60, 4, 640
KIZAK, KIZAK_ET = 50, 5                       # S355; pim delikleri dusulerek hesaplandi
PIM_CAP, PIM_X = 12, (170, 245)               # her kizakta iki M12 pim (kiris uzerindeki yerleri)
KIRIS_Z = 470                                # kirisin alti = sase alti aciklik
SALINIM = 6                                  # on dingil salinimi, +- derece
# --- ana sase ---
RAY, RAY_ET, RAY_BOY, RAY_X = 40, 3, 1160, 280
RAY_Z = 570
TRAVERS_Y = (-560, -265, 265, 560)
# --- modul yuvasi ---
MOD_X, MOD_Y, MOD_Z = 500, 460, 380          # kapali ticari modul zarfi (hedef)
MOD_ALT_IS, MOD_STROK = 40, 150          # strok 150: kalkinca miller ust kapaga degmez
# --- kaldirici: SLA019, 24 V, 150 mm, 1000 N (saticinin STEP'inden) ---
KLD_BOY, KLD_Y = 291.4, 50                   # kapali delik arasi; iki kaldirici (190,50) ve (-190,-50)
KLD_PIM = 12                                 # alt pimin plaka ustunden yuksekligi
# --- kutular ---
BAT = (520, 410, 205)                        # batarya kutusu dis olcu: iki batarya ust uste + arkada 38 mm fis boslugu
BAT_Y0, ARKA = 234, 650                      # kutunun on yuzu; govdenin arka yuzu (0.9'da 604)
ELK, ELK_Y0 = (520, 280, 170), -550          # elektronik kutusu dis olcu ve on yuzu (0.10'da derinlik 250)
ELK_Z = RAY_Z+RAY+3                          # 0.15: kutu kizakta, sigma profilin 3 mm ustunde
UST = 850                                    # govde ustu
BACAK_IC = lambda iz=IZ: iz/2 - TEK_GEN/2 - BACAK_BOSLUK - BACAK_KAL
# --- X-Y unitesi (kapali modul zarfinin yerine; ucunda LED isaret isigi, lazer yok) ---
XY_X, XY_Y = 185, (-107, 133)                # kafanin X siniri (+-) ve koprunun Y araligi
XY_KAFA_DY = -48                             # kafa merkezi, kopru ekseninin onunde
XY_Z_STROK = 77                              # aletin dusey kursu
XY_KAFA = (70, 10)                           # modelin cizildigi kopru/kafa konumu
# --- capa unitesi (--capa): iki sira, 45 cm sira arasi; bitki siralari x = +-SIRA/2 ---
CAPA_SIRA = 450                              # sira arasi
CAPA_KORUMA = 75                             # bitkinin her yaninda islenmeyen serit
CAPA_DERIN = 25                              # toprak icindeki derinlik
CAPA_AYAK = ((-90,130,1),(0,130,-1),(90,130,1),(-365,130,-1),(365,130,-1))   # x, bicak genisligi, on(-1)/arka(1) kiris
# --- insan guvenligi ---
TAMPON_BOS, TAMPON_KAL = 40, 150             # lastik-destek boslugu, sunger tampon derinligi
OTONOM_HIZ = 0.4                             # m/s; tampon bu hizda duracak kadar derin olmali

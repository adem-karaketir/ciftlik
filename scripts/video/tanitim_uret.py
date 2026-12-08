"""Agrovia tanıtım videosu – ücretsiz sürüm (yapay zekâ yok, kredi yok).

docs/video/tanitim_senaryosu.md'deki metinleri ekran yazısı olarak kullanır;
görseller public/foto (Pexels lisansı) ve public/brand/agrovia-logo.webp'dir.
Uygulama ekranı uydurulmaz: özellikler yalnız yazı/etiket olarak gösterilir.

Kullanım (depo kökünden):
    python3 scripts/video/tanitim_uret.py            # 16:9 tam sürüm (~55 sn)
    python3 scripts/video/tanitim_uret.py --kisa     # 9:16 kısa sürüm (~25 sn)
Gerekenler: Python 3 + Pillow, ffmpeg, Inter yazı tipi (yoksa DejaVu Sans).
"""
import argparse
import math
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FOTO = os.path.join(KOK, "public", "foto")
LOGO = os.path.join(KOK, "public", "brand", "agrovia-logo.webp")
CIKTI = os.path.join(KOK, "docs", "video", "cikti")
FPS = 25
GECIS = 0.7  # sahneler arası yumuşak geçiş (sn)

YESIL = (46, 107, 58)
KOYU = (14, 26, 16)
ACIK_YESIL = (127, 196, 66)
BEYAZ = (255, 255, 255)


def font(agirlik, boyut):
    adaylar = [
        f"/usr/share/fonts/opentype/inter/Inter-{agirlik}.otf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
        if agirlik in ("Bold", "SemiBold", "ExtraBold")
        else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for a in adaylar:
        if os.path.exists(a):
            return ImageFont.truetype(a, boyut)
    return ImageFont.load_default()


def kolay(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3 - 2 * x)


def gorunurluk(t, bas, son=None, sure=0.5):
    """bas anında belirip son anında kaybolan yazının saydamlığı (0..1)."""
    a = kolay((t - bas) / sure)
    if son is not None:
        a *= 1 - kolay((t - son) / sure)
    return a


class Cizer:
    def __init__(self, W, H):
        self.W, self.H = W, H
        self.k = min(W, H) / 1080  # ölçek
        self._foto = {}

    # --- yardımcılar ---
    def foto(self, ad):
        if ad not in self._foto:
            im = Image.open(os.path.join(FOTO, f"{ad}-1280.webp")).convert("RGB")
            # 1.15 kat büyük, ekranı kaplayacak şekilde
            hedef_w, hedef_h = int(self.W * 1.15), int(self.H * 1.15)
            o = max(hedef_w / im.width, hedef_h / im.height)
            im = im.resize((math.ceil(im.width * o), math.ceil(im.height * o)), Image.LANCZOS)
            sx, sy = (im.width - hedef_w) // 2, (im.height - hedef_h) // 2
            self._foto[ad] = im.crop((sx, sy, sx + hedef_w, sy + hedef_h))
        return self._foto[ad]

    def ken_burns(self, ad, p, yon=1, karart=0.35):
        """p: 0..1 sahne ilerlemesi. Yavaş yakınlaşma + hafif kayma."""
        im = self.foto(ad)
        olcek = 1.04 + 0.11 * (p if yon > 0 else 1 - p)
        w, h = self.W * 1.15 / olcek, self.H * 1.15 / olcek
        cx = im.width / 2 + (p - 0.5) * self.W * 0.04 * yon
        cy = im.height / 2
        kutu = (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
        kare = im.resize((self.W, self.H), Image.BILINEAR, box=kutu)
        # alt kısma koyu degrade (yazı okunurluğu)
        kat = Image.new("L", (1, 256))
        for y in range(256):
            kat.putpixel((0, y), int(255 * (karart * 0.4 + karart * 1.6 * (y / 255) ** 1.6)))
        kat = kat.resize((self.W, self.H))
        siyah = Image.new("RGB", (self.W, self.H), (5, 10, 6))
        return Image.composite(siyah, kare, kat)

    def duz(self, renk):
        return Image.new("RGB", (self.W, self.H), renk)

    def yazi(self, im, metin, y, boyut, alfa, agirlik="Bold", renk=BEYAZ, golge=True,
             genislik=0.84, kayma=True, hiza="orta"):
        if alfa <= 0:
            return
        f = font(agirlik, int(boyut * self.k))
        satirlar = self.sar(metin, f, self.W * genislik)
        satir_h = int(f.size * 1.28)
        katman = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(katman)
        dy = int((1 - alfa) * 18 * self.k) if kayma else 0
        toplam = satir_h * len(satirlar)
        y0 = int(y * self.H - toplam / 2) + dy
        for i, s in enumerate(satirlar):
            sw = d.textlength(s, font=f)
            x = (self.W - sw) / 2 if hiza == "orta" else self.W * (1 - genislik) / 2
            yy = y0 + i * satir_h
            if golge:
                d.text((x + 2 * self.k, yy + 3 * self.k), s, font=f, fill=(0, 0, 0, int(150 * alfa)))
            d.text((x, yy), s, font=f, fill=renk + (int(255 * alfa),))
        if golge:
            g = katman.filter(ImageFilter.GaussianBlur(1))
            katman = Image.alpha_composite(g, katman)
        im.paste(katman, (0, 0), katman)

    @staticmethod
    def sar(metin, f, maks):
        sonuc = []
        for parca in metin.split("\n"):
            satir = ""
            for k in parca.split(" "):
                dene = (satir + " " + k).strip()
                if f.getlength(dene) <= maks or not satir:
                    satir = dene
                else:
                    sonuc.append(satir)
                    satir = k
            sonuc.append(satir)
        return sonuc

    def etiket(self, im, metin, cx, cy, alfa, boyut=44, dolgu=YESIL, renk=BEYAZ):
        if alfa <= 0:
            return
        f = font("SemiBold", int(boyut * self.k))
        katman = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(katman)
        w = d.textlength(metin, font=f)
        px, py = 34 * self.k, 20 * self.k
        h = f.size
        dy = (1 - alfa) * 24 * self.k
        x0, y0 = cx - w / 2 - px, cy - h / 2 - py + dy
        d.rounded_rectangle((x0, y0, x0 + w + 2 * px, y0 + h + 2 * py), radius=h,
                            fill=dolgu + (int(235 * alfa),))
        d.text((cx - w / 2, y0 + py - h * 0.1), metin, font=f, fill=renk + (int(255 * alfa),))
        im.paste(katman, (0, 0), katman)


# ---------------------------------------------------------------- sahneler
# Her sahne: (süre sn, çizim fonksiyonu(c, t_yerel, süre) -> Image)

def s_safak(c, t, d):
    im = c.ken_burns("hava-sis", t / d, 1)
    c.yazi(im, "Yirmi beş yıldır her sabah bu saatte buradayım.", 0.78, 64,
           gorunurluk(t, 0.6))
    c.yazi(im, "Şenol · Agrovia'nın kurucusu · 25 yıllık çiftçi, Nevşehir", 0.89, 32,
           gorunurluk(t, 1.6), agirlik="Medium", renk=(220, 235, 220))
    return im


def s_ahir(c, t, d):
    im = c.ken_burns("sut", t / d, -1)
    c.yazi(im, "Hayvanı tanırım, toprağı bilirim.", 0.76, 64, gorunurluk(t, 0.5))
    c.yazi(im, "Ama hesap başka iş.", 0.86, 64, gorunurluk(t, 2.4), renk=(255, 224, 140))
    return im


def s_sorun(c, t, d):
    im = c.ken_burns("hava-gece", t / d, 1, karart=0.45)
    c.yazi(im, "Otuz hayvanın hangisi ne zaman tohumlandı?", 0.70, 60,
           gorunurluk(t, 0.5, 5.2))
    c.yazi(im, "Defter kayboldu mu, bir yıl gider.", 0.80, 60, gorunurluk(t, 2.2, 5.2))
    a = gorunurluk(t, 5.6)
    if a > 0:
        c.etiket(im, "Kızgınlık kaçtı = 21 gün kayıp", c.W / 2, c.H * 0.5, a, boyut=62,
                 dolgu=(176, 52, 40))
    return im


def s_donum(c, t, d):
    im = c.duz(KOYU)
    # sade çizim: defter -> telefon
    katman = Image.new("RGBA", im.size, (0, 0, 0, 0))
    dr = ImageDraw.Draw(katman)
    k = c.k
    cx, cy = c.W / 2, c.H * 0.36
    a1 = gorunurluk(t, 0.2)
    a2 = gorunurluk(t, 1.6)
    # defter
    dx = cx - 150 * k - a2 * 60 * k
    dr.rounded_rectangle((dx - 110 * k, cy - 140 * k, dx + 110 * k, cy + 140 * k), 14 * k,
                         fill=(196, 160, 110, int(255 * a1)))
    for i in range(6):
        yy = cy - 90 * k + i * 36 * k
        dr.line((dx - 70 * k, yy, dx + 80 * k, yy), fill=(120, 90, 55, int(255 * a1)), width=int(5 * k))
    dr.rectangle((dx - 110 * k, cy - 140 * k, dx - 88 * k, cy + 140 * k), fill=(150, 110, 70, int(255 * a1)))
    # ok
    dr.text((cx - 10 * k, cy - 50 * k), "→", font=font("Bold", int(90 * k)),
            fill=ACIK_YESIL + (int(255 * a2),), anchor="mm")
    # telefon (ekran içeriği yok)
    tx = cx + 170 * k + (1 - a2) * 40 * k
    dr.rounded_rectangle((tx - 80 * k, cy - 150 * k, tx + 80 * k, cy + 150 * k), 26 * k,
                         fill=(30, 40, 32, int(255 * a2)), outline=ACIK_YESIL + (int(255 * a2),),
                         width=int(6 * k))
    am = Image.open(LOGO).convert("RGB")
    am = am.crop((140, 20, 760, 360)).resize((int(130 * k), int(71 * k)))
    if a2 > 0:
        maske = Image.new("L", am.size, int(255 * a2))
        katman.paste(am, (int(tx - 65 * k), int(cy - 36 * k)), maske)
    im.paste(katman, (0, 0), katman)
    c.yazi(im, "Ben de dedim ki, bu defter cebime sığmalı.", 0.70, 60, gorunurluk(t, 1.0))
    c.yazi(im, "Agrovia'yı bu yüzden kurdum.", 0.81, 64, gorunurluk(t, 3.4), renk=ACIK_YESIL)
    return im


def s_ozellik(c, t, d):
    im = c.ken_burns("yem", t / d, -1, karart=0.6)
    c.yazi(im, "Sütü, tohumlamayı, yemi, kooperatif hesabını…\nhepsi tek yerde.", 0.24, 56,
           gorunurluk(t, 0.4))
    etiketler = ["Süt", "Üreme", "Yem", "Kooperatif"]
    dikey = c.H > c.W
    for i, e in enumerate(etiketler):
        a = gorunurluk(t, 1.6 + i * 0.6)
        if dikey:
            x, y = c.W / 2, c.H * (0.40 + i * 0.085)
        else:
            x, y = c.W * (0.2 + i * 0.2), c.H * 0.50
        c.etiket(im, e, x, y, a, boyut=50)
    c.yazi(im, "Unutursam o hatırlatıyor.", 0.80 if dikey else 0.74, 60, gorunurluk(t, 4.6),
           renk=(255, 224, 140))
    return im


def s_kapanis(c, t, d):
    im = c.ken_burns("giris", t / d, 1)
    c.yazi(im, "Toprağı da hayvanı da biz biliriz.", 0.76, 64, gorunurluk(t, 0.4))
    c.yazi(im, "Hesabını artık Agrovia tutuyor.", 0.86, 64, gorunurluk(t, 2.0), renk=ACIK_YESIL)
    return im


def s_son(c, t, d):
    logo = Image.open(LOGO).convert("RGB")
    im = c.duz(logo.getpixel((0, 0)))  # logonun zeminiyle aynı renk
    lw = int(min(c.W * 0.62, 760 * c.k * (1.25 if c.H > c.W else 1)))
    lh = int(lw * logo.height / logo.width)
    logo = logo.resize((lw, lh), Image.LANCZOS)
    a = gorunurluk(t, 0.0, sure=0.8)
    ust = 0.30 if c.H > c.W else 0.08
    y = int(c.H * ust + (1 - a) * 20 * c.k)
    im.paste(logo, ((c.W - lw) // 2, y), Image.new("L", logo.size, int(255 * a)))
    taban = (y + lh) / c.H
    c.yazi(im, "Çiftliğinizin defteri artık cebinizde", taban + 0.07, 54, gorunurluk(t, 0.9),
           renk=KOYU, golge=False)
    c.yazi(im, "Nevşehir'de bir çiftçinin ihtiyacından doğdu.", taban + 0.14, 36,
           gorunurluk(t, 1.5), agirlik="Medium", renk=(70, 90, 72), golge=False)
    c.yazi(im, "agrovia.com.tr  •  60 gün ücretsiz", taban + 0.22, 44, gorunurluk(t, 2.1),
           renk=YESIL, golge=False)
    c.yazi(im, "Görseller: Pexels (temsilî)", 0.965, 22, gorunurluk(t, 2.1), agirlik="Regular",
           renk=(150, 160, 150), golge=False, kayma=False)
    return im


TAM = [(7, s_safak), (8, s_ahir), (10, s_sorun), (7, s_donum), (8.5, s_ozellik),
       (7, s_kapanis), (7.5, s_son)]
KISA = [(4.5, s_safak), (8, s_sorun), (8, s_ozellik), (4.5, s_kapanis), (5, s_son)]


def kare_uret(c, sahneler, t):
    """t anındaki kare; sahne sonlarında bir sonrakine yumuşak geçiş."""
    bas = 0.0
    for i, (sure, fn) in enumerate(sahneler):
        if t < bas + sure or i == len(sahneler) - 1:
            yerel = t - bas
            im = fn(c, yerel, sure)
            kalan = sure - yerel
            if kalan < GECIS and i + 1 < len(sahneler):
                sonraki = sahneler[i + 1][1](c, 0.0, sahneler[i + 1][0])
                im = Image.blend(im, sonraki, kolay(1 - kalan / GECIS))
            if i == 0 and yerel < 0.6:
                im = Image.blend(Image.new("RGB", im.size), im, kolay(yerel / 0.6))
            return im
        bas += sure


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--kisa", action="store_true", help="9:16 kısa sürüm")
    ap.add_argument("--onizleme", type=float, nargs="*", help="yalnız bu saniyelerin PNG'si")
    a = ap.parse_args()
    W, H = (1080, 1920) if a.kisa else (1920, 1080)
    sahneler = KISA if a.kisa else TAM
    c = Cizer(W, H)
    os.makedirs(CIKTI, exist_ok=True)
    ad = "agrovia_tanitim_kisa_9x16" if a.kisa else "agrovia_tanitim_16x9"

    if a.onizleme is not None:
        for s in a.onizleme:
            kare_uret(c, sahneler, s).save(os.path.join(CIKTI, f"{ad}_{s:05.1f}.png"))
        return

    toplam = sum(s for s, _ in sahneler)
    n = int(toplam * FPS)
    cikis = os.path.join(CIKTI, ad + ".mp4")
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
         "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
         "-vf", "fade=t=out:st=%.2f:d=0.8" % (toplam - 0.8),
         "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p",
         "-movflags", "+faststart", cikis],
        stdin=subprocess.PIPE)
    for f in range(n):
        ff.stdin.write(kare_uret(c, sahneler, f / FPS).tobytes())
        if f % 100 == 0:
            print(f"{f}/{n}", file=sys.stderr)
    ff.stdin.close()
    ff.wait()
    print(cikis)


if __name__ == "__main__":
    main()

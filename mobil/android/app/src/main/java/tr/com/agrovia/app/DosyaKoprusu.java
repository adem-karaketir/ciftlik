package tr.com.agrovia.app;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/** Web sayfasının ürettiği dosyayı (Excel, PDF, CSV) İndirilenler klasörüne kaydeder ve paylaşma menüsünü açar. */
public class DosyaKoprusu {

    private static final int EN_FAZLA = 25 * 1024 * 1024; // 25 MB
    private final Activity etkinlik;

    DosyaKoprusu(Activity etkinlik) {
        this.etkinlik = etkinlik;
    }

    /** @return boş metin = başarılı; değilse Türkçe hata */
    @JavascriptInterface
    public String dosyaKaydet(String ad, String mime, String base64) {
        try {
            if (base64 == null || base64.length() > EN_FAZLA * 4 / 3 + 16) return "Dosya çok büyük.";
            byte[] veri = Base64.decode(base64, Base64.DEFAULT);
            String guvenliAd = temizAd(ad);
            String tur = (mime == null || mime.isEmpty()) ? "application/octet-stream" : mime;

            // 1) Paylaşmak için uygulamanın geçici klasörüne yaz
            File klasor = new File(etkinlik.getCacheDir(), "indirilen");
            if (!klasor.exists() && !klasor.mkdirs()) return "Dosya hazırlanamadı.";
            File dosya = new File(klasor, guvenliAd);
            try (FileOutputStream o = new FileOutputStream(dosya)) { o.write(veri); }

            // 2) Android 10 ve üstünde İndirilenler klasörüne de kaydet
            boolean indirilenlerde = false;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues d = new ContentValues();
                d.put(MediaStore.Downloads.DISPLAY_NAME, guvenliAd);
                d.put(MediaStore.Downloads.MIME_TYPE, tur);
                Uri u = etkinlik.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, d);
                if (u != null) {
                    try (OutputStream o = etkinlik.getContentResolver().openOutputStream(u)) {
                        if (o != null) { o.write(veri); indirilenlerde = true; }
                    }
                }
            }

            Uri paylas = FileProvider.getUriForFile(etkinlik, etkinlik.getPackageName() + ".fileprovider", dosya);
            Intent gonder = new Intent(Intent.ACTION_SEND);
            gonder.setType(tur);
            gonder.putExtra(Intent.EXTRA_STREAM, paylas);
            gonder.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            final boolean kaydedildi = indirilenlerde;
            etkinlik.runOnUiThread(() -> {
                if (kaydedildi) Toast.makeText(etkinlik, "İndirilenler klasörüne kaydedildi: " + guvenliAd, Toast.LENGTH_LONG).show();
                etkinlik.startActivity(Intent.createChooser(gonder, guvenliAd));
            });
            return "";
        } catch (Exception e) {
            return "Dosya kaydedilemedi.";
        }
    }

    private static String temizAd(String ad) {
        String s = (ad == null ? "" : ad).replaceAll("[\\\\/:*?\"<>|\\x00-\\x1F]", "_").trim();
        if (s.isEmpty() || s.equals(".") || s.equals("..")) s = "agrovia-dosya";
        return s.length() > 120 ? s.substring(s.length() - 120) : s;
    }
}

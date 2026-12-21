package tr.com.agrovia.app;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

/**
 * Agrovia Android kabuğu (deneme sürümü). Canlı uygulamayı (app.agrovia.com.tr) açar.
 * Web sayfası Excel/PDF/CSV dosyasını window.AgroviaYerel.dosyaKaydet(...) ile buraya verir
 * (Android WebView "blob:" bağlantısıyla indirme yapamaz). Ayrıntı: mobil/README.md
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new DosyaKoprusu(this), "AgroviaYerel");
        }
    }
}

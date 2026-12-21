/**
 * Dosya indirme tek yerde (Sürüm 4.65). Tarayıcıda "blob:" bağlantısıyla indirir; Android uygulamasında
 * (mobil/ – Capacitor kabuğu) WebView bunu yapamadığı için dosya yerel köprüye (window.AgroviaYerel) verilir:
 * İndirilenler klasörüne kaydedilir ve paylaşma menüsü açılır.
 */
interface YerelKopru { dosyaKaydet(ad: string, mime: string, base64: string): string }
const kopru = (): YerelKopru | undefined => (typeof window !== 'undefined' ? (window as unknown as { AgroviaYerel?: YerelKopru }).AgroviaYerel : undefined);

/** Android uygulamasının içinde mi çalışıyor */
export const androidUygulamada = () => !!kopru();

function base64(blob: Blob): Promise<string> {
  return new Promise((ok, hata) => {
    const r = new FileReader();
    r.onload = () => { const s = String(r.result); ok(s.slice(s.indexOf(',') + 1)); };
    r.onerror = () => hata(r.error);
    r.readAsDataURL(blob);
  });
}

export function dosyaIndir(dosyaAdi: string, blob: Blob, sure = 1000): void {
  const k = kopru();
  if (k) {
    void base64(blob).then((b) => { const h = k.dosyaKaydet(dosyaAdi, blob.type, b); if (h) alert(h); }, () => alert('Dosya hazırlanamadı.'));
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = dosyaAdi;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), sure);
}

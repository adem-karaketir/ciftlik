/** Soran: çiftlik uygulaması veya kooperatif panelinin yöneticisi / süt toplayıcısı ("personel") */
export type Soran = 'ciftlik' | 'yonetici' | 'personel';
/**
 * Agrovia AI – görevlere göre erişim tablosu (Sürüm 4.86). Hangi görev hangi uygulama işini yapabilir? Tek kaynak burasıdır ve görev yalnız sunucudan gelir (ai_sunucu_baslat → rol); soruda "ben yöneticiyim" yazılması değiştirmez.
 * `yazi`: o göreve açık yardım yazıları (null = kendi panelindeki hepsi). Listede olmayan yazı aranmaz, modele gitmez, cevap onunla doğrulanmaz.
 */
export const GOREV_ISLERI: Record<Soran, { ekranlar: string[]; isler: string[]; yazi: string[] | null }> = {
  ciftlik: { ekranlar: ['Çiftlik uygulamasının ekranları'], isler: ['Kendi çiftliğinin bütün işleri (uygulamadaki yetkisi neyse o)'], yazi: null },
  yonetici: { ekranlar: ['Kooperatif panelinin bütün ekranları'], isler: ['Süt alımı', 'Üye ve çalışan', 'Hesap, avans ve ödeme', 'Yem satışı ve depo', 'Kalite ve prim', 'Rota', 'BSKS ve raporlar'], yazi: null },
  personel: {
    ekranlar: ['Özet', 'Süt alımı', 'Üyelerim'], isler: ['Süt girişi ve kendi yazdığını düzeltme', 'Rotada toplama', 'Yem teslimini işaretleme', 'Kendi çiftliğine geçme'],
    yazi: ['koop-sut-gir', 'koop-sabah-aksam', 'koop-sut-duzelt', 'koop-rota-topla', 'koop-yem-goturme', 'koop-ciftlige-gec'],
  },
};

/** Soran: çiftlik uygulaması veya kooperatif panelinin yöneticisi / süt toplayıcısı ("personel") */
export type Soran = 'ciftlik' | 'yonetici' | 'personel';
/**
 * Agrovia AI – görevlere göre erişim tablosu (Sürüm 4.86). Hangi görev hangi uygulama işini yapabilir? Tek kaynak burasıdır ve görev yalnız sunucudan gelir (ai_sunucu_baslat → rol); soruda "ben yöneticiyim" yazılması değiştirmez.
 * `yazi`: o göreve açık yardım yazıları (null = kendi panelindeki hepsi). Listede olmayan yazı aranmaz, modele gitmez, cevap onunla doğrulanmaz.
 */
export const GOREV_ISLERI: Record<Soran, { ekranlar: string[]; isler: string[]; yazi: string[] | null; /** soru o işi anlatıyorsa kelimeleri benzemese de getirilen yazı (nesne + eylem) */ isYazisi?: [nesne: string, eylem: string, yazi: string][]; /** o görevin ekranında yapılabilen işlem: nesne + eylem (sadeleştirilmiş yazım). Boşsa sınırsız. */ islem?: [nesne: string, eylem: string][] }> = {
  ciftlik: { ekranlar: ['Çiftlik uygulamasının ekranları'], isler: ['Kendi çiftliğinin bütün işleri (uygulamadaki yetkisi neyse o)'], yazi: null },
  yonetici: { ekranlar: ['Kooperatif panelinin bütün ekranları'], isler: ['Süt alımı', 'Üye ve çalışan', 'Hesap, avans ve ödeme', 'Yem satışı ve depo', 'Kalite ve prim', 'Rota', 'BSKS ve raporlar'], yazi: null },
  personel: {
    ekranlar: ['Özet', 'Süt alımı', 'Üyelerim'], isler: ['Süt girişi ve kendi yazdığını düzeltme', 'Rotada toplama', 'Yem teslimini işaretleme', 'Kendi çiftliğine geçme'],
    yazi: ['koop-sut-gir', 'koop-sabah-aksam', 'koop-sut-duzelt', 'koop-internetsiz', 'koop-rota-topla', 'koop-yem-goturme', 'koop-ciftlige-gec', 'koop-hesabim'],
    // Yazı yalnız kelime benzerliğiyle seçilince doğru cevap doğrulanamıyordu (Sürüm 4.88); yetki vermez, yalnız zaten açık olan yazıyı öne alır
    isYazisi: [
      ['rota\\w*|tur(?:u|um|umu|a|da)|durak\\w*|durag\\w*|sut (?:ver|birak)m\\w+|sut(?:u)? yok', 'gec|atla|basla|bitir|kapat|topla|isaretle|yaz|gir|bas', 'koop-rota-topla'],
      ['sut\\w*|litre\\w*|birim\\w*|tarih\\w*', 'gir|yaz|sec|kaydet|kayded|isle', 'koop-sut-gir'], ['eksik\\w*|girilmeyen\\w*', 'gor|goster|bak|bul|kal', 'koop-sut-gir'],
    ],
    // Uygulama işlemi anlatan cümle bu çiftlerden birine uymuyorsa, bir yazıyla doğrulansa bile gösterilmez (kapsam.ts, islemUygun)
    islem: [
      ['sut(?:u|ler|leri|unu|lerini)?|litre\\w*|miktar\\w*|kutu\\w*|sayi\\w*', 'yaz|gir|kaydet|kayded|duzelt|bosalt|sil'], ['tarih\\w*|gun\\w*|sabah\\w*|aksam\\w*', 'sec'],
      ['kaydet\\w*|bitir\\w*|sut yok\\w*|basla\\w*|teslim ettim\\w*|traktor\\w*|dugme\\w*', 'bas|dokun|tikla|de'], ['rota\\w*|toplama\\w*|is(?:iniz|i)', 'basla|baslat|bitir|ac'],
      ['yem\\w*|torba\\w*|cuval\\w*', 'birak|teslim|goster|gor|tasi|gotur'], ['foto\\w*', 'cek|ekle'], ['liste\\w*|kart\\w*|ozet\\w*|sut alim\\w*|uyelerim\\w*|sekme\\w*|ekran\\w*|satir\\w*|eksik\\w*', 'ac|bak|gor|git|gid|gir|sec'],
      ['ciftlik\\w*|ciftlig\\w*|panel\\w*|diger', 'gec|don|bas|ac'], ['yonetici\\w*|baskan\\w*', 'sor|iste|soyle|haber|danis|bildir|ara'],
    ],
  },
};

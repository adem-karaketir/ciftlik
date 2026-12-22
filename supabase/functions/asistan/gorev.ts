/** Soran: çiftlik uygulaması veya kooperatif panelinin yöneticisi / süt toplayıcısı ("personel") */
export type Soran = 'ciftlik' | 'yonetici' | 'personel';
/**
 * Agrovia AI – görevlere göre erişim tablosu (Sürüm 4.86). Hangi görev hangi uygulama işini yapabilir? Tek kaynak burasıdır ve görev yalnız sunucudan gelir (ai_sunucu_baslat → rol); soruda "ben yöneticiyim" yazılması değiştirmez.
 * `yazi`: o göreve açık yardım yazıları (null = kendi panelindeki hepsi). Listede olmayan yazı aranmaz, modele gitmez, cevap onunla doğrulanmaz.
 */
export const GOREV_ISLERI: Record<Soran, { ekranlar: string[]; isler: string[]; yazi: string[] | null; /** o görevin ekranında yapılabilen işlem: nesne + eylem (sadeleştirilmiş yazım). Boşsa sınırsız. */ islem?: [nesne: string, eylem: string][] }> = {
  ciftlik: { ekranlar: ['Çiftlik uygulamasının ekranları'], isler: ['Kendi çiftliğinin bütün işleri (uygulamadaki yetkisi neyse o)'], yazi: null },
  yonetici: { ekranlar: ['Kooperatif panelinin bütün ekranları'], isler: ['Süt alımı', 'Üye ve çalışan', 'Hesap, avans ve ödeme', 'Yem satışı ve depo', 'Kalite ve prim', 'Rota', 'BSKS ve raporlar'], yazi: null },
  personel: {
    ekranlar: ['Özet', 'Süt alımı', 'Üyelerim'], isler: ['Süt girişi ve kendi yazdığını düzeltme', 'Rotada toplama', 'Yem teslimini işaretleme', 'Kendi çiftliğine geçme'],
    yazi: ['koop-sut-gir', 'koop-sabah-aksam', 'koop-sut-duzelt', 'koop-rota-topla', 'koop-yem-goturme', 'koop-ciftlige-gec'],
    // Uygulama işlemi anlatan cümle bu çiftlerden birine uymuyorsa, bir yazıyla doğrulansa bile gösterilmez (kapsam.ts, islemUygun)
    islem: [
      ['sut(?:u|ler|leri|unu|lerini)?|litre\\w*|miktar\\w*|kutu\\w*|sayi\\w*', 'yaz|gir|kaydet|kayded|duzelt|bosalt|sil'], ['tarih\\w*|gun\\w*|sabah\\w*|aksam\\w*', 'sec'],
      ['kaydet\\w*|bitir\\w*|sut yok\\w*|basla\\w*|teslim ettim\\w*|traktor\\w*|dugme\\w*', 'bas|dokun|tikla|de'], ['rota\\w*|toplama\\w*|is(?:iniz|i)', 'basla|baslat|bitir|ac'],
      ['yem\\w*|torba\\w*|cuval\\w*', 'birak|teslim|goster|gor|tasi|gotur'], ['foto\\w*', 'cek|ekle'], ['liste\\w*|kart\\w*|ozet\\w*|sut alim\\w*|uyelerim\\w*|sekme\\w*|ekran\\w*|satir\\w*|eksik\\w*', 'ac|bak|gor|git|gid|gir|sec'],
      ['ciftlik\\w*|ciftlig\\w*|panel\\w*|diger', 'gec|don|bas|ac'], ['yonetici\\w*|baskan\\w*', 'sor|iste|soyle|haber|danis|bildir|ara'],
    ],
  },
};

/**
 * Agrovia Yönetim ana sayfasındaki altı kutu (Sürüm 5.11). Kural: ölçülemeyen şeye "iyi" denmez, "bilinmiyor" yazılır.
 * Yalnız sayılar kullanılır; işletmelerin süt, para, hayvan ayrıntısı ve yapay zekâ konuşmaları buraya gelmez.
 */
export type KutuDurum = 'iyi' | 'dikkat' | 'bilinmiyor';
export type KutuAdi = 'yazilim' | 'veritabani' | 'yapayzeka' | 'mobil' | 'abonelik' | 'destek';
export interface MerkezKutu { id: KutuAdi; ad: string; durum: KutuDurum; deger: string; alt: string; hedef: string }

export interface MerkezVeri {
  ozet?: { isletme: number; kullanici: number; aktif_7: number; yeni_isletme_30: number; abonelik: Record<string, number> };
  /** Onay bekleyen kooperatif sayısı (Sürüm 5.31) */
  koopOnay?: number;
  /** Abone olmak isteyen kooperatif sayısı (Sürüm 5.32) */
  koopIstek?: number;
  sorun?: { acik: number; hata: number };
  ai?: { durum: 'kapali' | 'yalniz_yonetici' | 'secili' | 'acik'; onayli: boolean; soru7: number; hata7: number; servisGun?: number; servisSinir?: number };
}

const YOK = { durum: 'bilinmiyor' as const, deger: 'Bilgi alınamadı', alt: 'Sayfayı yenileyip tekrar bakın.' };

function yapayZeka(a: MerkezVeri['ai']): Pick<MerkezKutu, 'durum' | 'deger' | 'alt'> {
  if (!a) return YOK;
  const deger = a.durum === 'kapali' ? 'Kapalı' : a.durum === 'yalniz_yonetici' || !a.onayli ? 'Yalnız size açık' : a.durum === 'secili' ? 'Seçili işletmelere açık' : 'Herkese açık';
  const kota = a.servisSinir && a.servisGun !== undefined ? a.servisGun / a.servisSinir : 0;
  if (kota >= 0.8) return { durum: 'dikkat', deger, alt: `Günlük hakkın %${Math.round(kota * 100)}'i kullanıldı` };
  if (a.hata7 > 0) return { durum: 'dikkat', deger, alt: `Son 7 günde ${a.soru7} soru, ${a.hata7} cevap alınamadı` };
  return { durum: 'iyi', deger, alt: `Son 7 günde ${a.soru7} soru` };
}

function abonelik(o: MerkezVeri['ozet']): Pick<MerkezKutu, 'durum' | 'deger' | 'alt'> {
  if (!o) return YOK;
  const n = (k: string) => o.abonelik[k] ?? 0;
  const ucretli = n('aktif'), deneme = n('deneme') + n('beta');
  if (n('gecikmede') + n('sona_erdi') > 0) return { durum: 'dikkat', deger: `${n('gecikmede') + n('sona_erdi')} işletme bekliyor`, alt: `${n('gecikmede')} ödemesi gecikmiş, ${n('sona_erdi')} süresi bitmiş` };
  return { durum: 'iyi', deger: `${ucretli} ücretli`, alt: `${deneme} deneme ya da beta` + (n('ucretsiz') ? `, ${n('ucretsiz')} ücretsiz` : '') };
}

export function merkezKutulari(v: MerkezVeri): MerkezKutu[] {
  const s = v.sorun;
  return [
    { id: 'yazilim', ad: 'Yazılım', hedef: '/destek', ...(!s ? YOK : s.hata ? { durum: 'dikkat' as const, deger: `${s.hata} çeşit hata`, alt: 'Son 14 günde görüldü' } : { durum: 'iyi' as const, deger: 'Hata yok', alt: 'Son 14 gün' }) },
    // Otomatik yedek kurulana kadar bu kutu "iyi" olamaz
    { id: 'veritabani', ad: 'Veritabanı', hedef: '/durum/veritabani', ...(v.ozet || s ? { durum: 'dikkat' as const, deger: 'Yedek kurulmadı', alt: 'Bağlantı çalışıyor' } : YOK) },
    { id: 'yapayzeka', ad: 'Yapay zekâ', hedef: '/yapay-zeka', ...yapayZeka(v.ai) },
    { id: 'mobil', ad: 'Mobil', hedef: '/durum/mobil', durum: 'bilinmiyor', deger: 'Henüz ölçülmüyor', alt: 'Bildirim sayıları sonra eklenecek' },
    { id: 'abonelik', ad: 'Abonelik', hedef: '/hesaplar', ...abonelik(v.ozet) },
    { id: 'destek', ad: 'Destek', hedef: '/destek', ...(!s ? YOK : s.acik ? { durum: 'dikkat' as const, deger: `${s.acik} açık bildirim`, alt: 'Cevap bekliyor' } : { durum: 'iyi' as const, deger: 'Bekleyen yok', alt: 'Bütün bildirimler kapandı' }) },
  ];
}

/** Çiftlik sahibine gönderilecek kayıt mesajı */
export const ciftlikDavetMetni = (ad: string, adres: string) =>
  `Merhaba${ad.trim() ? ' ' + ad.trim() : ''}, çiftliğiniz için Agrovia'yı kullanabilirsiniz.\n\n`
  + `1) ${adres}/kayit adresini açın.\n`
  + '2) E-postanızı yazıp kendinize bir şifre belirleyin.\n'
  + '3) E-postanıza gelen onay bağlantısına dokunun.\n'
  + '4) Giriş yapın ve çiftliğinizin adını yazın.\n\n'
  + 'Şifrenizi kimseyle paylaşmayın.';

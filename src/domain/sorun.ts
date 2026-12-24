/**
 * "Sorun bildir" ve kendiliğinden hata kaydı (Sürüm 5.7, 86. dosya). Bildirime yalnız sayfa adı, sürüm ve cihaz türü eklenir;
 * hayvan, süt, para, isim gibi kayıt içeriği hiçbir zaman eklenmez. Buradaki işlevler gönderilecek teknik bilgiyi kısaltır ve temizler;
 * veritabanı da beklenmeyen biçimdeki bilgiyi yazmaz.
 */
export type SorunTur = 'sorun' | 'oneri';
export type SorunDurum = 'yeni' | 'bakiliyor' | 'cozuldu' | 'kapandi';
export const SORUN_DURUM_AD: Record<SorunDurum, string> = { yeni: 'Gönderildi', bakiliyor: 'Bakılıyor', cozuldu: 'Çözüldü', kapandi: 'Kapandı' };
export const SORUN_EN_AZ = 5, SORUN_EN_COK = 1000;
export interface Bildirim { id: string; tur: SorunTur; metin: string; durum: SorunDurum; cevap?: string; olusturma: Date }
export interface GelenBildirim extends Bildirim { sayfa: string; surum: string; cihaz: string; kisi?: string; isletme?: string }
export interface HataSatiri { ad: string; mesaj: string; yer: string; sayfa: string; surum: string; adet: number; cihazlar?: string; son: Date }
export interface HataOzeti { ad: string; mesaj: string; yer: string }

/** Adresteki kayıt numaraları (hayvan, davet kodu…) çıkarılır, ? ve # sonrası atılır: /hayvanlar/8f3a…?ad=x → /hayvanlar/:id */
export function sayfaAdi(yol: string): string {
  const p = yol.split(/[?#]/)[0].split('/').filter(Boolean).slice(0, 4).map((x) => (/^[a-z][a-z-]{0,24}$/.test(x) ? x : ':id'));
  return ('/' + p.join('/')).slice(0, 60);
}

/** Tarayıcı kimliğinin tamamı değil, yalnız türü */
export function cihazTuru(ua: string, uygulama: boolean): string {
  const t = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'Mac' : 'Diger';
  return uygulama ? `${t}, uygulama` : t;
}

const nesne = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object';
/** İnternet kesilmesi, vazgeçilen istek ve yeni sürüm yayınlanınca eski dosyanın bulunamaması yazılım hatası değildir */
const GURULTU = /Failed to fetch|NetworkError|Load failed|dynamically imported module|Importing a module script|ResizeObserver loop|AbortError|aborted/i;

/**
 * Hatanın gönderilebilecek özeti; gönderilmeyecekse null. Mesaj yalnız tarayıcının kendi hatalarında (TypeError, ReferenceError, RangeError)
 * alınır: bunlarda kod adı geçer. Diğer hataların mesajında kişinin kaydı bulunabileceği için yalnız türü gönderilir.
 */
export function hataOzeti(e: unknown): HataOzeti | null {
  if (!nesne(e)) return null;
  const mesaj = typeof e.message === 'string' ? e.message : '', ham = typeof e.name === 'string' ? e.name : '';
  if (GURULTU.test(`${ham} ${mesaj}`)) return null;
  const ad = /^[A-Za-z]{3,40}$/.test(ham) ? ham : 'Hata';
  const yer = /([\w.-]{1,60}\.(?:js|ts|tsx))(?:\?[^:\s)]*)?(:\d{1,7}(?::\d{1,7})?)/.exec(typeof e.stack === 'string' ? e.stack : '');
  const kod = /^(TypeError|ReferenceError|RangeError)$/.test(ad) ? mesaj.replace(/"[^"]*"/g, '#').replace(/\d+/g, '#').replace(/[^A-Za-z0-9 _$.()'[\]#:,-]/g, '').slice(0, 160) : '';
  return { ad, mesaj: kod, yer: yer ? yer[1] + yer[2] : '' };
}

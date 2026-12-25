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
export interface GelenBildirim extends Bildirim { sayfa: string; surum: string; cihaz: string; kisi?: string; isletme?: string; /** kendi bölümündeki (açık / biten) gerçek sayı */ toplam: number }
export interface HataSatiri { ad: string; mesaj: string; yer: string; sayfa: string; surum: string; adet: number; cihazlar?: string; son: Date }
export interface HataOzeti { ad: string; mesaj: string; yer: string }

/** Uygulamanın kendi sayfa adları. Adreste bunlardan başka ne varsa (hayvan numarası, davet kodu, isim) `:id` olur. sorun.test.ts yeni sayfa eklenince uyarır. */
const SAYFALAR = new Set(('basla davet giris hosgeldiniz hub kayit kooperatif kosullar kurulum kvkk mustahsil sifre-belirle urun yonetim abonelik asistan ayarlar az-kazandiran besi bilgi bsks calisanlar '
  + 'depo diger duyurular finans odeme fiyat gorevler hayvanlar hesap islem-gecmisi isletmeler kalite kooperatifler maliyet onumuz platform rapor rotalar saglik sorunlar soy sut ureme uyeler yardim yem').split(' '));
/** /hayvanlar/8f3a…?ad=x → /hayvanlar/:id */
export function sayfaAdi(yol: string): string {
  return '/' + yol.split(/[?#]/)[0].split('/').filter(Boolean).slice(0, 3).map((x) => (SAYFALAR.has(x) ? x : ':id')).join('/');
}

/** Tarayıcı kimliğinin tamamı değil, yalnız türü */
export function cihazTuru(ua: string, uygulama: boolean): string {
  const t = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'Mac' : 'Diger';
  return uygulama ? `${t}, uygulama` : t;
}

const nesne = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object';
/** İnternet kesilmesi, vazgeçilen istek ve yeni sürüm yayınlanınca eski dosyanın bulunamaması yazılım hatası değildir */
const GURULTU = /Failed to fetch|NetworkError|Load failed|dynamically imported module|Importing a module script|ResizeObserver loop|AbortError|aborted/i;

const ADLAR = /^(TypeError|ReferenceError|RangeError|SyntaxError|NotFoundError|InvalidStateError|QuotaExceededError|DataError|SecurityError|NotAllowedError)$/;
/** Hata mesajının kendisi gönderilmez (içinde isim ya da kayıt geçebilir); yalnız tarayıcının bu bilinen kalıplarından hangisi olduğu yazılır */
const KALIPLAR = ['Cannot read properties of undefined', 'Cannot read properties of null', 'Cannot set properties of undefined', 'Cannot set properties of null', 'undefined is not an object', 'null is not an object',
  'is not a function', 'is not defined', 'is not iterable', 'before initialization', 'Maximum call stack size exceeded', 'Invalid time value', 'Invalid array length', 'Invalid language tag', 'is not a constructor',
  'not a child of this node', 'object can not be found', 'is not valid JSON'];

/** Hatanın gönderilebilecek özeti: türü, bilinen kalıbı ve uygulama dosyasındaki yeri. Gönderilmeyecekse null. */
export function hataOzeti(e: unknown): HataOzeti | null {
  if (!nesne(e)) return null;
  const mesaj = typeof e.message === 'string' ? e.message : '', ham = typeof e.name === 'string' ? e.name : '';
  if (GURULTU.test(`${ham} ${mesaj}`)) return null;
  // Chrome yığının başına mesajı da yazar: önce mesaj çıkarılır, sonra yalnız gerçek çağrı satırlarına ("at …" ya da Safari/Firefox "ad@adres") bakılır
  const yigin = typeof e.stack === 'string' ? e.stack : '', bas = /^[\w$ ()]{1,80}: /.exec(yigin)?.[0].length ?? 0;
  const satir = (yigin.startsWith(mesaj, bas) && bas ? yigin.slice(bas + mesaj.length) : yigin).split('\n').find((x) => /^\s*at .*\/assets\/|^[^\s@]*@https?:\/\/[^/]+\/assets\//.test(x)) ?? '';
  const yer = /\/assets\/([\w.-]{1,60}\.js)(:\d{1,7}(?::\d{1,7})?)/.exec(satir);
  return { ad: ADLAR.test(ham) ? ham : 'Hata', mesaj: KALIPLAR.find((k) => mesaj.includes(k)) ?? '', yer: yer ? yer[1] + yer[2] : '' };
}

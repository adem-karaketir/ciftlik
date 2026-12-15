/**
 * Kooperatifin Excel ile açılışı (Sürüm 4.11): şablon, dosyanın okunması ve bütün denetimler.
 * Kooperatif geçmiş kayıtları tek tek girmez: üyelerini, her üyenin devreden hesabını (borç / alacak), ayın ortasında
 * başlıyorsa bu ayın 1'inden düne kadarki sütünü (üye başına toplam kg) ve isterse depodaki yem miktarını yükler; her şey
 * o günden itibaren uygulamada devam eder. Üyeler ÜYE NO ile tanınır; isim yalnız kontrol içindir.
 * Hata (kırmızı) varken hiçbir şey kaydedilmez; uyarılar (sarı) tek tek onaylanır; bilgiler yalnız gösterilir.
 */
import type { XlsxSayfa } from '../lib/xlsx';
import type { OkunanHucre, OkunanSayfa } from '../lib/xlsxOku';
import { addDays, ayAd, isoD, nf, tl } from '../lib/format';
import type { KoopSut, KoopUye, KoopYem } from './kooperatif';
import type { FinansVeri } from './koopPara';
import { telefonKontrol } from './telefon';

export const ACILIS_SAYFA = { bilgi: 'Nasıl doldurulur', uye: 'Üyeler', yem: 'Depodaki yem' } as const;
export const ACILIS_SUTUN = {
  no: 'Üye no', ad: 'Ad soyad', telefon: 'Telefon', koy: 'Köy', borc: 'Borcu (TL)', alacak: 'Alacağı (TL)', sut: 'Bu ayın sütü (kg)', not: 'Not (sistem yazar, dikkate alınmaz)',
} as const;
export const YEM_SUTUN = { yem: 'Yem', birim: 'Birim', miktar: 'Depodaki miktar' } as const;
export const ACILIS_EN_COK = 5000;
/** Günde üye başı bundan fazla süt yazılırsa "doğru mu" diye sorulur */
export const GUNLUK_SUT_SINIR = 1000;
/** Bundan büyük bakiye "doğru mu" diye sorulur */
export const BUYUK_BAKIYE = 1_000_000;

/** Karşılaştırma anahtarı: Türkçe harfler sadeleşir, büyük/küçük harf ve fazla boşluk önemsiz (veritabanındaki _koop_ad_esit ile aynı) */
export const adAnahtar = (s: string) => s.trim().replace(/\s+/g, ' ')
  .replace(/[ÇĞİIŞÖÜçğıöşü]/g, (c) => ({ Ç: 'C', Ğ: 'G', İ: 'I', I: 'I', Ş: 'S', Ö: 'O', Ü: 'U', ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c] ?? c)
  .toLowerCase();

const metin = (v: OkunanHucre | undefined) => (v == null ? '' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(v)) : String(v)).trim().replace(/\s+/g, ' ');

/** Tutar / miktar: sayı hücresi veya "1.250,50", "1,250.50", "1250,5", "₺ 1.250", "(500)" gibi metin. Boş → null, okunamaz → NaN */
export function sayiOku(v: OkunanHucre | undefined): number | null {
  if (v == null) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  let s = v.trim().replace(/\s|₺|tl|kg/gi, '');
  if (s === '' || s === '-' || s === '—') return null;
  let eksi = false;
  if (/^\(.*\)$/.test(s)) { eksi = true; s = s.slice(1, -1); }
  if (/^[-−–]/.test(s)) { eksi = true; s = s.slice(1); }
  if (!/^[\d.,]+$/.test(s)) return NaN;
  const nokta = s.lastIndexOf('.'), virgul = s.lastIndexOf(',');
  if (nokta >= 0 && virgul >= 0) s = nokta > virgul ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
  else if (virgul >= 0) s = /^\d{1,3}(,\d{3}){2,}$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  else if (nokta >= 0 && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if ((s.match(/\./g) ?? []).length > 1) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? (eksi ? -n : n) : NaN;
}

/** Üye no: Excel sayıya çevirdiyse (101 → "101", 101.0 → "101") */
export const noDuzelt = (v: OkunanHucre | undefined) => (typeof v === 'number' && Number.isInteger(v) ? String(v) : metin(v));
/** Telefon: Excel baştaki 0'ı attıysa geri koyar (5321112233 → 05321112233) */
export function telefonDuzelt(v: OkunanHucre | undefined): string {
  const s = typeof v === 'number' ? String(Math.round(v)) : metin(v);
  return /^5\d{9}$/.test(s) ? '0' + s : s;
}
const telAnahtar = (t: string) => t.replace(/\D/g, '').slice(-10);

export interface AcilisDurum {
  bugun: Date;
  uyeler: KoopUye[];
  yemler: KoopYem[];
  /** uygulamadaki günlük süt kayıtları (en az bu ayın başından itibaren) */
  sut: KoopSut[];
  /** bu ayın devir sütü olan üyeler (uyeId → kg); null: 47. veritabanı dosyası çalıştırılmamış */
  devir: Map<string, number> | null;
  /** devreden bakiyesi olan üyeler (uyeId → tutar) */
  acilis: Map<string, number>;
  /** null: finans eki (38. dosya) yok */
  finans: FinansVeri | null;
}

/** Açılış ayı (bu ayın 1'i) ve ayın sütünün son günü (dün; bugün ayın 1'iyse yok) */
export function acilisTarihleri(bugun: Date): { ay: Date; ayIso: string; bitis: Date | null; gun: number } {
  const ay = new Date(bugun.getFullYear(), bugun.getMonth(), 1);
  const gun = bugun.getDate() - 1;
  return { ay, ayIso: isoD(ay), bitis: gun > 0 ? addDays(new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate()), -1) : null, gun };
}
const gunAy = (d: Date) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
/** "1–13 Aralık" */
export function sutAraligi(bugun: Date): string | null {
  const t = acilisTarihleri(bugun);
  if (!t.bitis) return null;
  return t.gun === 1 ? gunAy(t.ay) : `1–${gunAy(t.bitis)}`;
}

/** İndirilecek şablon: açıklama, üyeler (sistemdekiler hazır yazılı) ve depodaki yem sayfaları */
export function acilisSablonu(d: AcilisDurum): XlsxSayfa[] {
  const ara = sutAraligi(d.bugun);
  const ad = ayAd(d.bugun);
  const aktif = d.uyeler.filter((u) => u.aktif).sort((a, b) => a.no.localeCompare(b.no, 'tr', { numeric: true }));
  // Şablon indirilirken de uyarı: sistemde aynı isimde birden çok üye
  const adlar = new Map<string, KoopUye[]>();
  for (const u of aktif) { const k = adAnahtar(u.ad); adlar.set(k, [...(adlar.get(k) ?? []), u]); }
  const not = (u: KoopUye) => {
    const L = adlar.get(adAnahtar(u.ad)) ?? [];
    return L.length > 1 ? `Bu isimde ${L.length} üye var (${L.map((x) => x.no + (x.koy ? ' – ' + x.koy : '')).join(', ')}); üye numarasına dikkat edin.` : '';
  };
  const bilgi: string[] = [
    `Agrovia kooperatif açılış şablonu – ${ad}`,
    '',
    'Bu dosyayla üyelerinizi ve her üyenin devreden hesabını bir kerede yüklersiniz. Eski kayıtlar tek tek girilmez; her şey yüklediğiniz günden itibaren uygulamada devam eder.',
    '',
    '1) "Üyeler" sayfası – her satır bir üye:',
    '   • Üye no ve Ad soyad zorunludur. Üyeler ÜYE NO ile tanınır; aynı numara iki kişiye verilemez. Sistemdeki üyeleriniz hazır yazılıdır, yeni üyeleri alta ekleyin.',
    '   • Aynı isimde iki üye olabilir (adaşlar); numaraları farklı olmalı. Ayırt etmek için köyünü yazın.',
    '   • Telefon ve Köy isteğe bağlıdır.',
    `   • Borcu (TL): üyenin kooperatife borcu. Alacağı (TL): kooperatifin üyeye borcu. Bir satırda yalnız birini yazın, eksi işareti koymayın. Bu tutar ${ad} başındaki hesaptır (bu ayın sütü hariç; bu ay verilen yem ve yapılan ödemeler dahil).`,
    ara
      ? `   • Bu ayın sütü (kg): üyenin ${ara} arasında teslim ettiği sütün TOPLAMI (günlük değil). Bugünden itibaren süt uygulamaya günlük girilir. Bu sütün parası ayın fiyatıyla aylık hesaba kendiliğinden eklenir.`
      : '   • Bu ayın sütü (kg): bugün ayın 1\'i olduğu için boş bırakın; süt bugünden itibaren uygulamaya günlük girilir.',
    '   • "Not" sütununu sistem yazar; yüklerken dikkate alınmaz.',
    '',
    '2) "Depodaki yem" sayfası (isteğe bağlı): depoda şu an kalan miktar. Sayım olarak yazılır, depo stoku bu sayıya eşitlenir. Listede olmayan yemi önce uygulamada Depo bölümünde tanımlayın.',
    '',
    '3) Dosyayı kaydedip uygulamada aynı yerden yükleyin. Uygulama kaydetmeden önce kontrol eder: hatalı satırları (satır numarasıyla) ve dikkat edilecekleri gösterir. Kırmızı hata varken hiçbir şey kaydedilmez; düzeltip yeniden yükleyin.',
    '   • Aynı dosya ikinci kez yüklenirse üyeler ve bakiyeler çoğalmaz (bakiyesi zaten girilmiş üye atlanır).',
    '   • Sayfaların ve sütunların adını değiştirmeyin; sütunların yerini değiştirebilirsiniz.',
  ];
  const sayfalar: XlsxSayfa[] = [
    { ad: ACILIS_SAYFA.bilgi, basliklar: ['Nasıl doldurulur'], satirlar: bilgi.map((s) => [s]), dondur: false, genislik: [120] },
    { ad: ACILIS_SAYFA.uye, basliklar: Object.values(ACILIS_SUTUN), satirlar: aktif.map((u) => [u.no, u.ad, u.telefon ?? '', u.koy ?? '', null, null, null, not(u)]),
      genislik: [10, 26, 16, 16, 13, 13, 18, 50] },
    { ad: ACILIS_SAYFA.yem, basliklar: Object.values(YEM_SUTUN), satirlar: d.yemler.filter((y) => y.aktif).map((y) => [y.ad, y.birim, null]), genislik: [30, 10, 18] },
  ];
  return sayfalar;
}

export type BulguTur = 'hata' | 'uyari' | 'bilgi';
export interface Bulgu {
  tur: BulguTur;
  kod: string;
  baslik: string;
  /** satır satır ayrıntı ("Satır 12: …") */
  ayrinti: string[];
  /** uyarı: yüklemeden önce "kontrol ettim" onayı ister */
  onay?: boolean;
}
export interface AcilisSatir { satir: number; no: string; ad: string; telefon?: string; koy?: string; bakiye: number; sutKg: number; uye?: KoopUye }
export interface AcilisYem { satir: number; yem: KoopYem; miktar: number }
export interface AcilisFark { satir: number; uye: KoopUye; alan: 'Telefon' | 'Köy'; sistem: string; dosya: string }
export interface AcilisOzet {
  uye: number; yeni: number; eslesen: number;
  borclu: number; borc: number; alacakli: number; alacak: number;
  bakiyeAtla: number; sutUye: number; sutKg: number; sutAtla: number; yem: number; dosyadaYok: number;
}
export interface AcilisSonuc {
  satirlar: AcilisSatir[]; yem: AcilisYem[]; bulgular: Bulgu[]; farklar: AcilisFark[]; ozet: AcilisOzet;
  /** ayın sütünün son günü (yoksa null) */
  sutBitis: string | null;
  hataVar: boolean;
}

type Basliklar = Partial<Record<keyof typeof ACILIS_SUTUN, number>>;
function uyeBasliklari(L: OkunanHucre[]): Basliklar {
  const b: Basliklar = {};
  L.forEach((v, i) => {
    const k = adAnahtar(metin(v));
    if (!k) return;
    const ata = (a: keyof typeof ACILIS_SUTUN) => { if (b[a] == null) b[a] = i; };
    if (/^(uye ?no|uye numarasi|no|numara|sicil( no)?)\b/.test(k)) ata('no');
    else if (/^(ad ?soyad|adi soyadi|ad|isim|uye adi)\b/.test(k)) ata('ad');
    else if (/^(telefon|tel|gsm|cep)/.test(k)) ata('telefon');
    else if (/^(koy|mahalle|koyu)/.test(k)) ata('koy');
    else if (/^borc/.test(k)) ata('borc');
    else if (/^alaca/.test(k)) ata('alacak');
    else if (/sut/.test(k)) ata('sut');
    else if (/^not/.test(k)) ata('not');
  });
  return b;
}
function yemBasliklari(L: OkunanHucre[]): { yem?: number; miktar?: number } {
  const b: { yem?: number; miktar?: number } = {};
  L.forEach((v, i) => {
    const k = adAnahtar(metin(v));
    if (b.yem == null && /^(yem|urun)/.test(k)) b.yem = i;
    else if (b.miktar == null && /(miktar|kalan|stok)/.test(k)) b.miktar = i;
  });
  return b;
}
/** İlk 10 satırda başlığı arar */
function baslikBul<T>(s: OkunanSayfa, oku: (L: OkunanHucre[]) => T, tamam: (b: T) => boolean): { satir: number; b: T } | null {
  for (let i = 0; i < Math.min(10, s.satirlar.length); i++) { const b = oku(s.satirlar[i] ?? []); if (tamam(b)) return { satir: i, b }; }
  return null;
}

const ilk = (L: string[], n = 12) => (L.length > n ? [...L.slice(0, n), `… ve ${L.length - n} satır daha`] : L);

/** Dosyanın sayfalarını okur ve bütün kuralları uygular */
export function acilisDenetle(sayfalar: OkunanSayfa[], d: AcilisDurum): AcilisSonuc {
  const B: Bulgu[] = [];
  const ekle = (tur: BulguTur, kod: string, baslik: string, ayrinti: string[] = [], onay = false) => {
    if (tur !== 'hata' || ayrinti.length || !B.some((x) => x.kod === kod)) B.push({ tur, kod, baslik, ayrinti: ilk(ayrinti), onay: tur === 'uyari' && onay ? true : undefined });
  };
  const T = acilisTarihleri(d.bugun);
  const bos: AcilisSonuc = { satirlar: [], yem: [], bulgular: B, farklar: [], sutBitis: T.bitis ? isoD(T.bitis) : null, hataVar: true,
    ozet: { uye: 0, yeni: 0, eslesen: 0, borclu: 0, borc: 0, alacakli: 0, alacak: 0, bakiyeAtla: 0, sutUye: 0, sutKg: 0, sutAtla: 0, yem: 0, dosyadaYok: 0 } };

  // ---------- Üyeler sayfası ----------
  const uyeSayfasi = sayfalar.map((s) => ({ s, h: baslikBul(s, uyeBasliklari, (b) => b.no != null && b.ad != null) }))
    .sort((a, b) => Number(adAnahtar(b.s.ad) === adAnahtar(ACILIS_SAYFA.uye)) - Number(adAnahtar(a.s.ad) === adAnahtar(ACILIS_SAYFA.uye)))
    .find((x) => x.h);
  const yemSayfasi = sayfalar.map((s) => ({ s, h: baslikBul(s, yemBasliklari, (b) => b.yem != null && b.miktar != null) })).find((x) => x.h && x.s !== uyeSayfasi?.s);
  if (!uyeSayfasi) {
    const uyeAdli = sayfalar.find((s) => adAnahtar(s.ad) === adAnahtar(ACILIS_SAYFA.uye));
    ekle('hata', 'sayfa', uyeAdli ? '"Üyeler" sayfasında "Üye no" ve "Ad soyad" sütunları bulunamadı.' : '"Üyeler" sayfası bulunamadı.',
      ['Uygulamadan indirdiğiniz şablonu kullanın; sayfa ve sütun adlarını değiştirmeyin.']);
    if (!yemSayfasi) return bos;
  }

  const satirlar: AcilisSatir[] = [];
  const hamlar: { s: AcilisSatir; ok: boolean }[] = [];
  const H: Record<string, string[]> = {};
  const h = (kod: string, s: string) => { (H[kod] ??= []).push(s); };
  const sut0 = new Map<string, string>(); // bu ayın ilk günlük kaydı (ay başı – dün)
  if (T.bitis) {
    const bit = isoD(T.bitis);
    for (const s of d.sut) if (s.kg > 0 && s.tarih >= T.ayIso && s.tarih <= bit && (!sut0.has(s.uyeId) || s.tarih < sut0.get(s.uyeId)!)) sut0.set(s.uyeId, s.tarih);
  }
  const noIle = new Map(d.uyeler.map((u) => [u.no.trim(), u]));

  if (uyeSayfasi?.h) {
    const { satir: bs, b } = uyeSayfasi.h;
    const L = uyeSayfasi.s.satirlar;
    const dolu = L.slice(bs + 1).filter((r) => r.some((v, i) => i !== b.not && metin(v) !== '')).length;
    if (dolu > ACILIS_EN_COK) { ekle('hata', 'cok', `Dosyada ${nf(dolu)} üye satırı var; bir seferde en çok ${nf(ACILIS_EN_COK)} üye yüklenir.`, ['Dosyayı ikiye bölüp ayrı ayrı yükleyin.']); return bos; }
    for (let i = bs + 1; i < L.length; i++) {
      const r = L[i] ?? [], sn = i + 1;
      const al = (k: keyof typeof ACILIS_SUTUN) => (b[k] != null ? r[b[k]!] : null);
      if (!r.some((v, j) => j !== b.not && metin(v) !== '')) continue;
      const no = noDuzelt(al('no')), ad = metin(al('ad')), telHam = b.telefon != null ? telefonDuzelt(al('telefon')) : '', koy = metin(al('koy'));
      const telK = telefonKontrol(telHam), tel = telK.ok ? telK.deger : telHam;
      let ok = true;
      const yaz = (kod: string, s: string) => { h(kod, `Satır ${sn}${no ? ` (üye ${no})` : ''}: ${s}`); ok = false; };
      if (!no) yaz('no_bos', 'üye no boş.');
      else if (no.length > 20) yaz('no_uzun', `üye no en çok 20 karakter olabilir ("${no.slice(0, 24)}…").`);
      if (!ad) yaz('ad_bos', 'ad soyad boş.');
      else if (ad.length < 2) yaz('ad_bos', `ad soyad çok kısa ("${ad}").`);
      else if (ad.length > 80) yaz('ad_uzun', 'ad soyad en çok 80 karakter olabilir.');
      if (!telK.ok) yaz('tel_gecersiz', `telefon hatalı ("${telHam.slice(0, 24)}"): ${telK.hata}`);
      if (koy.length > 60) yaz('koy_uzun', 'köy en çok 60 karakter olabilir.');
      const tutar = (k: 'borc' | 'alacak') => {
        const v = sayiOku(al(k));
        if (v == null) return 0;
        const ad_ = k === 'borc' ? 'Borcu' : 'Alacağı';
        if (Number.isNaN(v)) { yaz('tutar', `${ad_} sütunu sayı değil ("${metin(al(k))}").`); return 0; }
        if (v < 0) { yaz('tutar_eksi', `${ad_} sütununa eksi tutar yazılmış; eksi işareti koymayın${k === 'borc' ? '' : ', üyenin borcuysa Borcu sütununa yazın'}.`); return 0; }
        if (v >= 100_000_000) { yaz('tutar_buyuk', `${ad_} tutarı çok büyük (${tl(v, 0)}).`); return 0; }
        return Math.round(v * 100) / 100;
      };
      const borc = tutar('borc'), alacak = tutar('alacak');
      if (borc > 0 && alacak > 0) yaz('iki_tutar', `hem borç (${tl(borc)}) hem alacak (${tl(alacak)}) yazılmış; yalnız birini yazın (ikisinin farkını).`);
      let sutKg = 0;
      const sv = sayiOku(al('sut'));
      if (sv != null) {
        if (Number.isNaN(sv)) yaz('sut_sayi', `süt sütunu sayı değil ("${metin(al('sut'))}").`);
        else if (sv < 0) yaz('sut_eksi', 'süt miktarı eksi olamaz.');
        else if (sv >= 10_000_000) yaz('sut_sayi', 'süt miktarı çok büyük.');
        else sutKg = Math.round(sv * 10) / 10;
      }
      const sat: AcilisSatir = { satir: sn, no, ad, telefon: tel || undefined, koy: koy || undefined, bakiye: Math.round((alacak - borc) * 100) / 100, sutKg, uye: noIle.get(no) };
      if (ok) satirlar.push(sat);
      if (no) hamlar.push({ s: sat, ok });
    }
  }

  // ---------- Aynı üye no dosyada birden çok ----------
  const tek: AcilisSatir[] = [];
  const grup = new Map<string, AcilisSatir[]>();
  // hatalı satırlar da sayılır: aynı numara hem hatalı hem doğru satırdaysa da bildirilir
  const hataliNo = new Set(hamlar.filter((x) => !x.ok).map((x) => x.s.no));
  for (const x of hamlar) grup.set(x.s.no, [...(grup.get(x.s.no) ?? []), x.s]);
  const ayniSatir: string[] = [];
  for (const [no, L] of grup) {
    if (L.length === 1) { if (!hataliNo.has(no)) tek.push(L[0]); continue; }
    if (hataliNo.has(no)) { h('no_tekrar', `Üye no ${no} dosyada ${L.length} kez var (satır ${L.map((s) => `${s.satir}: ${s.ad || 'adsız'}`).join('; ')}). Her üyeye ayrı numara verin.`); continue; }
    const imza = (s: AcilisSatir) => [adAnahtar(s.ad), s.telefon ?? '', adAnahtar(s.koy ?? ''), s.bakiye, s.sutKg].join('|');
    if (L.every((s) => imza(s) === imza(L[0]))) { tek.push(L[0]); ayniSatir.push(`Üye ${no}: satır ${L.map((s) => s.satir).join(', ')} aynı; bir kez alınacak.`); }
    else h('no_tekrar', `Üye no ${no} dosyada ${L.length} kez var ve bilgileri farklı (satır ${L.map((s) => `${s.satir}: ${s.ad}`).join('; ')}). Her üyeye ayrı numara verin.`);
  }
  tek.sort((a, b) => a.satir - b.satir);

  // ---------- Sistemdeki üyeyle karşılaştırma ----------
  const farklar: AcilisFark[] = [];
  const pasif: string[] = [], bakiyeVar: string[] = [], bakiyeFarkli: string[] = [], devirVar: string[] = [], sutCakisma: string[] = [], buyuk: string[] = [], cokSut: string[] = [], telTuhaf: string[] = [];
  let bakiyeAtla = 0, sutAtla = 0;
  for (const s of tek) {
    const u = s.uye;
    if (u) {
      if (adAnahtar(u.ad) !== adAnahtar(s.ad)) { h('ad_farkli', `Satır ${s.satir}: üye no ${s.no} sistemde "${u.ad}" adıyla kayıtlı, dosyada "${s.ad}" yazıyor. Numara yanlışsa düzeltin; isim değiştiyse önce uygulamada üyenin adını düzeltin.`); continue; }
      if (!u.aktif) pasif.push(`Satır ${s.satir}: ${s.no} – ${s.ad} kooperatiften ayrılmış (pasif). Bilgileri yazılır, üye pasif kalır.`);
      if (s.telefon && telAnahtar(s.telefon) !== telAnahtar(u.telefon ?? '')) farklar.push({ satir: s.satir, uye: u, alan: 'Telefon', sistem: u.telefon ?? '', dosya: s.telefon });
      if (s.koy && adAnahtar(s.koy) !== adAnahtar(u.koy ?? '')) farklar.push({ satir: s.satir, uye: u, alan: 'Köy', sistem: u.koy ?? '', dosya: s.koy });
      if (s.bakiye !== 0 && d.acilis.has(u.id)) {
        bakiyeAtla++;
        const v = d.acilis.get(u.id)!;
        if (Math.abs(v - s.bakiye) < 0.005) bakiyeVar.push(`${s.no} – ${s.ad}: ${bakiyeYaz(v)}`);
        else bakiyeFarkli.push(`Satır ${s.satir}: ${s.no} – ${s.ad} için sistemde ${bakiyeYaz(v)} yazılı, dosyada ${bakiyeYaz(s.bakiye)}. Sistemdeki değiştirilmez; değiştirmek için Finans'ta eski kaydı iptal edip yeniden yükleyin.`);
      }
      if (s.sutKg > 0 && d.devir?.has(u.id)) { sutAtla++; devirVar.push(`${s.no} – ${s.ad}: sistemde ${nf(d.devir.get(u.id)!, 1)} kg yazılı${Math.abs(d.devir.get(u.id)! - s.sutKg) >= 0.05 ? `, dosyada ${nf(s.sutKg, 1)} kg (sistemdeki kalır; üyenin sayfasından düzeltilebilir)` : ''}.`); }
      else if (s.sutKg > 0 && sut0.has(u.id)) sutCakisma.push(`Satır ${s.satir}: ${s.no} – ${s.ad} için ${tarihYaz(sut0.get(u.id)!)} tarihinde uygulamada günlük süt kaydı var; ayın sütü iki kez sayılır. Bu üyenin süt toplamını boş bırakın.`);
    }
    if (Math.abs(s.bakiye) >= BUYUK_BAKIYE) buyuk.push(`Satır ${s.satir}: ${s.no} – ${s.ad}: ${bakiyeYaz(s.bakiye)}`);
    if (s.sutKg > 0 && T.gun > 0 && s.sutKg / T.gun > GUNLUK_SUT_SINIR) cokSut.push(`Satır ${s.satir}: ${s.no} – ${s.ad}: ${nf(s.sutKg, 1)} kg (günde ortalama ${nf(s.sutKg / T.gun, 0)} kg)`);
    if (s.telefon) { const n = s.telefon.replace(/\D/g, '').length; if (n < 10 || n > 12) telTuhaf.push(`Satır ${s.satir}: ${s.no} – ${s.ad}: "${s.telefon}"`); }
  }
  const gecerli = tek.filter((s) => !s.uye || adAnahtar(s.uye.ad) === adAnahtar(s.ad));

  // ---------- Süt ve bakiye için genel koşullar ----------
  const paraVar = gecerli.some((s) => s.bakiye !== 0 || s.sutKg > 0);
  const sutVar = gecerli.some((s) => s.sutKg > 0);
  if (sutVar && !T.bitis) h('sut_ay_basi', 'Bugün ayın 1\'i; bu ayın sütü uygulamaya günlük girilecek. "Bu ayın sütü" sütununu boş bırakın.');
  if (paraVar && !d.finans) h('ek_yok', 'Devreden hesap için Supabase SQL Editor\'de 38. veritabanı dosyası (20270106000001_kooperatif_para.sql) çalıştırılmalı. Bakiye ve süt sütunlarını boş bırakırsanız yalnız üyeler yüklenir.');
  if (d.finans && paraVar && d.finans.baslangicAyarli && d.finans.baslangic < T.ayIso && d.finans.cari.some((c) => c.tur !== 'acilis' && c.adet > 0)) {
    h('hesap_baslamis', `Kooperatifin hesabı ${tarihYaz(d.finans.baslangic)} tarihinde başlamış ve kayıtları var. Devreden hesap yalnız hesabı yeni başlayan kooperatife yüklenir. Bakiye ve süt sütunlarını boş bırakırsanız yalnız üyeler yüklenir; bakiyeleri Finans › Devreden bakiye'den girebilirsiniz.`);
  }

  // ---------- Hata listesi ----------
  const HATA: [string, string][] = [
    ['no_bos', 'Üye no boş olan satırlar'], ['no_uzun', 'Üye no çok uzun'], ['ad_bos', 'Ad soyad boş veya eksik'], ['ad_uzun', 'Ad soyad çok uzun'],
    ['tel_gecersiz', 'Telefon hatalı'], ['koy_uzun', 'Köy adı çok uzun'], ['tutar', 'Tutar okunamadı'], ['tutar_eksi', 'Tutara eksi işareti konmuş'],
    ['tutar_buyuk', 'Tutar çok büyük'], ['iki_tutar', 'Hem borç hem alacak yazılmış'], ['sut_sayi', 'Süt miktarı okunamadı'], ['sut_eksi', 'Süt miktarı eksi'],
    ['no_tekrar', 'Aynı üye no birden çok kişide'], ['ad_farkli', 'Üye no sistemde başka isimle kayıtlı'], ['sut_ay_basi', 'Bugün ayın 1\'i'],
    ['ek_yok', 'Veritabanı dosyası eksik'], ['hesap_baslamis', 'Kooperatifin hesabı daha önce başlamış'],
  ];
  for (const [k, bas] of HATA) if (H[k]?.length) ekle('hata', k, bas, H[k]);
  if (sutCakisma.length) ekle('hata', 'sut_cakisma', 'Ayın sütü uygulamadaki günlük kayıtla çakışıyor', sutCakisma);

  // ---------- Yem sayfası ----------
  const yem: AcilisYem[] = [];
  if (yemSayfasi?.h) {
    const { satir: bs, b } = yemSayfasi.h;
    const L = yemSayfasi.s.satirlar;
    const yemAd = new Map(d.yemler.map((y) => [adAnahtar(y.ad), y]));
    const yh: string[] = [], gorulen = new Map<string, number>();
    for (let i = bs + 1; i < L.length; i++) {
      const r = L[i] ?? [], sn = i + 1;
      const ad = metin(r[b.yem!]), m = sayiOku(r[b.miktar!]);
      if (!ad && m == null) continue;
      if (m == null) continue; // miktarı boş: o yem yüklenmez
      const y = yemAd.get(adAnahtar(ad));
      if (!ad) { yh.push(`Yem satır ${sn}: yem adı boş.`); continue; }
      if (!y) { yh.push(`Yem satır ${sn}: "${ad}" uygulamadaki yem listesinde yok. Önce Depo bölümünde tanımlayın veya adını listedeki gibi yazın.`); continue; }
      if (Number.isNaN(m)) { yh.push(`Yem satır ${sn}: ${ad} miktarı sayı değil ("${metin(r[b.miktar!])}").`); continue; }
      if (m < 0) { yh.push(`Yem satır ${sn}: ${ad} miktarı eksi olamaz.`); continue; }
      if (m >= 10_000_000) { yh.push(`Yem satır ${sn}: ${ad} miktarı çok büyük.`); continue; }
      if (gorulen.has(y.id)) { yh.push(`Yem satır ${sn}: ${ad} dosyada iki kez var (satır ${gorulen.get(y.id)} ve ${sn}).`); continue; }
      gorulen.set(y.id, sn);
      yem.push({ satir: sn, yem: y, miktar: Math.round(m * 100) / 100 });
    }
    if (yh.length) ekle('hata', 'yem', 'Depodaki yem sayfasında hata', yh);
  }

  // ---------- Adaşlar ve aynı telefon (uyarı / bilgi) ----------
  type Kisi = { no: string; ad: string; koy?: string; tel?: string; dosyada: boolean };
  const kisiler = new Map<string, Kisi>();
  for (const u of d.uyeler) if (u.aktif) kisiler.set(u.no, { no: u.no, ad: u.ad, koy: u.koy, tel: u.telefon, dosyada: false });
  for (const s of gecerli) kisiler.set(s.no, { no: s.no, ad: s.ad, koy: s.koy ?? s.uye?.koy, tel: s.telefon ?? s.uye?.telefon, dosyada: true });
  const adGrup = new Map<string, Kisi[]>();
  for (const k of kisiler.values()) { const a = adAnahtar(k.ad); adGrup.set(a, [...(adGrup.get(a) ?? []), k]); }
  const adas: string[] = [], ayniKisi: string[] = [];
  for (const L of adGrup.values()) {
    if (L.length < 2 || !L.some((k) => k.dosyada)) continue;
    const yaz = `${L[0].ad}: ${L.map((k) => k.no + (k.koy ? ` (${k.koy})` : '')).join(', ')}`;
    const tel = new Map<string, Kisi[]>();
    for (const k of L) if (k.tel && telAnahtar(k.tel).length >= 7) tel.set(telAnahtar(k.tel), [...(tel.get(telAnahtar(k.tel)) ?? []), k]);
    const ayni = [...tel.values()].find((x) => x.length > 1);
    if (ayni) ayniKisi.push(`${L[0].ad}: ${ayni.map((k) => k.no).join(' ve ')} numaralarında aynı isim ve aynı telefon (${ayni[0].tel}). Aynı kişi iki kez yazılmış olabilir.`);
    else adas.push(yaz);
  }
  const telGrup = new Map<string, Kisi[]>();
  for (const k of kisiler.values()) if (k.tel && telAnahtar(k.tel).length >= 7) telGrup.set(telAnahtar(k.tel), [...(telGrup.get(telAnahtar(k.tel)) ?? []), k]);
  const ayniTel: string[] = [];
  for (const L of telGrup.values()) {
    if (L.length < 2 || !L.some((k) => k.dosyada) || new Set(L.map((k) => adAnahtar(k.ad))).size < 2) continue;
    ayniTel.push(`${L[0].tel}: ${L.map((k) => `${k.no} – ${k.ad}`).join(', ')}`);
  }

  // ---------- Uyarılar (onay ister) ----------
  if (ayniKisi.length) ekle('uyari', 'ayni_kisi', 'Aynı kişi iki kez yazılmış olabilir', ayniKisi, true);
  if (adas.length) ekle('uyari', 'adas', 'Aynı isimde birden çok üye (adaşlar)', [...adas, 'Üyeler numaralarıyla ayrılır. Gerçekten farklı kişilerse doğrudur; ayırt etmek için köylerini yazın.'], true);
  if (buyuk.length) ekle('uyari', 'buyuk', `${tl(BUYUK_BAKIYE, 0)} ve üzeri bakiye`, buyuk, true);
  if (cokSut.length) ekle('uyari', 'cok_sut', `Günde ortalama ${nf(GUNLUK_SUT_SINIR)} kg'dan fazla süt`, [...cokSut, `Süt toplamı ${sutAraligi(d.bugun)} arasının TOPLAMI olmalı (${T.gun} gün).`], true);
  if (pasif.length) ekle('uyari', 'pasif', 'Kooperatiften ayrılmış üyeler', pasif, true);
  if (d.finans && paraVar && d.sut.some((s) => s.tarih < T.ayIso)) {
    ekle('uyari', 'eski_sut', 'Uygulamada geçmiş aylara ait süt kaydı var',
      [`Hesap ${tarihYaz(T.ayIso)} tarihinde başlayacak; önceki ayların sütü hesaba katılmaz. Önceki ayların süt parası (ödenmediyse) devreden bakiyeye dahil edilmiş olmalı.`], true);
  }
  if (bakiyeFarkli.length) ekle('uyari', 'bakiye_farkli', 'Devreden bakiyesi zaten girilmiş üyeler (farklı tutar)', bakiyeFarkli);

  // ---------- Bilgiler ----------
  if (ayniSatir.length) ekle('bilgi', 'ayni_satir', 'Aynı satır birden çok kez yazılmış', ayniSatir);
  if (ayniTel.length) ekle('bilgi', 'ayni_tel', 'Aynı telefon birden çok üyede (aile aynı telefonu kullanıyor olabilir)', ayniTel);
  if (telTuhaf.length) ekle('bilgi', 'tel', 'Telefon numarası eksik veya fazla haneli görünüyor (yazıldığı gibi kaydedilir)', telTuhaf);
  if (bakiyeVar.length) ekle('bilgi', 'bakiye_var', 'Devreden bakiyesi zaten girilmiş üyeler (tekrar yazılmaz)', bakiyeVar);
  if (devirVar.length) ekle('bilgi', 'devir_var', 'Bu ayın sütü zaten girilmiş üyeler (tekrar yazılmaz)', devirVar);
  const dosyaNo = new Set(gecerli.map((s) => s.no));
  const yok = d.uyeler.filter((u) => u.aktif && !dosyaNo.has(u.no));
  if (yok.length && gecerli.length) ekle('bilgi', 'dosyada_yok', `Sistemde olup dosyada olmayan ${yok.length} üye değiştirilmez, silinmez`, yok.map((u) => `${u.no} – ${u.ad}`));
  if (yem.length) ekle('bilgi', 'yem_sayim', 'Depodaki yem sayım olarak yazılır; depo stoku bu sayılara eşitlenir', yem.map((y) => `${y.yem.ad}: ${nf(y.miktar, Number.isInteger(y.miktar) ? 0 : 2)} ${y.yem.birim}`));
  if (!gecerli.length && !yem.length && !B.some((x) => x.tur === 'hata')) ekle('hata', 'bos', 'Dosyada yüklenecek bilgi yok', ['Üyeler sayfasına en az bir üye yazın.']);

  const hesapli = gecerli.filter((s) => !(s.uye && d.acilis.has(s.uye.id)));
  const ozet: AcilisOzet = {
    uye: gecerli.length, yeni: gecerli.filter((s) => !s.uye).length, eslesen: gecerli.filter((s) => s.uye).length,
    borclu: hesapli.filter((s) => s.bakiye < 0).length, borc: r2(hesapli.reduce((t, s) => t + Math.max(0, -s.bakiye), 0)),
    alacakli: hesapli.filter((s) => s.bakiye > 0).length, alacak: r2(hesapli.reduce((t, s) => t + Math.max(0, s.bakiye), 0)),
    bakiyeAtla, sutUye: gecerli.filter((s) => s.sutKg > 0 && !(s.uye && d.devir?.has(s.uye.id))).length,
    sutKg: Math.round(gecerli.filter((s) => !(s.uye && d.devir?.has(s.uye.id))).reduce((t, s) => t + s.sutKg, 0) * 10) / 10, sutAtla, yem: yem.length, dosyadaYok: yok.length,
  };
  return { satirlar: gecerli, yem, bulgular: B, farklar, ozet, sutBitis: T.bitis ? isoD(T.bitis) : null, hataVar: B.some((x) => x.tur === 'hata') };
}

const r2 = (n: number) => Math.round(n * 100) / 100;
export const bakiyeYaz = (b: number) => (b < 0 ? `${tl(-b)} borç` : b > 0 ? `${tl(b)} alacak` : 'sıfır');
const tarihYaz = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Veritabanına gidecek veri (koop_acilis_yukle) */
export function acilisVerisi(s: AcilisSonuc, guncelle: boolean) {
  return {
    sut_bitis: s.satirlar.some((x) => x.sutKg > 0) ? s.sutBitis : null,
    guncelle,
    uyeler: s.satirlar.map((x) => ({ no: x.no, ad: x.ad, telefon: x.telefon ?? null, koy: x.koy ?? null, bakiye: x.bakiye || null, sut_kg: x.sutKg || null })),
    yem: s.yem.map((y) => ({ yem_id: y.yem.id, miktar: y.miktar })),
  };
}
export type AcilisVeri = ReturnType<typeof acilisVerisi>;
/** Sunucunun döndürdüğü sayılar */
export interface AcilisCevap { yeniUye: number; guncellenen: number; bakiye: number; bakiyeAtlanan: number; sut: number; sutAtlanan: number; yem: number }
export function acilisCevapMetni(c: AcilisCevap): string {
  const L = [c.yeniUye ? `${c.yeniUye} yeni üye` : '', c.bakiye ? `${c.bakiye} devreden bakiye` : '', c.sut ? `${c.sut} üyenin ayın sütü` : '', c.yem ? `${c.yem} yem sayımı` : '',
    c.guncellenen ? `${c.guncellenen} üyenin bilgisi güncellendi` : ''].filter(Boolean);
  return L.length ? 'Yüklendi: ' + L.join(', ') : 'Yeni bir şey yazılmadı (hepsi zaten kayıtlı)';
}

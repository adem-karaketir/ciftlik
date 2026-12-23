/**
 * Karşılaştırma aracının ortak kota defteri ve hesap doğrulaması. Defter klasöre değil bu bilgisayardaki kullanıcıya aittir:
 * hangi klasör ve hangi liste çalışırsa çalışsın aynı sayaçtan düşer. İçinde yalnız model adı, saat ve parça sayısı vardır.
 * Yalnız bu bilgisayarda bu araçla gönderilen istekleri sayar; canlı uygulamanın veya başka bilgisayarın kullanımını bilmez (onun için servisin kendi sınırı geçerlidir).
 */
import { createHash, randomUUID } from 'node:crypto';
import { copyFileSync, existsSync, linkSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { type Cagri, DEFTER_SURE, enDusuk, type Hesap, type Sinirlar } from './karsilastir-cekirdek.ts';

export interface Durus { zaman: number; neden: 'yuksek' | 'bildirmedi' | 'yetki' }
interface Defter { cagri: (Cagri & { id: number })[]; sinir: Record<string, Partial<Sinirlar>>; durus?: Durus }
const yasiyor = (pid: number): boolean => { try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; } };
const nesne = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const MODEL = /^[a-z0-9][\w./:-]{0,99}$/i, ALAN = new Set(['dkIstek', 'gunIstek', 'dkParca', 'gunParca']), ILK = Date.UTC(2026, 0, 1), KAYMA = 5 * 60_000;
const tam = (x: unknown, enAz: number): x is number => Number.isSafeInteger(x) && (x as number) >= enAz;
const zamanli = (x: unknown, simdi: number): boolean => tam(x, ILK) && x <= simdi + KAYMA;

/** Defterdeki her alan denetlenir; bozuk kayıt sıfır sayılmaz. Yanlış yoksa boş liste. */
export function defterHatasi(d: unknown, simdi: number): string[] {
  if (!nesne(d) || !Array.isArray(d.cagri) || !nesne(d.sinir)) return ['dosyanın biçimi yanlış'];
  const E: string[] = [], G = new Set<unknown>();
  d.cagri.forEach((c: unknown, i) => {
    if (!nesne(c)) { E.push(`çağrı ${i + 1}: kayıt okunamıyor`); return; }
    if (!tam(c.id, 1) || G.has(c.id)) E.push(`çağrı ${i + 1}: numara yok, bozuk veya tekrar ediyor`);
    G.add(c.id);
    if (typeof c.ad !== 'string' || !MODEL.test(c.ad)) E.push(`çağrı ${i + 1}: model adı bozuk`);
    if (!zamanli(c.zaman, simdi)) E.push(`çağrı ${i + 1}: tarih yok veya anlamsız`);
    if (!tam(c.parca, 0)) E.push(`çağrı ${i + 1}: parça sayısı bozuk`);
  });
  for (const [m, s] of Object.entries(d.sinir)) if (!MODEL.test(m) || !nesne(s) || Object.entries(s).some(([k, v]) => !ALAN.has(k) || !tam(v, 1))) E.push(`${m}: sınır bilgisi bozuk`);
  if (d.durus !== undefined && (!nesne(d.durus) || !zamanli(d.durus.zaman, simdi) || !['yuksek', 'bildirmedi', 'yetki'].includes(d.durus.neden as string))) E.push('duruş kaydı bozuk');
  return E;
}

export interface Kota {
  cagrilar(): Cagri[]; sinir(model: string): Partial<Sinirlar>;
  /** İstek gönderilmeden ÖNCE yazılır; program o anda kapansa bile tahmin edilen parça harcanmış sayılır */
  ayir(model: string, parca: number, zaman: number): number;
  bitir(id: number, parca: number): void;
  /** Eski ve yeni bildirimin düşük olanı tutulur */ sinirYaz(model: string, s: Partial<Sinirlar>): void;
  durus(): Durus | undefined; durusYaz(d: Durus | undefined): void; kapat(): void;
}
/** Kilit: içeriği yazılmış dosya tek adımda yerine bağlanır; iki süreçten yalnız biri alabilir. Sahibi ölmüş kilit, ikinci bir kilit altında devralınır. */
function kilitAl(kilit: string): string {
  const jeton = `${process.pid}:${randomUUID()}`, gecici = `${kilit}.${randomUUID()}`, nobet = kilit + '.devral';
  const bagla = (y: string): boolean => { try { linkSync(gecici, y); return true; } catch (e) { if ((e as NodeJS.ErrnoException).code === 'EEXIST') return false; throw e; } };
  const oku = (): string | null => { try { return readFileSync(kilit, 'utf8'); } catch { return null; } }, olu = (t: string) => { const pid = Number(t.split(':')[0]); return Number.isSafeInteger(pid) && pid > 0 && !yasiyor(pid); };
  const mesgul = () => new Error(`Başka bir karşılaştırma çalışıyor (${kilit}). Önce onun bitmesini bekleyin.`);
  writeFileSync(gecici, jeton, { mode: 0o600, flag: 'wx' });
  try {
    if (bagla(kilit)) return jeton;
    const t = oku();
    if (t !== null && !olu(t)) throw mesgul();
    if (!bagla(nobet)) throw new Error(`Eski kilit devralınıyor veya devralma yarıda kalmış (${nobet}). Çalışan karşılaştırma yoksa bu dosyayı silip yeniden deneyin.`);
    // Nöbet bizdeyken yeniden bakılır: araya giren sürecin yeni kilidi silinmesin
    try { const u = oku(); if (u !== null) { if (!olu(u)) throw mesgul(); rmSync(kilit); } if (!bagla(kilit)) throw mesgul(); return jeton; } finally { rmSync(nobet, { force: true }); }
  } finally { rmSync(gecici, { force: true }); }
}
/** Aynı anda tek deneme çalışır. Defter bozuksa sıfırdan başlamaz, nasıl kurtarılacağını söyleyip durur. */
export function kotaAc(yol: string, simdi: () => number = Date.now): Kota {
  const kilit = yol + '.kilit', jeton = kilitAl(kilit), benim = () => { try { return readFileSync(kilit, 'utf8') === jeton; } catch { return false; } };
  const birak = () => { if (benim()) rmSync(kilit, { force: true }); };
  try {
    let d: Defter = { cagri: [], sinir: {} };
    if (existsSync(yol)) {
      let E: string[];
      try { d = JSON.parse(readFileSync(yol, 'utf8')); E = defterHatasi(d, simdi()); } catch { E = ['dosya okunamıyor']; }
      if (E.length) throw new Error(`Kota defteri bozuk (${yol}); deneme başlamadı:\n- ${E.slice(0, 5).join('\n- ')}\nKurtarma: defteri silmeyin, başka adla saklayın. ${existsSync(yol + '.yedek') ? `Son sağlam hâli ${yol}.yedek; içinde son istek eksik olabilir. ` : ''}Son istekten sonra 24 saat geçmeden boş defterle başlamayın; günlük sınır yanlış hesaplanır.`);
    }
    const yaz = () => {
      if (!benim()) throw new Error(`Kota defterinin kilidi artık bu çalışmada değil (${kilit}); deneme durduruldu.`);
      if (existsSync(yol)) { copyFileSync(yol, yol + '.yedek.tmp'); renameSync(yol + '.yedek.tmp', yol + '.yedek'); }
      writeFileSync(yol + '.tmp', JSON.stringify(d, null, 1), { mode: 0o600 }); renameSync(yol + '.tmp', yol);
    };
    return {
      cagrilar: () => d.cagri, sinir: (m) => d.sinir[m] ?? {}, durus: () => d.durus,
      ayir(ad, parca, zaman) { d.cagri = d.cagri.filter((c) => c.zaman > zaman - DEFTER_SURE); const id = d.cagri.reduce((n, c) => Math.max(n, c.id), 0) + 1; d.cagri.push({ id, ad, zaman, parca }); yaz(); return id; },
      bitir(id, parca) { const c = d.cagri.find((x) => x.id === id); if (c) { c.parca = parca; yaz(); } },
      sinirYaz(m, s) { d.sinir[m] = Object.fromEntries(Object.entries(enDusuk(d.sinir[m] ?? {}, s)).filter(([, v]) => Number.isFinite(v))); yaz(); },
      durusYaz(x) { if (x) d.durus = x; else delete d.durus; yaz(); },
      kapat: birak,
    };
  } catch (e) { birak(); throw e; }
}

/** Anahtarın geri döndürülemez parmak izi; anahtarın kendisi veya bir parçası hiçbir yere yazılmaz */
export const anahtarIzi = (k: string): string => createHash('sha256').update('agrovia-groq-hesap-v1\0' + k.trim()).digest('hex').slice(0, 32);
/** Panel doğrulaması: işletme sahibinin ekran görüntülerinden elle yazılan dosya. Yoksa gerçek servise soru gitmez. */
export function hesapOku(yol: string): Hesap | null {
  if (!existsSync(yol)) return null;
  if (process.platform !== 'win32' && statSync(yol).mode & 0o077) throw new Error(`Hesap doğrulama dosyasını başkaları da açabiliyor. Önce: chmod 600 ${yol}`);
  try { return JSON.parse(readFileSync(yol, 'utf8')) as Hesap; } catch { throw new Error('Hesap doğrulama dosyası okunamıyor: ' + yol); }
}

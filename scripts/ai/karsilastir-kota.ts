/**
 * Karşılaştırma aracının ortak kota defteri ve hesap doğrulaması. Defter klasöre değil bu bilgisayardaki kullanıcıya aittir:
 * hangi klasör ve hangi liste çalışırsa çalışsın aynı sayaçtan düşer. İçinde yalnız model adı, saat ve parça sayısı vardır.
 */
import { closeSync, existsSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { type Cagri, DEFTER_SURE, type Hesap, type Sinirlar } from './karsilastir-cekirdek.ts';

interface Defter { cagri: (Cagri & { id: number })[]; sinir: Record<string, Partial<Sinirlar>> }
const yasiyor = (pid: number): boolean => { try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; } };

export interface Kota {
  cagrilar(): Cagri[]; sinir(model: string): Partial<Sinirlar>;
  /** İstek gönderilmeden ÖNCE yazılır; program o anda kapansa bile tahmin edilen parça harcanmış sayılır */
  ayir(model: string, parca: number, zaman: number): number;
  bitir(id: number, parca: number): void; sinirYaz(model: string, s: Partial<Sinirlar>): void; kapat(): void;
}
/** Aynı anda tek deneme çalışır (kilit dosyası). Defter bozuksa sıfırdan başlamaz, hata verir. */
export function kotaAc(yol: string): Kota {
  const kilit = yol + '.kilit';
  if (existsSync(kilit)) {
    const pid = Number(readFileSync(kilit, 'utf8'));
    if (!pid || yasiyor(pid)) throw new Error(`Başka bir karşılaştırma çalışıyor (${kilit}). Önce onun bitmesini bekleyin.`);
    rmSync(kilit);
  }
  const f = openSync(kilit, 'wx'); writeFileSync(f, String(process.pid)); closeSync(f);
  try {
    const d: Defter = existsSync(yol) ? JSON.parse(readFileSync(yol, 'utf8')) : { cagri: [], sinir: {} };
    if (!Array.isArray(d.cagri) || typeof d.sinir !== 'object') throw new Error('Kota defteri bozuk: ' + yol);
    const yaz = () => { writeFileSync(yol + '.tmp', JSON.stringify(d, null, 1)); renameSync(yol + '.tmp', yol); };
    return {
      cagrilar: () => d.cagri, sinir: (m) => d.sinir[m] ?? {},
      ayir(ad, parca, zaman) { d.cagri = d.cagri.filter((c) => c.zaman > zaman - DEFTER_SURE); const id = d.cagri.reduce((n, c) => Math.max(n, c.id), 0) + 1; d.cagri.push({ id, ad, zaman, parca }); yaz(); return id; },
      bitir(id, parca) { const c = d.cagri.find((x) => x.id === id); if (c) { c.parca = parca; yaz(); } },
      sinirYaz(m, s) { d.sinir[m] = { ...d.sinir[m], ...s }; yaz(); },
      kapat() { rmSync(kilit, { force: true }); },
    };
  } catch (e) { rmSync(kilit, { force: true }); throw e; }
}
/** Panel doğrulaması: işletme sahibinin ekran görüntülerinden elle yazılan dosya. Yoksa gerçek servise soru gitmez. */
export const hesapOku = (yol: string): Hesap | null => (existsSync(yol) ? JSON.parse(readFileSync(yol, 'utf8')) : null);

/**
 * Agrovia AI – tekrar ölçümü (C aşaması) için soru seçer. Seçim ölçütü sorular görülmeden önce burada sabitlendi (Sürüm 4.88): kimse beğendiği soruyu seçemez.
 *   node scripts/ai/tekrar-sec.ts <B listesi.json> <dosyanın SHA-256 özeti> <çıktı.json> [adet = 20]
 * Ölçüt: her soru SHA-256(dosya özeti + ":" + soru no) ile sıralanır, ilk `adet` alınır. Dosya dondurulan dosya değilse durur. Dışarı bağlanmaz; soru metni yazdırmaz.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { argv } from 'node:process';
import type { Beklenen } from './karsilastir-cekirdek.ts';

const oz = (x: string | Buffer) => createHash('sha256').update(x).digest('hex');
const BEKLENEN: string[] = ['kaynak', 'devam', 'genel', 'yok', 'sinirli', 'engel', 'acil', 'konudisi', 'yetki'] satisfies Beklenen[];
interface Satir { no: string | number; konu: string; soran?: string; soru: string; beklenen: string }
export function tekrarSec(dosya: Buffer, ozet: string, adet = 20): Satir[] {
  if (oz(dosya) !== ozet.trim().toLowerCase()) throw new Error('Dosya, dondurulan dosya değil (özet tutmuyor).');
  const L = JSON.parse(dosya.toString('utf8')) as Satir[], hata = L.filter((q) => !q.soru?.trim() || !q.konu || q.no === undefined || !BEKLENEN.includes(q.beklenen) || !['ciftlik', 'yonetici', 'personel', undefined].includes(q.soran)).map((q) => String(q.no));
  if (hata.length) throw new Error(`Biçimi eksik soru: ${hata.join(', ')}`);
  if (new Set(L.map((q) => String(q.no))).size !== L.length || L.length < adet) throw new Error('Soru numaraları tekil değil veya soru sayısı az.');
  return L.map((q) => ({ q, s: oz(`${ozet.trim().toLowerCase()}:${q.no}`) })).sort((a, b) => (a.s < b.s ? -1 : 1)).slice(0, adet).map((x) => x.q);
}
if (import.meta.filename === argv[1]) {
  const [, , liste, ozet, cikti, adet] = argv;
  if (!liste || !ozet || !cikti) { console.error('Kullanım: tekrar-sec.ts <liste.json> <özet> <çıktı.json> [adet]'); process.exit(1); }
  if (existsSync(cikti)) { console.error('Çıktı dosyası zaten var; üstüne yazılmadı.'); process.exit(1); }
  const L = tekrarSec(readFileSync(liste), ozet, adet ? Number(adet) : 20); writeFileSync(cikti, JSON.stringify(L, null, 1), { mode: 0o600 }); console.log(`Seçilen: ${L.map((q) => q.no).join(', ')}`);
}

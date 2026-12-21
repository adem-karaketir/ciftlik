/** Yem sayfasının ortak sabitleri ve hesapları (Sürüm 4.59'da Yem.tsx'ten ayrıldı). */
import { type Durum } from '../domain/besin';
import type { Veri } from '../data/kaynak';
import { type Seviye } from '../domain/stok';
import { grupTuketimi } from '../domain/yemOzet';
import { kgS, nf } from '../lib/format';
import { type Ton } from '../components/ui';
import type { FiyatKod, Yem as YemT, YemHareket } from '../domain/types';

/** Yem türleri (Sürüm 3.39: kaba yem saman, silaj ve kuru ot olarak ayrıldı; eski "Kaba yem" kayıtları "Diğer kaba yem" olarak sürer) */
export const YEM_GRUPLARI: { v: string; l: string; paket?: 'torba' | 'balya' | 'dokme' }[] = [
  { v: 'Süt yemi', l: 'Süt yemi' }, { v: 'Besi yemi', l: 'Besi yemi' }, { v: 'Buzağı yemi', l: 'Buzağı yemi' },
  { v: 'Saman', l: 'Saman (buğday, arpa…)', paket: 'balya' }, { v: 'Silaj', l: 'Silaj (mısır, ot…)', paket: 'dokme' },
  { v: 'Kuru ot / yonca', l: 'Kuru ot / yonca', paket: 'balya' }, { v: 'Kaba yem', l: 'Diğer kaba yem' },
  { v: 'Mineral / katkı', l: 'Mineral / katkı' }, { v: 'Diğer', l: 'Diğer' },
];
export const FIYAT_KALEMI: { kod: FiyatKod; ad: string }[] = [{ kod: 'sutyem', ad: 'Süt yemi' }, { kod: 'besiyem', ad: 'Besi yemi' }, { kod: 'buzyem', ad: 'Buzağı yemi' }];
export const SEVIYE_TON: Record<Seviye, Ton> = { Yeterli: 'ok', 'Sipariş planla': 'info', Kritik: 'warn', Acil: 'danger' };
export const TUR_AD: Record<YemHareket['tur'], string> = { alim: 'Alım', duzeltme: 'Sayım düzeltmesi', fire: 'Fire', iade: 'İade', tuketim: 'Tüketim' };

/** "1.200 kg (24 torba)" */
export const kgTorba = (kg: number, y: Pick<YemT, 'torbaKg' | 'balyaKg'>) =>
  `${kgS(kg)} kg` + (y.torbaKg ? ` (${nf(kg / y.torbaKg, kg / y.torbaKg < 10 && kg % y.torbaKg ? 1 : 0)} torba)` : y.balyaKg ? ` (${nf(kg / y.balyaKg)} balya)` : '');

/** Sürüm 4.49: hayvan bazlı yem açıksa hayvana özel rasyonlar (kapalıyken hiç kullanılmaz) */
export const ozelRasyonlar = (veri: Pick<Veri, 'isletme' | 'hayvanRasyon'>) => (veri.isletme.ayar.yemTakip === 'hayvan' ? veri.hayvanRasyon : undefined);
/** Gruplardaki aktif hayvan sayısı ve her yemin günlük tüketimi (rasyon × hayvan sayısı; özel rasyonlu hayvan kendi rasyonuyla) */
export const yemHesap = (veri: Veri) => grupTuketimi(veri.hayvanlar, veri.rasyon, ozelRasyonlar(veri));

export const DURUM_AD: Record<Durum, string> = { az: 'düşük', uygun: 'uygun', fazla: 'yüksek' };
export const f1 = (n: number, k = 1) => nf(n, k);

export const isoKey = (d: Date) => d.getTime();

/* ---------- Rasyon önerisi (Sürüm 4.50) ---------- */

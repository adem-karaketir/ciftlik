/**
 * Para yazarken fazladan sıfır (Sürüm 5.29): alacaktan çok ödeme, borçtan çok tahsilat kaydetmeden önce sorulur.
 * Tutarın kendisi engellenmez; yalnız "Emin misiniz?" için cümle döner (sorulacak bir şey yoksa null).
 * Olağan işlerde sorulmaz: avans ay sonu alacağını geçebilir, alacaklı üye yem parasını elden ödeyebilir; bunlarda yalnız COK üstü sorulur.
 */
import { tl } from '../lib/format';

const PAY = 1; // kuruş yuvarlaması için
const COK = 50_000;

/** Kooperatif › cari: bakiye artı ise üye alacaklı */
export function cariSorusu(tur: string, ad: string, bakiye: number, tutar: number): string | null {
  const alacak = Math.max(0, bakiye), borc = Math.max(0, -bakiye);
  if (tutar > alacak + (tur === 'odeme' ? PAY : tur === 'avans' ? COK : Infinity))
    return `${ad}: ${alacak ? `alacağı ${tl(alacak)}` : borc ? `alacağı yok, ${tl(borc)} borcu var` : 'alacağı yok'}. Siz ${tl(tutar)} ${tur === 'avans' ? 'avans' : 'ödeme'} yazdınız. Kaydederseniz üye kooperatife ${tl(tutar - bakiye)} borçlu olur. Tutar doğru mu?`;
  if (tur === 'tahsilat' && tutar > borc + (borc ? PAY : COK))
    return `${ad}: ${borc ? `borcu ${tl(borc)}` : 'borcu yok'}. Siz ${tl(tutar)} tahsilat yazdınız. Tutar doğru mu?`;
  return null;
}

/** Çiftçi › Finans: bakiye artı ise çiftçi kooperatiften alacaklı */
export function ciftciSorusu(tur: string, bakiye: number, tutar: number): string | null {
  const alacak = Math.max(0, bakiye), borc = Math.max(0, -bakiye);
  if (tur === 'tahsil' && tutar > alacak + (alacak ? PAY : COK)) return `${alacak ? `Kooperatiften alacağınız ${tl(alacak)}` : 'Kooperatiften alacağınız görünmüyor'}. Siz ${tl(tutar)} aldım yazdınız. Tutar doğru mu?`;
  if (tur === 'odeme' && tutar > borc + (borc ? PAY : COK)) return `${borc ? `Kooperatife borcunuz ${tl(borc)}` : 'Kooperatife borcunuz görünmüyor'}. Siz ${tl(tutar)} ödedim yazdınız. Tutar doğru mu?`;
  return null;
}

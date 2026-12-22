/** Agrovia ürünleri: liste, kimin hangisine girebileceği ve ürüne geçiş. Ürün seçim ekranı (Hub) ve üstteki ürün menüsü (UrunMenusu) buradan okur. */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Cpu, Stethoscope, Truck, type LucideIcon } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { InekIkon } from './InekIkon';
import { koopAtla, koopBilgisiGetir, koopOnbellek } from '../data/koopKaynak';
import { urunSecimiYaz } from '../lib/urunSecim';
import type { Kooperatif } from '../domain/kooperatif';

/** Yönetici ve deneme modunda paneli sütçünün gözünden açar (Kooperatif.tsx) */
const MILK_YOLU = '/kooperatif?milk=1';
export type Yol = '/' | '/kooperatif' | typeof MILK_YOLU | '/hub/vet' | '/hub/sense';
export type UrunId = 'farm' | 'coop' | 'milk' | 'vet' | 'sense';
export const URUNLER: { id: UrunId; ad: string; alt: string; ne: string; I: LucideIcon | typeof InekIkon; foto: string; yol: Yol; yakinda?: true }[] = [
  { id: 'farm', ad: 'Agrovia Farm', alt: 'Çiftlik Yönetimi', ne: 'Süt, besi, hayvan, yem, sağlık ve finans', I: InekIkon, foto: 'hub-farm', yol: '/' },
  { id: 'coop', ad: 'Agrovia Coop', alt: 'Kooperatif Yönetimi', ne: 'Üyeler, süt alımı, depo ve hesaplar', I: Building2, foto: 'hub-coop', yol: '/kooperatif' },
  { id: 'milk', ad: 'Agrovia Milk', alt: 'Süt Toplama Yönetimi', ne: 'Güzergâh, süt alımı ve teslimat', I: Truck, foto: 'hub-milk', yol: MILK_YOLU },
  { id: 'vet', ad: 'Agrovia Vet', alt: 'Veteriner Yönetimi', ne: 'Muayene, tedavi ve aşı takibi', I: Stethoscope, foto: 'hub-vet', yol: '/hub/vet', yakinda: true },
  { id: 'sense', ad: 'Agrovia Sense', alt: 'Akıllı Çiftlik Teknolojileri', ne: 'Sensör ve cihaz yönetimi', I: Cpu, foto: 'hub-sense', yol: '/hub/sense', yakinda: true },
];

/** Kart/menü yalnız yönlendirir, yetki vermez: ne görüleceğine o ekranın kendi kontrolleri ve veritabanı (RLS) karar verir. */
export function urunEngeli(koop: Kooperatif | null, demo: boolean): Partial<Record<UrunId, string | false>> {
  // Kooperatif panelindeki "Çiftlik uygulamasına geç" düğmesiyle aynı kural: çalışan hesabı çiftliğe geçmez
  const ciftlikVar = !koop || (koop.rol === 'yonetici' && koop.ana !== false);
  // Kooperatifin yönetimi yöneticinindir (Coop); sütçünün işi Milk'tir. İkisi de aynı kooperatif kayıtlarını kullanır.
  return {
    farm: !ciftlikVar && 'Çiftlik hesabı gerekli',
    coop: !demo && (!koop ? 'Kooperatif hesabı gerekli' : koop.rol !== 'yonetici' && 'Yönetici hesabı gerekli'),
    milk: !demo && !koop && 'Kooperatif hesabı gerekli',
  };
}

/** Hesabın kooperatif bilgisi (undefined: henüz bilinmiyor; deneme modunda null) ve ürüne geçiş */
export function useUrunler() {
  const { oturum } = useApp();
  const nav = useNavigate();
  const demo = !!oturum?.demo, uid = demo ? undefined : oturum?.id;
  const [koop, setKoop] = useState<Kooperatif | null | undefined>(() => (demo ? null : koopOnbellek(uid)));
  useEffect(() => {
    if (demo) { setKoop(null); return; }
    if (!uid) return;
    let iptal = false;
    void koopBilgisiGetir(uid).then((k) => { if (!iptal) setKoop(k); });
    return () => { iptal = true; };
  }, [uid, demo]);
  const git = (yol: Yol) => {
    if (!yol.startsWith('/hub')) { urunSecimiYaz(true); if (koop) koopAtla(yol === '/'); }
    nav(yol);
  };
  return { koop, demo, git };
}

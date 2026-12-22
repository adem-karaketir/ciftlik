/**
 * Agrovia Hub: bütün Agrovia ürünlerinin seçim ekranı. Farm kartı mevcut çiftlik uygulamasını, Coop kartı mevcut kooperatif panelini açar.
 * Süt ve besi ayrı çiftlik değildir; ikisi de aynı çiftliğin içindedir (sahibin kararı, 22 Aralık 2026).
 * Kart yalnız yönlendirir, yetki vermez: ne görüleceğine her zaman o ekranın kendi kontrolleri ve veritabanı (RLS) karar verir.
 * Yeni ürün eklemek için URUNLER dizisine bir satır yazılır.
 */
import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, Cpu, Stethoscope, Tractor, Truck, type LucideIcon } from 'lucide-react';
import { MARKA, useApp } from '../state/AppContext';
import { koopAtla, koopBilgisiGetir } from '../data/koopKaynak';
import { OrnekSeridi } from '../components/OrnekSeridi';
import { SayfaIskeleti } from '../components/SayfaIskeleti';
import type { Kooperatif } from '../domain/kooperatif';
import '../styles/hub.css';

type UrunId = 'farm' | 'coop' | 'milk' | 'vet' | 'sense';
const URUNLER: { id: UrunId; ad: string; alt: string; ne: string; I: LucideIcon; foto: string; yol?: '/' | '/kooperatif' }[] = [
  { id: 'farm', ad: 'Agrovia Farm', alt: 'Çiftlik Yönetimi', ne: 'Süt, besi, hayvan, yem, sağlık ve finans', I: Tractor, foto: 'bb-yem-1280', yol: '/' },
  { id: 'coop', ad: 'Agrovia Coop', alt: 'Kooperatif Yönetimi', ne: 'Üyeler, süt alımı, depo ve hesaplar', I: Building2, foto: 'hub-coop', yol: '/kooperatif' },
  { id: 'milk', ad: 'Agrovia Milk', alt: 'Süt Toplama Yönetimi', ne: 'Güzergâh, süt alımı ve teslimat', I: Truck, foto: 'hub-milk' },
  { id: 'vet', ad: 'Agrovia Vet', alt: 'Veteriner Yönetimi', ne: 'Muayene, tedavi ve aşı takibi', I: Stethoscope, foto: 'bb-saglik-800' },
  { id: 'sense', ad: 'Agrovia Sense', alt: 'Akıllı Çiftlik Teknolojileri', ne: 'Sensör ve cihaz yönetimi', I: Cpu, foto: 'hub-sense' },
];

export default function Hub() {
  const { oturum, oturumHazir, sifreGerekli } = useApp();
  const nav = useNavigate();
  const [koop, setKoop] = useState<Kooperatif | null | undefined>(undefined);
  const demo = !!oturum?.demo, uid = oturum?.id;
  useEffect(() => {
    if (!uid || demo) return;
    let iptal = false;
    void koopBilgisiGetir(uid).then((k) => { if (!iptal) setKoop(k); });
    return () => { iptal = true; };
  }, [uid, demo]);
  if (!oturumHazir) return <SayfaIskeleti kabuk={false} />;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (!oturum) return <Navigate to="/giris" replace />;
  if (!demo && koop === undefined) return <SayfaIskeleti kabuk={false} />;
  if (koop?.kapali) return <Navigate to="/kooperatif" replace />;
  // Kooperatif panelindeki "Çiftlik uygulamasına geç" düğmesiyle aynı kural: çalışan hesabı çiftliğe geçmez
  const ciftlikVar = !koop || (koop.rol === 'yonetici' && koop.ana !== false);
  const acik: Partial<Record<UrunId, boolean>> = { farm: ciftlikVar, coop: demo || !!koop };
  const git = (yol: '/' | '/kooperatif') => { if (koop) koopAtla(yol === '/'); nav(yol); };
  return (
    <div className="hub">
      <header className="hub-ust"><img src={MARKA.amblem} alt="" width={40} height={40} /><b>{MARKA.ad}</b></header>
      <main id="main">
        <OrnekSeridi />
        <h1>Agrovia ürünleri</h1>
        <p className="hub-soru">Bugün hangi alanda çalışmak istersiniz?</p>
        <div className="hub-kartlar">
          {URUNLER.map(({ id, ad, alt, ne, I, foto, yol }) => {
            const ac = !!yol && !!acik[id];
            const durum = !yol ? 'Yakında' : ac ? null : id === 'coop' ? 'Kooperatif hesabı gerekli' : 'Çiftlik hesabı gerekli';
            const ic = <>
              <img src={`/foto/${foto}.webp`} alt="" />
              {durum && <span className="hub-durum">{durum}</span>}
              <span className="hub-yazi">
                <span className="hub-ad"><span className="hub-ikon"><I aria-hidden /></span><b>{ad}</b>{ac && <ArrowRight className="hub-ok" aria-hidden />}</span>
                <span>{alt}</span><small>{ne}</small>
              </span></>;
            return ac ? <button key={id} type="button" className={`hub-kart ${id}`} onClick={() => git(yol)}>{ic}</button>
              : <div key={id} className={`hub-kart kapali ${id}`}>{ic}</div>;
          })}
        </div>
      </main>
    </div>
  );
}

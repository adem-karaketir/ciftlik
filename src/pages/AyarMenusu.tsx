import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BadgeCheck, BellRing, ChevronRight, GraduationCap, Handshake, IdCard, List, Milk, SlidersHorizontal, Type, UserRound, Users, type LucideIcon } from 'lucide-react';

import { useModDegistir } from '../components/BasitParca';

/**
 * Sürüm 5.9: Ayarlar telefonda uzun tek sayfa yerine kısa bir menüdür; dokunulan bölüm tek başına açılır (/ayarlar?bolum=…).
 * Bilgisayarda bütün bölümler eskisi gibi yan yana durur. ?bolum=hepsi telefonda da hepsini gösterir.
 */
export type AyarBolum = 'isletme' | 'hesap' | 'gorunum' | 'kullanicilar' | 'kooperatif' | 'bildirim' | 'tank' | 'gelismis' | 'abonelik' | 'yardim';
export const AYAR_MENU: [AyarBolum, string, string, LucideIcon][] = [
  ['gorunum', 'Yazı boyutu ve görünüm', 'Yazıları büyütün, renkleri seçin', Type],
  ['hesap', 'Hesabım', 'Adım, telefonum, şifrem', UserRound],
  ['isletme', 'Uygulama ve işletme', 'İşletme adı, konum, süt alıcısı', IdCard],
  ['kullanicilar', 'Kullanıcılar', 'Personel ekleyin, yetki verin', Users],
  ['kooperatif', 'Kooperatifim', 'Davet koduyla kooperatife bağlanın', Handshake],
  ['bildirim', 'Telefona bildirim', 'Hatırlatmalar telefonunuza gelsin', BellRing],
  ['tank', 'Süt tankı ve üreme süreleri', 'Tank kapasitesi, gebelik ve kuru dönem', Milk],
  ['gelismis', 'Gelişmiş ayarlar', 'Takip yöntemi, görevler, besi', SlidersHorizontal],
  ['abonelik', 'Abonelik', 'Paketiniz ve deneme süreniz', BadgeCheck],
  ['yardim', 'Yardım ve rehber', 'Başlangıç rehberini açın', GraduationCap],
];
const GENIS = '(min-width:960px)';

export function useAyarBolum(gizli: AyarBolum[]) {
  const [sp, setSp] = useSearchParams();
  const [genis, setGenis] = useState(() => !!window.matchMedia?.(GENIS).matches);
  useEffect(() => {
    const m = window.matchMedia?.(GENIS); if (!m) return;
    const f = () => setGenis(m.matches);
    // Eski Safari (13 ve öncesi) yalnız addListener bilir
    if (!m.addEventListener) { m.addListener(f); return () => m.removeListener(f); }
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  const ham = sp.get('bolum');
  const satir = AYAR_MENU.find(([k]) => k === ham && !gizli.includes(k));
  const hepsi = genis || ham === 'hepsi';
  // Bölüm değişince sayfa baştan görünsün; bilgisayarda bağlantının gösterdiği karta gidilsin
  useEffect(() => {
    if (genis && ham) document.getElementById('ayar-' + ham)?.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
  }, [ham, genis]);
  return { menu: !hepsi && !satir, baslik: !hepsi && satir ? satir[1] : 'Ayarlar', goster: (b: AyarBolum) => hepsi || satir?.[0] === b, ac: (b: AyarBolum | 'hepsi') => setSp({ bolum: b }) };
}

/** Ayarların en üstünde: büyük düğmeli sade görünüme geçiş (Sürüm 5.25) */
export function BasitGec() {
  const degistir = useModDegistir();
  return <div className="basit-gec"><p><b>Basit görünüm</b> Büyük yazı, dört büyük düğme. Yaşlı veya telefona yeni alışan kişiler için. Kayıtlar aynıdır, yalnız sizin ekranınız değişir.</p>
    <button className="btn primary block" onClick={() => degistir(true)}>Basit görünüme geç</button></div>;
}

export function AyarMenusu({ gizli, ac }: { gizli: AyarBolum[]; ac: (b: AyarBolum | 'hepsi') => void }) {
  return (
    <>
      <BasitGec />
      <nav className="menu ayar-menu" aria-label="Ayar bölümleri">
        {AYAR_MENU.filter(([k]) => !gizli.includes(k)).map(([k, ad, alt, I]) => (
          <button key={k} onClick={() => ac(k)}>
            <span className="mi"><I aria-hidden /></span>
            <span><span className="mt">{ad}</span><span className="ms2">{alt}</span></span>
            <ChevronRight aria-hidden />
          </button>
        ))}
      </nav>
      <button className="btn block" onClick={() => ac('hepsi')}><List aria-hidden />Bütün ayarları göster</button>
    </>
  );
}

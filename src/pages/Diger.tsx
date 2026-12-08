import { useNavigate } from 'react-router-dom';
import { BadgeCheck, BellRing, ChartColumn, ChevronRight, CircleHelp, ClipboardList, History, Handshake, Heart, Library, Network, Scale, Settings, Store, Syringe, Tag, Wheat, type LucideIcon } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';

const MENU: [string, string, string, LucideIcon, string, string | null][] = [
  ['koop', 'Kooperatif karnesi ve ekstre', 'Aylık karne, devir zinciri, ekstre', Handshake, '', null],
  ['fiyat', 'Fiyat listesi', 'Süt ₺/kg • yemler ₺/torba • dana karkas ₺/kg', Tag, 'earth', null],
  ['soy', 'Soy ağacı', 'Anne, baba, büyükanne-büyükbaba, yavrular', Network, '', null],
  ['ureme', 'Üreme ve doğum', 'Kızgınlık, tohumlama, gebelik, buzağı', Heart, '', null],
  ['saglik', 'Aşı ve ilaç', 'Aşı takvimi, tedavi, bekleme süreleri', Syringe, '', null],
  ['yem', 'Yem ve rasyon', 'Stok, rasyon, kalan gün, sipariş', Wheat, 'earth', null],
  ['besi', 'Besi', 'Tartım, günlük kilo artışı, tahmini değer', Scale, 'earth', null],
  ['gorevler', 'Görevler', 'İş ver, yapılanları takip et', ClipboardList, '', null],
  ['islem-gecmisi', 'İşlem geçmişi', 'Kim, ne zaman, ne yaptı (yalnız sahip)', History, 'earth', null],
  ['rapor', 'Raporlar', 'Süt, hayvan, üreme, sağlık, cari, yem • CSV', ChartColumn, '', null],
  ['bilgi', 'Bilgi bankası', 'Kızgınlık, doğum, buzağı, mastitis, sağım, rasyon', Library, '', null],
  ['yardim', 'Yardım ve rehber', 'Nasıl yapılır, sözlük, başlangıç rehberi', CircleHelp, 'earth', null],
  ['ayarlar', 'Ayarlar', 'İşletme, tema, takip modları', Settings, 'earth', null],
  ['abonelik', 'Abonelik', 'Paketiniz, deneme süresi, paketler', BadgeCheck, '', null],
  ['yonetim', 'Yönetim paneli', 'Özet, işletmeler, abonelikler, duyurular (yalnız siz)', Store, 'info', null],
];

export function Diger() {
  const nav = useNavigate();
  const { toast } = useApp();
  const { veri: { isletme: { rol, ayar: { gorev, besi } }, abonelik } } = useVeri();
  return (
    <>
      <div className="page-title"><h1>Diğer</h1></div>
      <nav className="menu" aria-label="Diğer modüller">
        {MENU.filter(([k]) => (k !== 'islem-gecmisi' || rol === 'sahip') && (k !== 'besi' || besi) && (k !== 'abonelik' || (!!abonelik && rol !== 'personel')) && (k !== 'yonetim' || !!abonelik?.platformYonetici))
          .map((m): typeof m => (m[0] === 'gorevler' && !gorev ? ['gorevler', 'Hatırlatmalar', 'Doğum, gebelik kontrolü, sütten kesme, yem siparişi', BellRing, '', null] : m))
          .map(([k, t, s, I, c, asama]) => (
          <button key={k} onClick={() => (asama ? toast(`${t}: ${asama}'de eklenecek`) : nav(k === 'koop' ? '/finans' : '/' + k))}>
            <span className={`mi ${c}`}><I aria-hidden /></span>
            <span><span className="mt">{t}</span><br /><span className="ms2">{s}{asama ? ` • ${asama}` : ''}</span></span>
            <ChevronRight aria-hidden />
          </button>
        ))}
      </nav>
    </>
  );
}

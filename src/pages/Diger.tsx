import { useNavigate } from 'react-router-dom';
import { BadgeCheck, Building2, BellRing, ChartColumn, ChevronRight, CircleHelp, ClipboardList, History, Handshake, Heart, LayoutGrid, Library, MessageCircleQuestion, Network, Scale, Settings, Sparkles, Store, Syringe, Tag, Wheat, type LucideIcon } from 'lucide-react';
import { demoMode } from '../lib/supabase';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { useAsistanDurum } from '../data/asistan';
import { koopAtla, koopOnbellek } from '../data/koopKaynak';

const MENU: [string, string, string, LucideIcon, string, string | null][] = [
  ['koop', 'Kooperatif karnesi', 'Aylık karne, devir zinciri, ekstre', Handshake, '', null],
  ['fiyat', 'Fiyat listesi', 'Süt ₺/kg • yemler ₺/torba • dana karkas ₺/kg', Tag, 'earth', null],
  ['soy', 'Soy ağacı', 'Anne, baba, büyükanne-büyükbaba, yavrular', Network, '', null],
  ['ureme', 'Üreme ve doğum', 'Kızgınlık, tohumlama, gebelik, buzağı', Heart, '', null],
  ['saglik', 'Aşı ve ilaç', 'Aşı takvimi, tedavi, bekleme süreleri', Syringe, '', null],
  ['yem', 'Yem ve rasyon', 'Stok, rasyon, kalan gün, sipariş', Wheat, 'earth', null],
  ['besi', 'Besi', 'Tartım, günlük kilo artışı, tahmini değer', Scale, 'earth', null],
  ['gorevler', 'Görevler', 'İş ver, yapılanları takip et', ClipboardList, '', null],
  ['islem-gecmisi', 'İşlem geçmişi', 'Kim, ne zaman, ne yaptı (yalnız sahip)', History, 'earth', null],
  ['rapor', 'Raporlar', 'Süt, hayvan, üreme, buzağı, sağlık, cari, yem • Excel', ChartColumn, '', null],
  ['asistan', 'Agrovia AI', 'Hayvancılık ve uygulama hakkında soru sorun', Sparkles, '', null],
  ['sor', 'Çiftliğime sor (deneme)', 'Kendi kayıtlarınızdan cevap', MessageCircleQuestion, '', null],
  ['bilgi', 'Bilgi bankası', 'Kızgınlık, doğum, buzağı, mastitis, sağım, rasyon', Library, '', null],
  ['yardim', 'Yardım ve rehber', 'Nasıl yapılır, sözlük, başlangıç rehberi', CircleHelp, 'earth', null],
  ['ayarlar', 'Ayarlar', 'İşletme, tema, takip modları', Settings, 'earth', null],
  ['abonelik', 'Abonelik', 'Paketiniz, deneme süresi, paketler', BadgeCheck, '', null],
  ['hub', 'Agrovia ürünleri', 'Farm, Coop, Milk, Vet ve Sense', LayoutGrid, '', null],
  ['kooperatif', 'Kooperatif paneli', 'Üyeler ve süt alımı', Building2, 'info', null],
  ['yonetim', 'Yönetim paneli', 'Özet, işletmeler, abonelikler, duyurular (yalnız siz)', Store, 'info', null],
];

/** Menü grupları (3.72): uzun liste yerine dört başlık; simgeler eskisi gibi renkli. */
const GRUPLAR: [string, string[]][] = [
  ['Hayvan', ['ureme', 'saglik', 'soy', 'besi']],
  ['Yem ve fiyat', ['yem', 'fiyat']],
  ['Finans ve rapor', ['koop', 'rapor']],
  ['İşletme', ['hub', 'kooperatif', 'gorevler', 'asistan', 'sor', 'bilgi', 'islem-gecmisi', 'ayarlar', 'abonelik', 'yardim', 'yonetim']],
];

export function Diger() {
  const nav = useNavigate();
  const { toast } = useApp();
  const { veri: { isletme: { id, rol, ayar: { gorev, besi } }, abonelik } } = useVeri();
  const ai = useAsistanDurum({ id });
  const { oturum } = useApp();
  const koopVar = !!koopOnbellek(oturum?.id);
  const gorunur = MENU.filter(([k]) => (k !== 'asistan' || !!ai?.gorunur) && (k !== 'sor' || demoMode) && (k !== 'islem-gecmisi' || rol === 'sahip') && (k !== 'koop' || rol !== 'personel') && (k !== 'besi' || besi) && (k !== 'abonelik' || (!!abonelik && rol !== 'personel')) && (k !== 'yonetim' || !!abonelik?.platformYonetici) && (k !== 'kooperatif' || koopVar))
    .map((m): typeof m => (m[0] === 'gorevler' && !gorev ? ['gorevler', 'Hatırlatmalar', 'Doğum, gebelik kontrolü, sütten kesme, yem siparişi', BellRing, '', null] : m));
  return (
    <>
      <div className="page-title"><h1>Diğer</h1></div>
      {GRUPLAR.map(([ad, ks]) => {
        const L = ks.map((k) => gorunur.find((m) => m[0] === k)).filter((m): m is (typeof gorunur)[number] => !!m);
        if (!L.length) return null;
        return (
          <section key={ad} className="menu-grp" aria-label={ad}>
            <h2>{ad}</h2>
            <nav className="menu" aria-label={ad}>
              {L.map(([k, t, , I, c, asama]) => (
                <button key={k} onClick={() => (asama ? toast(`${t}: ${asama}'de eklenecek`) : (k === 'kooperatif' && koopAtla(false), nav(k === 'koop' ? '/finans' : '/' + k)))}>
                  <span className={`mi ${c}`}><I aria-hidden /></span>
                  <span className="mt">{t}</span>
                  <ChevronRight aria-hidden />
                </button>
              ))}
            </nav>
          </section>
        );
      })}
    </>
  );
}

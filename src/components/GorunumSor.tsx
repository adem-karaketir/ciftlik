/**
 * "Uygulama nasıl görünsün?" (Sürüm 5.26): herkese, çiftliğe sonradan katılan çalışana da, bir kez sorulur.
 * Basit seçilirse rehber açılmaz; Ayrıntılı seçilir veya pencere kapatılırsa ekran değişmez ve rehber önerilir. Örnek verilerde sorulmaz.
 */
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { tercihYaz, useTercihHam, useTercihHazir } from '../lib/tercih';
import { BottomSheet } from './BottomSheet';
import { useModDegistir } from './BasitParca';

export function useGorunumSorulsun() {
  const { veri } = useVeri();
  const hazir = useTercihHazir(), mod = useTercihHam('mod');
  return veri.kaynak === 'supabase' && hazir && !mod;
}

export function GorunumSor() {
  const app = useApp();
  const degistir = useModDegistir();
  // Olduğu sayfada kalır: bildirimle veya bağlantıyla gelen kişi yerini kaybetmez
  const kalsin = () => { void tercihYaz('mod', 'ayrintili'); app.toast('Sonra değiştirmek için: Ayarlar\'ın en üstü'); };
  return (
    <BottomSheet open title="Uygulama nasıl görünsün?" onClose={kalsin}>
      <div className="gs-iki">
        <button type="button" onClick={() => degistir(true)}><img src="/foto/gorunum-basit.webp" alt="" width={300} height={400} /><b>Basit</b><span>Büyük yazı, dört büyük düğme</span></button>
        <button type="button" onClick={kalsin}><img src="/foto/gorunum-ayrintili.webp" alt="" width={300} height={400} /><b>Ayrıntılı</b><span>Bütün işler, grafikler, raporlar</span></button>
      </div>
      <p className="gs-not">Kayıtlarınız ikisinde de aynıdır. İstediğiniz zaman Ayarlar'dan değiştirirsiniz.</p>
    </BottomSheet>
  );
}

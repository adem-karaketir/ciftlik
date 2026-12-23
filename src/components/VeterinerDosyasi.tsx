/** Veteriner dosyası (deneme, yalnız örnek modda): kişi önce metnin tamamını görür, sonra isterse kopyalar. Uygulama hiçbir yere göndermez. */
import { useState } from 'react';
import { Copy } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { dosyaMetni, veterinerDosyasi } from '../domain/veterinerDosya';
import type { Hayvan } from '../domain/types';
import { useApp } from '../state/AppContext';
import { BottomSheet } from './BottomSheet';

export function VeterinerDosyasi({ a, kapat }: { a: Hayvan; kapat: () => void }) {
  const { veri } = useVeri(), { toast } = useApp(), [notlar, setNotlar] = useState(false), d = veterinerDosyasi(a, veri, notlar);
  const kopyala = async () => { try { await navigator.clipboard.writeText(dosyaMetni(d)); toast('Metin kopyalandı; veterinerinize yapıştırıp gönderebilirsiniz'); } catch { toast('Kopyalanamadı; ekranı gösterebilirsiniz'); } };
  return (
    <BottomSheet open title={`Veteriner dosyası • ${d.baslik}`} onClose={kapat}>
      <p className="muted">Son 90 günün kayıtları ve son aşılar. Teşhis veya öneri içermez.</p>
      {d.bolumler.map((b) => <section key={b.ad} className="vet-bolum"><h3>{b.ad}</h3>{b.satirlar.length ? <ul>{b.satirlar.map((s) => <li key={s}>{s}</li>)}</ul> : <p className="muted">{b.bos}</p>}</section>)}
      {d.notSayi > 0 && <label className="vet-not"><input type="checkbox" checked={notlar} onChange={(e) => setNotlar(e.target.checked)} />Yazdığım {d.notSayi} notu da ekle (içinde kişi adı veya ücret olabilir)</label>}
      <button className="btn primary block" onClick={() => void kopyala()}><Copy aria-hidden />Metni kopyala</button>
    </BottomSheet>
  );
}

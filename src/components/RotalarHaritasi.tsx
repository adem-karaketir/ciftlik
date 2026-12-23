/**
 * Sürüm 4.05: bütün rotaların tek haritası (Rotalar sayfasının üstü). Her rota toplayıcısının renginde, durakları
 * uğrama sırasıyla numaralı ve kesik çizgiyle birleşik; bugün sütü alınan durak dolu, sıradaki durak vurgulu.
 * Bir rotaya (çizgi veya durak) dokununca o rota öne çıkar, ötekiler soluklaşır; harita o rotaya yaklaşır.
 * Leaflet + OpenStreetMap (RotaHaritasi ile aynı karolar); ayrı yüklenir.
 */
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { KARO_ADRESI } from './KonumHaritasi';
import type { RotaHaritaDurak } from './RotaHaritasi';

export interface HaritaRota { id: string; ad: string; renk: string; durum: string; duraklar: RotaHaritaDurak[] }
const kac = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export default function RotalarHaritasi({ rotalar, secili, sec }: { rotalar: HaritaRota[]; secili: string; sec: (id: string) => void }) {
  const kutu = useRef<HTMLDivElement>(null);
  const harita = useRef<L.Map | null>(null);
  const katman = useRef<L.LayerGroup | null>(null);
  const sinir = useRef<L.LatLngBounds | null>(null);
  const secRef = useRef(sec);
  secRef.current = sec;
  const sonCerceve = useRef('');
  // üst bileşen her çizimde yeni dizi verir: yalnız içerik değişince yeniden çizilir, yalnız rota/seçim değişince yeniden sığdırılır
  const veri = JSON.stringify(rotalar);
  const cerceve = secili + '|' + rotalar.map((r) => r.id + ':' + r.duraklar.length).join(',');
  const sigdir = () => {
    const m = harita.current, el = kutu.current;
    if (!m || !el || !sinir.current || !el.clientWidth || !el.clientHeight) return;
    m.invalidateSize();
    m.fitBounds(sinir.current, { padding: [28, 28], maxZoom: 15, animate: false });
  };

  useEffect(() => {
    if (!kutu.current || harita.current) return;
    const m = L.map(kutu.current, { scrollWheelZoom: false, zoomSnap: 0.25 });
    L.tileLayer(KARO_ADRESI, { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> katkıcıları' }).addTo(m);
    m.attributionControl.setPrefix(false);
    m.setView([39.0, 35.0], 6);
    katman.current = L.layerGroup().addTo(m);
    harita.current = m;
    const ro = new ResizeObserver(() => sigdir());
    ro.observe(kutu.current);
    return () => { ro.disconnect(); m.stop(); m.remove(); harita.current = null; katman.current = null; };
  }, []);

  useEffect(() => {
    const m = harita.current, g = katman.current;
    if (!m || !g) return;
    g.clearLayers();
    const hepsi: [number, number][] = [];
    const secilen: [number, number][] = [];
    // seçili rota en üstte çizilsin
    const sirali = [...rotalar].sort((a, b) => Number(a.id === secili) - Number(b.id === secili));
    for (const r of sirali) {
      const soluk = !!secili && r.id !== secili;
      const yol = r.duraklar.map((d) => [d.lat, d.lng] as [number, number]);
      hepsi.push(...yol);
      if (r.id === secili) secilen.push(...yol);
      if (yol.length > 1) {
        L.polyline(yol, { color: r.renk, weight: r.id === secili ? 6 : 4, opacity: soluk ? 0.2 : 0.8, dashArray: '8 6' })
          .on('click', () => secRef.current(r.id)).addTo(g);
      }
      for (const d of r.duraklar) {
        const sinif = 'rota-durak-isaret' + (d.alindi ? ' alindi' : '') + (d.siradaki && !soluk ? ' siradaki' : '') + (soluk ? ' soluk' : '');
        L.marker([d.lat, d.lng], { icon: L.divIcon({ className: '', html: `<span class="${sinif}" style="--r:${r.renk}">${d.sira}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] }), title: `${r.ad} – ${d.sira}. ${d.ad}`, zIndexOffset: soluk ? -500 : 0 })
          .bindPopup(`<b>${kac(r.ad)}</b> • ${kac(r.durum)}<br>${d.sira}. ${kac(d.ad)} – ${d.alindi ? `bugün alındı${d.kg ? ` (${d.kg.toLocaleString('tr-TR')} L)` : ''}` : d.siradaki ? 'sıradaki durak' : 'bugün henüz alınmadı'}`)
          .on('click', () => secRef.current(r.id))
          .addTo(g);
      }
    }
    const nokta = secilen.length ? secilen : hepsi;
    if (nokta.length && sonCerceve.current !== cerceve) {
      sonCerceve.current = cerceve;
      sinir.current = L.latLngBounds(nokta);
      sigdir();
      const z = window.setTimeout(sigdir, 300);
      return () => window.clearTimeout(z);
    }
  }, [veri, secili]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={kutu} className="konum-harita rotalar-harita" role="region" aria-label="Bütün rotaların haritası" />;
}

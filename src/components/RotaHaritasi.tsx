/**
 * Sürüm 3.99: bir rotanın haritası – duraklar uğrama sırasıyla numaralı, aralarında düz çizgi (planlanan yol).
 * Sürüm 4.28: karayolu (OSRM) alınabildiyse çizgi yol boyunca çizilir.
 * Sürüm 4.29: sütü alınan durak yeşil (✓), ona giden yol parçası yeşil.
 * Bugün sütü alınan durak yeşil, sıradaki durak vurgulu. Leaflet + OpenStreetMap (KonumHaritasi ile aynı karolar); ayrı yüklenir.
 */
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { KARO_ADRESI } from './KonumHaritasi';
import { yolParcala } from '../domain/haritaLink';

const YESIL = '#16a34a';

export interface RotaHaritaDurak { id: string; sira: number; ad: string; lat: number; lng: number; alindi: boolean; siradaki: boolean; kg?: number }
const kac = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export default function RotaHaritasi({ duraklar, renk = '#2563eb', yolCizgi }: { duraklar: RotaHaritaDurak[]; renk?: string; yolCizgi?: [number, number][] }) {
  const kutu = useRef<HTMLDivElement>(null);
  const harita = useRef<L.Map | null>(null);
  const katman = useRef<L.LayerGroup | null>(null);
  const sinir = useRef<L.LatLngBounds | null>(null);
  // kutu henüz boyut almadıysa (ayrı yüklenen bileşen) sığdırma boyut gelince yapılır
  const sigdir = () => {
    const m = harita.current, el = kutu.current;
    if (!m || !el || !sinir.current || !el.clientWidth || !el.clientHeight) return;
    m.invalidateSize();
    m.fitBounds(sinir.current, { padding: [30, 30], maxZoom: 15, animate: false });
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
    const yol = duraklar.map((d) => [d.lat, d.lng] as [number, number]);
    // Sürüm 4.28: karayolu alınabildiyse yol boyunca düz çizgi, alınamadıysa duraklar arası kesik çizgi
    // Sürüm 4.29: sütü alınan durağa giden parça yeşil (gidilen yol); kalanı rotanın renginde
    const yolVar = !!yolCizgi && yolCizgi.length > 1;
    yolParcala(yolCizgi, duraklar).forEach((p, k) => {
      const gidildi = duraklar[k + 1].alindi;
      L.polyline(p, { color: gidildi ? YESIL : renk, weight: gidildi ? 6 : yolVar ? 5 : 4, opacity: gidildi ? 0.9 : 0.75,
        dashArray: yolVar || gidildi ? undefined : '8 6', className: 'rota-yol-cizgi' + (gidildi ? ' gidildi' : '') + (yolVar ? ' karayolu' : '') }).addTo(g);
    });
    duraklar.forEach((d) => {
      const sinif = 'rota-durak-isaret' + (d.alindi ? ' alindi' : '') + (d.siradaki ? ' siradaki' : '');
      L.marker([d.lat, d.lng], { icon: L.divIcon({ className: '', html: `<span class="${sinif}" style="--r:${renk}">${d.sira}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] }), title: `${d.sira}. ${d.ad}` })
        .bindPopup(`<b>${d.sira}. ${kac(d.ad)}</b><br>${d.alindi ? `Bugün alındı${d.kg ? ` • ${d.kg.toLocaleString('tr-TR')} L` : ''}` : d.siradaki ? 'Sıradaki durak' : 'Bugün henüz alınmadı'}`)
        .addTo(g);
    });
    if (yol.length) {
      const b = L.latLngBounds(yolCizgi && yolCizgi.length > 1 ? [...yol, ...yolCizgi] : yol);
      sinir.current = b;
      sigdir();
      const z = window.setTimeout(sigdir, 300);
      return () => window.clearTimeout(z);
    }
  }, [duraklar, renk, yolCizgi]);

  return <div ref={kutu} className="konum-harita rota-harita" role="region" aria-label="Rota haritası" />;
}

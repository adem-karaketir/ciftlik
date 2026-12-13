/**
 * Sürüm 3.97: yöneticinin konum haritası (Leaflet + OpenStreetMap karoları, atıf gösterilir).
 * Her toplayıcının günlük güzergâhı kendi renginde çizgi; ara noktalar küçük, süt kaydı noktaları belirgin,
 * son konum büyük işaret. Ayrı yüklenir (sayfa açılışını yavaşlatmaz).
 */
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { KonumCalisan, KonumNokta } from '../domain/konum';

export const KARO_ADRESI = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const saat = (d: Date) => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const kac = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export default function KonumHaritasi({ noktalar, calisanlar, renk, merkez }: {
  noktalar: KonumNokta[]; calisanlar: KonumCalisan[]; renk: (id: string) => string; merkez?: [number, number];
}) {
  const kutu = useRef<HTMLDivElement>(null);
  const harita = useRef<L.Map | null>(null);
  const katman = useRef<L.LayerGroup | null>(null);
  const ilk = useRef(true);
  const sinirRef = useRef<L.LatLngBounds | null>(null);

  useEffect(() => {
    if (!kutu.current || harita.current) return;
    const m = L.map(kutu.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, zoomSnap: 0.25 });
    L.tileLayer(KARO_ADRESI, { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> katkıcıları' }).addTo(m);
    m.attributionControl.setPrefix(false);
    m.setView(merkez ?? [39.0, 35.0], merkez ? 11 : 6);
    katman.current = L.layerGroup().addTo(m);
    harita.current = m;
    // kutu boyutu sonradan belli olunca (sayfa yerleşimi, döndürme) harita yeniden ölçülür ve güzergâha sığdırılır
    const ro = new ResizeObserver(() => { m.invalidateSize(); if (sinirRef.current) m.fitBounds(sinirRef.current, { padding: [28, 28], maxZoom: 15 }); });
    ro.observe(kutu.current);
    return () => { ro.disconnect(); m.remove(); harita.current = null; katman.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = harita.current, g = katman.current;
    if (!m || !g) return;
    g.clearLayers();
    const ad = new Map(calisanlar.map((c) => [c.id, c.ad]));
    const grup = new Map<string, KonumNokta[]>();
    noktalar.forEach((n) => { const L0 = grup.get(n.calisanId) ?? []; L0.push(n); grup.set(n.calisanId, L0); });
    const sinir: L.LatLngExpression[] = [];
    let sira = 0;
    grup.forEach((N, id) => {
      const yon = sira++ % 2 ? 'bottom' : 'top'; // son konum etiketleri üst üste binmesin
      const r = renk(id);
      const yol = N.map((n) => [n.lat, n.lng] as [number, number]);
      sinir.push(...yol);
      if (yol.length > 1) L.polyline(yol, { color: r, weight: 4, opacity: 0.75 }).addTo(g);
      N.forEach((n, i) => {
        const sonuncu = i === N.length - 1;
        const kayit = n.kaynak === 'kayit';
        if (!sonuncu && !kayit && i % 2 === 1 && N.length > 40) return; // kalabalığı azalt
        const isaret = L.circleMarker([n.lat, n.lng], {
          radius: sonuncu ? 9 : kayit ? 7 : 4, color: '#fff', weight: sonuncu || kayit ? 2 : 1, fillColor: r, fillOpacity: 1,
        }).addTo(g);
        isaret.bindPopup(`<b>${kac(ad.get(id) ?? 'Toplayıcı')}</b><br>${saat(n.zaman)}${kayit ? ' • süt kaydı' : sonuncu ? ' • son konum' : ''}${n.uye ? `<br>${kac(n.uye)}` : ''}${n.dogruluk ? `<br><small>±${Math.round(n.dogruluk)} m</small>` : ''}`);
        if (sonuncu) isaret.bindTooltip(`${kac(ad.get(id) ?? '')} • ${saat(n.zaman)}`, { permanent: true, direction: yon, offset: [0, yon === 'top' ? -10 : 10], className: 'konum-etiket' });
      });
    });
    if (sinir.length) {
      const b = L.latLngBounds(sinir);
      m.invalidateSize();
      if (ilk.current || !m.getBounds().contains(b)) { m.fitBounds(b, { padding: [28, 28], maxZoom: 15 }); sinirRef.current = b; }
      ilk.current = false;
    }
  }, [noktalar, calisanlar, renk]);

  return <div ref={kutu} className="konum-harita" role="region" aria-label="Toplayıcıların konum haritası" />;
}

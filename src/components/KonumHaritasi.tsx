/**
 * Sürüm 3.97: yöneticinin konum haritası (Leaflet + OpenStreetMap karoları, atıf gösterilir).
 * Her toplayıcının günlük güzergâhı kendi renginde çizgi; ara noktalar küçük, süt kaydı noktaları belirgin,
 * son konum büyük işaret. Ayrı yüklenir (sayfa açılışını yavaşlatmaz).
 * Sürüm 3.98: üyelerin toplama noktaları (ev işareti; öneri kesik çizgili), uzak kayıt kırmızı halkalı ve
 * üyenin noktasına kesik çizgiyle bağlı.
 */
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { mesafeMetni, type KonumCalisan, type KonumNokta, type UyeNoktasi } from '../domain/konum';

export const KARO_ADRESI = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const saat = (d: Date) => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const EV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>';
const UZAK_RENK = '#dc2626';
const kac = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export default function KonumHaritasi({ noktalar, calisanlar, renk, merkez, uyeler = [] }: {
  noktalar: KonumNokta[]; calisanlar: KonumCalisan[]; renk: (id: string) => string; merkez?: [number, number]; uyeler?: UyeNoktasi[];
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
    const ro = new ResizeObserver(() => { m.invalidateSize(); if (sinirRef.current) m.fitBounds(sinirRef.current, { padding: [28, 28], maxZoom: 15, animate: false }); });
    ro.observe(kutu.current);
    return () => { ro.disconnect(); m.stop(); m.remove(); harita.current = null; katman.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = harita.current, g = katman.current;
    if (!m || !g) return;
    g.clearLayers();
    const ad = new Map(calisanlar.map((c) => [c.id, c.ad]));
    const grup = new Map<string, KonumNokta[]>();
    noktalar.forEach((n) => { const L0 = grup.get(n.calisanId) ?? []; L0.push(n); grup.set(n.calisanId, L0); });
    const sinir: L.LatLngExpression[] = [];
    const uye = new Map(uyeler.map((u) => [u.id, u]));
    // toplama noktaları (güzergâhın altında)
    uyeler.forEach((u) => {
      L.marker([u.lat, u.lng], { icon: L.divIcon({ className: '', html: `<span class="uye-nokta${u.onay ? '' : ' oneri'}">${EV}</span>`, iconSize: [22, 22], iconAnchor: [11, 11] }),
        keyboard: false, title: u.ad, zIndexOffset: -500 })
        .bindPopup(`<b>${kac(u.ad)}</b><br>${u.onay ? 'Toplama noktası' : 'Toplama noktası önerisi (onay bekliyor)'}`).addTo(g);
    });
    // uzak kayıt: üyenin noktasına kesik çizgi; ikisi de haritaya sığdırılır
    noktalar.forEach((n) => {
      const u = n.uzak && n.uyeId ? uye.get(n.uyeId) : undefined;
      if (!u) return;
      L.polyline([[u.lat, u.lng], [n.lat, n.lng]], { color: UZAK_RENK, weight: 2, dashArray: '6 6', opacity: 0.9 }).addTo(g);
      sinir.push([u.lat, u.lng]);
    });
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
          radius: sonuncu ? 9 : n.uzak ? 8 : kayit ? 7 : 4, color: n.uzak ? UZAK_RENK : '#fff', weight: n.uzak ? 3 : sonuncu || kayit ? 2 : 1, fillColor: r, fillOpacity: 1,
        }).addTo(g);
        isaret.bindPopup(`<b>${kac(ad.get(id) ?? 'Toplayıcı')}</b><br>${saat(n.zaman)}${kayit ? ' • süt kaydı' : sonuncu ? ' • son konum' : ''}${n.uye ? `<br>${kac(n.uye)}` : ''}`
          + `${n.uzak ? `<br><b style="color:${UZAK_RENK}">Uzak kayıt: toplama noktasına ${mesafeMetni(n.mesafeM ?? 0)}</b>` : ''}${n.dogruluk ? `<br><small>±${Math.round(n.dogruluk)} m</small>` : ''}`);
        if (sonuncu) isaret.bindTooltip(`${kac(ad.get(id) ?? '')} • ${saat(n.zaman)}`, { permanent: true, direction: yon, offset: [0, yon === 'top' ? -10 : 10], className: 'konum-etiket' });
      });
    });
    if (sinir.length) {
      const b = L.latLngBounds(sinir);
      m.invalidateSize();
      if (ilk.current || !m.getBounds().contains(b)) { m.fitBounds(b, { padding: [28, 28], maxZoom: 15, animate: false }); sinirRef.current = b; }
      ilk.current = false;
    }
  }, [noktalar, calisanlar, renk, uyeler]);

  return <div ref={kutu} className="konum-harita" role="region" aria-label="Toplayıcıların konum haritası" />;
}

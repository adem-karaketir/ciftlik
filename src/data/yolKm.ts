/**
 * Sürüm 4.28: rotanın karayolu km'si ve süresi (işletme sahibi: "km'yi de gerçek yol verisinden hesaplasın").
 * OSRM yol tarifi hizmeti (router.project-osrm.org; OpenStreetMap yol verisi, anahtarsız, ücretsiz). Duraklar rota sırasıyla gönderilir;
 * sonuç telefonda saklanır (aynı duraklar için bir daha sorulmaz). Ulaşılamazsa null döner, ekran düz mesafeyi gösterir.
 */
import { useEffect, useState } from 'react';

export type YolSonuc = { km: number; dk: number; cizgi: [number, number][] };
type Nokta = { lat: number; lng: number };

export const OSRM = 'https://router.project-osrm.org/route/v1/driving/';
const ONEK = 'agrovia_yol_';
const EN_COK = 90; // hizmetin bir istekte aldığı durak sınırının altında
const bellek = new Map<string, YolSonuc | null>();
const bekleyen = new Map<string, Promise<YolSonuc | null>>();
let sira: Promise<unknown> = Promise.resolve();

export function yolAnahtar(L: Nokta[]) {
  return L.map((n) => `${n.lng.toFixed(5)},${n.lat.toFixed(5)}`).join(';');
}

/** OSRM yanıtını okur: metre → km, saniye → dakika, GeoJSON [lng,lat] → [lat,lng] */
export function osrmOku(j: unknown): YolSonuc | null {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = (j as any)?.code === 'Ok' ? (j as any).routes?.[0] : undefined;
  if (!r || !Number.isFinite(r.distance) || !Number.isFinite(r.duration)) return null;
  const c = Array.isArray(r.geometry?.coordinates) ? r.geometry.coordinates : [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cizgi = c.filter((p: any) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p: number[]) => [p[1], p[0]] as [number, number]);
  return { km: r.distance / 1000, dk: r.duration / 60, cizgi };
}

function sakliOku(k: string): YolSonuc | undefined {
  try { const s = localStorage.getItem(ONEK + k); return s ? (JSON.parse(s) as YolSonuc) : undefined; } catch { return undefined; }
}
function sakla(k: string, v: YolSonuc) {
  try { localStorage.setItem(ONEK + k, JSON.stringify(v)); } catch { /* yer yoksa saklanmaz */ }
}

/** Duraklar arası karayolu; istekler sırayla (saniyede en çok bir) gider */
export function yolGetir(noktalar: (Nokta | undefined)[]): Promise<YolSonuc | null> {
  const L = noktalar.filter((n): n is Nokta => !!n && Number.isFinite(n.lat) && Number.isFinite(n.lng)).slice(0, EN_COK);
  if (L.length < 2) return Promise.resolve(null);
  const k = yolAnahtar(L);
  if (bellek.has(k)) return Promise.resolve(bellek.get(k)!);
  const s = sakliOku(k);
  if (s) { bellek.set(k, s); return Promise.resolve(s); }
  if (bekleyen.has(k)) return bekleyen.get(k)!;
  const is = sira.then(async () => {
    const ctl = new AbortController();
    const z = setTimeout(() => ctl.abort(), 10000);
    try {
      const r = await fetch(`${OSRM}${k}?overview=simplified&geometries=geojson`, { signal: ctl.signal });
      const v = r.ok ? osrmOku(await r.json()) : null;
      if (v) { bellek.set(k, v); sakla(k, v); }
      return v;
    } catch { return null; } finally {
      clearTimeout(z);
      await new Promise((ok) => setTimeout(ok, 1000));
    }
  });
  sira = is.catch(() => undefined);
  bekleyen.set(k, is);
  void is.finally(() => bekleyen.delete(k));
  return is;
}

/** undefined: soruluyor; null: alınamadı (düz mesafe gösterilir) */
export function useYol(noktalar: (Nokta | undefined)[]) {
  const L = noktalar.filter((n): n is Nokta => !!n);
  const k = L.length > 1 ? yolAnahtar(L) : '';
  const [v, setV] = useState<{ k: string; s: YolSonuc | null } | undefined>();
  useEffect(() => {
    if (!k) return;
    let iptal = false;
    void yolGetir(L).then((s) => { if (!iptal) setV({ k, s }); });
    return () => { iptal = true; };
  }, [k]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!k) return null;
  return v && v.k === k ? v.s : undefined;
}

/** "12,4 km • ~25 dk" */
export function sureMetni(dk: number) {
  const d = Math.max(1, Math.round(dk));
  return d < 60 ? `${d} dk` : `${Math.floor(d / 60)} sa ${d % 60 ? (d % 60) + ' dk' : ''}`.trim();
}

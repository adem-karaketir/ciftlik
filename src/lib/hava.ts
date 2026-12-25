/**
 * Konum bulma ve hava durumu: Open-Meteo (ücretsiz, anahtar gerektirmez). İstekleri kullanıcının tarayıcısı yapar.
 * Konum aramasında yalnız il / ilçe / köy adı gönderilir; kişisel bilgi gönderilmez.
 */
import { isimAnahtar } from '../domain/hayvan';

export const ILLER = ['Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Aksaray', 'Amasya', 'Ankara', 'Antalya', 'Ardahan', 'Artvin', 'Aydın', 'Balıkesir', 'Bartın', 'Batman',
  'Bayburt', 'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa', 'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ', 'Erzincan',
  'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkari', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars',
  'Kastamonu', 'Kayseri', 'Kilis', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya', 'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir',
  'Niğde', 'Ordu', 'Osmaniye', 'Rize', 'Sakarya', 'Samsun', 'Şanlıurfa', 'Siirt', 'Sinop', 'Şırnak', 'Sivas', 'Tekirdağ', 'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van',
  'Yalova', 'Yozgat', 'Zonguldak'];

interface GeoSonuc { name: string; latitude: number; longitude: number; country_code?: string; admin1?: string; admin2?: string; admin3?: string; feature_code?: string; population?: number }
export interface BulunanKonum { enlem: number; boylam: number; duzey: 'mahalle' | 'ilce' | 'il'; ad: string }

const ayni = (a?: string, b?: string) => !!a && !!b && isimAnahtar(a) === isimAnahtar(b);
const ara = async (ad: string): Promise<GeoSonuc[]> => {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(ad)}&count=30&language=tr&countryCode=TR&format=json`);
  if (!r.ok) throw new Error('Konum servisine ulaşılamadı.');
  return ((await r.json()).results ?? []) as GeoSonuc[];
};

/** Köy/mahalle → ilçe → il sırasıyla arar; ilk tutarlı sonucu döndürür */
export async function konumBul(il: string, ilce?: string, mahalle?: string): Promise<BulunanKonum | null> {
  // "Yenice köyü", "Cumhuriyet Mah." gibi eklerden arındır (Türkçe harflerde \b çalışmadığı için kelime kelime)
  const EK = new Set(['mahallesi', 'mahalle', 'mah', 'mah.', 'köyü', 'köy', 'koyu', 'koy', 'beldesi']);
  const temiz = (s?: string) => (s ?? '').split(/\s+/).filter((w) => w && !EK.has(w.toLocaleLowerCase('tr-TR'))).join(' ');
  const m = temiz(mahalle), c = (ilce ?? '').trim();
  if (m) {
    const L = (await ara(m)).filter((x) => ayni(x.admin1, il));
    const x = L.find((y) => ayni(y.admin2, c) || ayni(y.admin3, c)) ?? (c ? undefined : L[0]);
    if (x) return { enlem: x.latitude, boylam: x.longitude, duzey: 'mahalle', ad: [x.name, x.admin2, x.admin1].filter(Boolean).join(', ') };
  }
  if (c) {
    const L = (await ara(c)).filter((x) => ayni(x.admin1, il) && ayni(x.name, c));
    const x = L.sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0];
    if (x) return { enlem: x.latitude, boylam: x.longitude, duzey: 'ilce', ad: `${x.name}, ${x.admin1}` };
  }
  const L = (await ara(il)).filter((x) => ayni(x.name, il) || ayni(x.admin1, il));
  const x = L.find((y) => ayni(y.name, il) && /^PPLA/.test(y.feature_code ?? '')) ?? L.find((y) => ayni(y.name, il)) ?? L[0];
  return x ? { enlem: x.latitude, boylam: x.longitude, duzey: 'il', ad: `${x.name}${x.admin1 && !ayni(x.admin1, x.name) ? ', ' + x.admin1 : ''}` } : null;
}

/* ---------- Hava durumu ---------- */
export interface HavaGun { d: Date; kod: number; max: number; min: number; yagisOlasilik: number; yagisMm: number; uv: number }
export interface Hava { sicaklik: number; hissedilen: number; uv: number; yagis: number; nem: number; ruzgar: number; ruzgarYon: number; basinc: number; kod: number; gunduz: boolean; gunler: HavaGun[]; alinma: number }

/** WMO hava kodu → Türkçe ad ve simge türü */
export function havaAd(kod: number): { ad: string; tur: 'gunes' | 'parcali' | 'bulut' | 'sis' | 'yagmur' | 'kar' | 'firtina' } {
  if (kod === 0) return { ad: 'Güneşli', tur: 'gunes' };
  if (kod === 1) return { ad: 'Az bulutlu', tur: 'parcali' };
  if (kod === 2) return { ad: 'Parçalı bulutlu', tur: 'parcali' };
  if (kod === 3) return { ad: 'Kapalı', tur: 'bulut' };
  if (kod === 45 || kod === 48) return { ad: 'Sisli', tur: 'sis' };
  if (kod >= 51 && kod <= 57) return { ad: 'Çisenti', tur: 'yagmur' };
  if (kod >= 61 && kod <= 67) return { ad: kod >= 65 ? 'Kuvvetli yağmur' : 'Yağmurlu', tur: 'yagmur' };
  if (kod >= 71 && kod <= 77) return { ad: 'Karlı', tur: 'kar' };
  if (kod >= 80 && kod <= 82) return { ad: 'Sağanak', tur: 'yagmur' };
  if (kod === 85 || kod === 86) return { ad: 'Kar sağanağı', tur: 'kar' };
  if (kod >= 95) return { ad: 'Gök gürültülü', tur: 'firtina' };
  return { ad: 'Bulutlu', tur: 'bulut' };
}

const YON = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
export const ruzgarYonu = (der: number) => YON[Math.round(((der % 360) + 360) % 360 / 45) % 8];

const ONBELLEK = 'agrovia_hava2';
const suren = new Map<string, Promise<Hava>>();
/** Aynı anda gelen istekler tek isteği paylaşır */
export function havaGetir(enlem: number, boylam: number): Promise<Hava> {
  const a = `${enlem.toFixed(3)},${boylam.toFixed(3)}`;
  let p = suren.get(a);
  if (!p) { p = havaGetirTek(enlem, boylam).finally(() => suren.delete(a)); suren.set(a, p); }
  return p;
}
async function havaGetirTek(enlem: number, boylam: number): Promise<Hava> {
  const anahtar = `${enlem.toFixed(3)},${boylam.toFixed(3)}`;
  try {
    const o = JSON.parse(sessionStorage.getItem(ONBELLEK) ?? 'null');
    if (o && o.anahtar === anahtar && Date.now() - o.h.alinma < 30 * 60 * 1000) return { ...o.h, gunler: o.h.gunler.map((g: HavaGun & { d: string }) => ({ ...g, d: new Date(g.d) })) };
  } catch { /* yok say */ }
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${enlem}&longitude=${boylam}`
    + '&current=temperature_2m,apparent_temperature,uv_index,precipitation,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,pressure_msl,is_day'
    + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,uv_index_max'
    + '&timezone=Europe%2FIstanbul&forecast_days=7&wind_speed_unit=kmh';
  const r = await fetch(u);
  if (!r.ok) throw new Error('Hava durumu alınamadı.');
  const j = await r.json();
  const c = j.current, dl = j.daily;
  const h: Hava = {
    sicaklik: c.temperature_2m, hissedilen: c.apparent_temperature ?? c.temperature_2m, uv: c.uv_index ?? 0, yagis: c.precipitation ?? 0, nem: c.relative_humidity_2m, ruzgar: c.wind_speed_10m, ruzgarYon: c.wind_direction_10m, basinc: c.pressure_msl ?? c.surface_pressure, kod: c.weather_code, gunduz: !!c.is_day,
    gunler: (dl.time as string[]).map((t, i) => {
      const [y, m, g] = t.split('-').map(Number);
      return { d: new Date(y, m - 1, g), kod: dl.weather_code[i], max: dl.temperature_2m_max[i], min: dl.temperature_2m_min[i],
        yagisOlasilik: dl.precipitation_probability_max[i] ?? 0, yagisMm: dl.precipitation_sum[i] ?? 0, uv: dl.uv_index_max[i] ?? 0 };
    }),
    alinma: Date.now(),
  };
  try { sessionStorage.setItem(ONBELLEK, JSON.stringify({ anahtar, h })); } catch { /* yok say */ }
  return h;
}

/** Hayvancılık için kısa öneriler (önümüzdeki 3 gün) */
export function havaOnerileri(h: Hava): { metin: string; ton: 'ok' | 'warn' | 'danger' }[] {
  const out: { metin: string; ton: 'ok' | 'warn' | 'danger' }[] = [];
  const yakin = h.gunler.slice(0, 3);
  const gunAdi = (i: number) => (i === 0 ? 'Bugün' : i === 1 ? 'Yarın' : h.gunler[i].d.toLocaleDateString('tr-TR', { weekday: 'long' }));
  const yagis = yakin.findIndex((g) => g.yagisOlasilik >= 60 || g.yagisMm >= 5);
  if (yagis >= 0) out.push({ metin: `${gunAdi(yagis)} yağış bekleniyor (%${Math.round(yakin[yagis].yagisOlasilik)}). Saman ve yem açıkta kalmasın, padoku kontrol edin.`, ton: 'warn' });
  const sicak = yakin.findIndex((g) => g.max >= 30);
  if (sicak >= 0) out.push({ metin: `${gunAdi(sicak)} ${Math.round(yakin[sicak].max)}°C: sıcak stresi riski. Gölge ve bol temiz su sağlayın, sağımı serin saatlere alın.`, ton: yakin[sicak].max >= 35 ? 'danger' : 'warn' });
  const don = yakin.findIndex((g) => g.min <= 0);
  if (don >= 0) out.push({ metin: `${gunAdi(don)} don bekleniyor (${Math.round(yakin[don].min)}°C). Suluk ve boruları kontrol edin, buzağıları sıcak ve kuru tutun.`, ton: yakin[don].min <= -10 ? 'danger' : 'warn' });
  if (h.ruzgar >= 40 || yakin.some((g) => g.kod >= 95)) out.push({ metin: 'Kuvvetli rüzgar veya fırtına olabilir. Ahır kapı ve çatılarını kontrol edin.', ton: 'warn' });
  if (!out.length) out.push({ metin: 'Önümüzdeki günlerde hava hayvanlar için uygun görünüyor.', ton: 'ok' });
  return out;
}

/** UV indeksi düzeyi (Dünya Sağlık Örgütü ölçeği) */
export function uvDuzey(uv: number): { ad: string; ton: 'ok' | 'warn' | 'danger' } {
  if (uv < 3) return { ad: 'Düşük', ton: 'ok' };
  if (uv < 6) return { ad: 'Orta', ton: 'warn' };
  if (uv < 8) return { ad: 'Yüksek', ton: 'warn' };
  return { ad: uv < 11 ? 'Çok yüksek' : 'Aşırı', ton: 'danger' };
}

/** Yağış uyarısı: şu an yağış varsa veya önümüzdeki 2 günde olasılık ≥ %50 ise */
/** Küçük hava kartındaki uyarılar: tehlikeli olan önce; şu an/yarın yağışı öneriler arasında yoksa başa eklenir (Sürüm 5.22) */
export function havaKisaUyarilar(h: Hava): string[] {
  const L = havaOnerileri(h).filter((o) => o.ton !== 'ok'), y = yagisUyarisi(h);
  const s = [...L.filter((o) => o.ton === 'danger'), ...L.filter((o) => o.ton !== 'danger')].map((o) => o.metin);
  return y && !s.some((m) => m.includes('yağış bekleniyor')) ? [y, ...s] : s;
}
export function yagisUyarisi(h: Hava): string | null {
  const t = havaAd(h.kod).tur;
  if (h.yagis > 0 || t === 'yagmur' || t === 'kar' || t === 'firtina') return `Şu an ${havaAd(h.kod).ad.toLocaleLowerCase('tr-TR')}${h.yagis > 0 ? ` (${String(h.yagis).replace('.', ',')} mm)` : ''}.`;
  const i = h.gunler.slice(0, 2).findIndex((g) => g.yagisOlasilik >= 50);
  if (i < 0) return null;
  const g = h.gunler[i];
  return `${i === 0 ? 'Bugün' : 'Yarın'} %${Math.round(g.yagisOlasilik)} olasılıkla ${havaAd(g.kod).tur === 'kar' ? 'kar' : 'yağış'} bekleniyor${g.yagisMm > 0 ? ` (≈${Math.round(g.yagisMm)} mm)` : ''}.`;
}

/** Havaya uygun manzara fotoğrafı (public/foto) */
export function havaFoto(kod: number, gunduz: boolean): string {
  const t = havaAd(kod).tur;
  if (!gunduz && (t === 'gunes' || t === 'parcali' || t === 'bulut')) return 'hava-gece';
  return `hava-${t}`;
}

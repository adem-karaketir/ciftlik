/**
 * Agrovia AI – isteğin işlenmesi. Ortam (adres, anahtar, sağlayıcı) dışarıdan verilir; böylece aynı kod Deno'da ve testte çalışır.
 *
 * İstek (POST, JSON): { farm veya koop (yalnız biri), soru, gecmis?: [{ kim: 'ben'|'asistan', metin }] } + Authorization: Bearer <oturum>
 * Cevap: hata varsa JSON { kod, mesaj, kalan }; yoksa olay akışı (SSE), her satır bir JSON:
 *   { t: 'parca', m } metnin devamı • { t: 'degistir', m } o ana kadarki metin yerine bu gösterilir
 *   { t: 'bitti', kaynaklar: [{ baslik, adres }], kalan, tur } • { t: 'hata', kod, mesaj, kalan }
 *
 * Güvenlik: oturum sunucuda doğrulanır; işletme veya kooperatif kimliği yalnız üyelik denetiminden geçerse kabul edilir
 * (ai_soru_baslat / ai_koop_soru_baslat, kullanıcının kendi oturumuyla); kooperatifteki görevi de oradan gelir. Dışarı giden tek şey temizlenmiş soru, en çok 4 eski mesaj ve bilgi bankası yazısıdır. Metinler kayda yazılmaz.
 */
import { ara, type Belge, type Bulgu } from './arama.ts';
import { cevapTemizle, dozVarMi, ilacSorusuMu, SORU_SINIRI, temizle } from './denetim.ts';
import { belgeSec, type Soran } from './kapsam.ts';
import { hazirMetin, isaretBul, isaretSil, mesajKur, selamMi, type Gecmis, type Isaret } from './talimat.ts';
import { type Saglayici, SaglayiciHatasi } from './saglayici.ts';

export interface Ortam {
  url: string; anon: string; servis: string; bilgi: Belge[];
  saglayici: (ad: string, model: string) => Saglayici;
  getir?: typeof fetch;
  /** cevap bittikten sonra da sürmesi gereken iş (EdgeRuntime.waitUntil) */
  arkaplan?: (p: Promise<unknown>) => void;
  /** toplam süre ve ilk parça sınırı (ms) */
  sure?: number; ilkSure?: number;
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, status: number) => new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const hata = (kod: string, mesaj: string, status: number, kalan?: number) => json({ kod, mesaj, kalan }, status);

export const SEBEP: Record<string, [number, string]> = {
  giris: [401, 'Oturumunuz kapanmış. Yeniden giriş yapın.'],
  uye_degil: [403, 'Bu işletme için yetkiniz yok.'],
  kapali: [403, 'Agrovia AI şu an kapalı.'],
  isletme_kapali: [403, 'Agrovia AI bu işletmede kapatılmış. İşletme sahibi Ayarlar\'dan açabilir.'],
  abonelik: [403, 'Aboneliğinizin süresi bittiği için Agrovia AI kapalı.'],
  hiz: [429, 'Çok hızlı soru sordunuz. Bir dakika sonra yeniden deneyin.'],
  kota_kisi: [429, 'Bugünkü soru hakkınız bitti. Gece yarısı yenilenir.'],
  kota_isletme: [429, 'İşletmenizin bugünkü soru hakkı bitti. Gece yarısı yenilenir.'],
  kota_genel: [429, 'Agrovia AI bugün çok yoğun, günlük sınır doldu. Yarın yeniden deneyin.'],
};
/** Kooperatif panelinde farklı yazılan sebepler */
export const SEBEP_KOOP: Record<string, string> = {
  uye_degil: 'Bu kooperatif için yetkiniz yok.',
  isletme_kapali: 'Agrovia AI bu kooperatifte kapatılmış. Kooperatif yöneticisi açabilir.',
  kota_isletme: 'Kooperatifinizin bugünkü soru hakkı bitti. Gece yarısı yenilenir.',
};
const SERVIS_HATA: Record<string, string> = {
  sinir: 'Yapay zekâ servisi şu an yoğun. Biraz sonra yeniden deneyin.',
  zaman: 'Cevap gelmesi çok uzun sürdü. Yeniden deneyin.',
};
const GENEL_HATA = 'Yapay zekâ servisine ulaşılamadı. Biraz sonra yeniden deneyin. Uygulamanın geri kalanı çalışıyor.';
const GOVDE_SINIRI = 12_000, GECMIS_ADET = 4, GECMIS_HARF = 400, CEVAP_SINIRI = 1200, CEVAP_HARF = 4000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Gövdeyi sınıra kadar okur; aşarsa null (büyük istek belleğe alınmaz) */
async function govdeOku(req: Request): Promise<string | null> {
  if (!req.body) return '';
  const o = req.body.getReader(), c = new TextDecoder();
  let t = '', n = 0;
  for (;;) {
    const { done, value } = await o.read();
    if (done) return t + c.decode();
    n += value.length;
    if (n > GOVDE_SINIRI) { await o.cancel().catch(() => undefined); return null; }
    t += c.decode(value, { stream: true });
  }
}

export async function isle(req: Request, o: Ortam): Promise<Response> {
  const getir = o.getir ?? fetch;
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return hata('istek', 'POST bekleniyor.', 405);

  // 1) Kimlik
  const jeton = /^Bearer\s+(\S+)$/i.exec(req.headers.get('Authorization') ?? '')?.[1];
  if (!jeton) return hata('giris', SEBEP.giris[1], 401);
  const ham = await govdeOku(req);
  if (ham === null) return hata('uzun', 'Soru çok uzun.', 413);
  let g: { farm?: unknown; koop?: unknown; soru?: unknown; gecmis?: unknown };
  try { g = JSON.parse(ham); } catch { return hata('istek', 'İstek okunamadı.', 400); }
  if (!g || typeof g !== 'object' || (g.farm === undefined) === (g.koop === undefined)) return hata('istek', 'İstek okunamadı.', 400);
  const koop = g.koop !== undefined, yer = koop ? g.koop : g.farm;
  if (typeof yer !== 'string' || !UUID.test(yer) || typeof g.soru !== 'string') return hata('istek', 'İstek okunamadı.', 400);
  if (g.soru.length > SORU_SINIRI) return hata('uzun', `Soru en çok ${SORU_SINIRI} harf olabilir.`, 400);
  const soru = temizle(g.soru).metin;
  if (soru.length < 2) return hata('bos', 'Sorunuzu yazın.', 400);
  const gecmis: Gecmis[] = (Array.isArray(g.gecmis) ? g.gecmis : []).slice(-GECMIS_ADET)
    .filter((x): x is Gecmis => !!x && (x.kim === 'ben' || x.kim === 'asistan') && typeof x.metin === 'string')
    .map((x) => ({ kim: x.kim, metin: temizle(x.metin.slice(0, GECMIS_HARF)).metin }));

  let id: string, kalan: number, soran: Soran = 'ciftlik', ayar: { saglayici: string; model: string };
  try {
    const u = await getir(`${o.url}/auth/v1/user`, { headers: { apikey: o.servis, Authorization: `Bearer ${jeton}` } });
    await u.body?.cancel();
    if (!u.ok) return hata('giris', SEBEP.giris[1], 401);
    // 2) İzin ve kota: kullanıcının kendi oturumuyla
    const b = await getir(`${o.url}/rest/v1/rpc/${koop ? 'ai_koop_soru_baslat' : 'ai_soru_baslat'}`, { method: 'POST', headers: { apikey: o.anon, Authorization: `Bearer ${jeton}`, 'Content-Type': 'application/json' }, body: JSON.stringify(koop ? { p_koop: yer } : { p_farm: yer }) });
    if (!b.ok) { await b.body?.cancel(); return b.status === 401 ? hata('giris', SEBEP.giris[1], 401) : hata('sunucu', GENEL_HATA, 503); }
    const j = await b.json() as { izin?: boolean; id?: string; sebep?: string; kalan?: number; rol?: string };
    if (!j?.izin || !j.id) { const [d, m] = SEBEP[j?.sebep ?? ''] ?? SEBEP.kapali; return hata(j?.sebep ?? 'kapali', (koop && SEBEP_KOOP[j?.sebep ?? '']) || m, d, j?.kalan ?? 0); }
    id = j.id; kalan = j.kalan ?? 0;
    if (koop) soran = j.rol === 'yonetici' ? 'yonetici' : 'personel'; // bilinmeyen görev: en dar yetki
  } catch { return hata('sunucu', GENEL_HATA, 503); }

  const bas = Date.now();
  let kapandi = false;
  const bitir = (sonuc: string, e: { hata?: string; model?: string; giris?: number; cikis?: number } = {}): Promise<void> => {
    if (kapandi) return Promise.resolve();
    kapandi = true;
    const p = getir(`${o.url}/rest/v1/rpc/ai_soru_bitir`, { method: 'POST', headers: { apikey: o.servis, Authorization: `Bearer ${o.servis}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_id: id, p_sonuc: sonuc, p_hata: e.hata ?? null, p_model: e.model ?? null, p_giris: e.giris ?? null, p_cikis: e.cikis ?? null, p_sure: Date.now() - bas }) })
      .then(async (r) => { await r.body?.cancel(); }, () => undefined);
    o.arkaplan?.(p);
    return p;
  };

  // 3) Yapay zekâya gitmeyen cevaplar: hak geri verilir
  const HAZIR = hazirMetin(soran), bilgi = belgeSec(o.bilgi, soran);
  let hazir: { m: string; tur: string; bulgu: Bulgu[] } | null = null;
  let bulgu: Bulgu[] = [];
  if (selamMi(soru)) hazir = { m: HAZIR.selam, tur: 'hazir', bulgu: [] };
  else if (ilacSorusuMu(soru)) hazir = { m: HAZIR.ilac, tur: 'ilac', bulgu: bilgi.filter((b) => b.id === 'bilgi-bekleme').map((belge) => ({ belge, puan: 1, kapsam: 1, metin: '' })) };
  else {
    bulgu = ara(bilgi, soru);
    // Devam sorusu ("peki düvede?"): bir önceki soruyla birlikte aranır
    const once = [...gecmis].reverse().find((x) => x.kim === 'ben');
    if (!bulgu.length && once && !ilacSorusuMu(once.metin)) bulgu = ara(bilgi, once.metin + ' ' + soru);
    // Yazı bulunmazsa da yapay zekâya gider: hayvancılık sorusunu genel bilgisiyle, kaynaksız olduğu belirtilerek cevaplar
  }

  const durdur = new AbortController();
  const kaynaklar = (L: Bulgu[]) => L.map((b) => ({ baslik: b.belge.baslik, adres: b.belge.adres }));
  const kodla = new TextEncoder();
  const akis = new ReadableStream<Uint8Array>({
    async start(c) {
      const yolla = (x: unknown) => { try { c.enqueue(kodla.encode(`data: ${JSON.stringify(x)}\n\n`)); } catch { /* bağlantı kapandı */ } };
      const kapat = () => { try { c.close(); } catch { /* zaten kapalı */ } };
      if (hazir) {
        await bitir('hazir');
        yolla({ t: 'parca', m: hazir.m });
        yolla({ t: 'bitti', kaynaklar: kaynaklar(hazir.bulgu), kalan: kalan + 1, tur: hazir.tur });
        return kapat();
      }
      let doldu = false, sagla: Saglayici | null = null;
      const sureDoldu = () => { doldu = true; durdur.abort(); };
      const toplam = setTimeout(sureDoldu, o.sure ?? 45_000);
      let ilk: ReturnType<typeof setTimeout> | undefined = setTimeout(sureDoldu, o.ilkSure ?? 20_000);
      let tam = '', giden = '', giris: number | undefined, cikis: number | undefined, kesildi = false;
      try {
        // 4) Sağlayıcı ayarı yalnız sunucuda okunur
        const r = await getir(`${o.url}/rest/v1/ai_ayar?id=eq.1&select=saglayici,model`, { headers: { apikey: o.servis, Authorization: `Bearer ${o.servis}` }, signal: durdur.signal });
        const A = r.ok ? await r.json() as typeof ayar[] : [];
        if (!A?.[0]) throw new SaglayiciHatasi('ayar', 'ayar okunamadı');
        ayar = A[0];
        sagla = o.saglayici(ayar.saglayici, ayar.model);
        const kaynakMetin = bulgu.map((b) => b.belge.baslik + '\n' + b.metin).join('\n');
        // Cevap cümle cümle gönderilir: ilaç/doz denetiminden geçmeyen cümle ekrana hiç çıkmaz
        let isaret = null as Isaret | null;
        const ilerlet = (son: boolean): boolean => {
          const ham = cevapTemizle(tam);
          isaret ??= isaretBul(ham, bulgu.length > 0, son);
          if (!isaret || isaret === 'Y' || isaret === 'D') return true;
          const t = isaretSil(ham);
          if (dozVarMi(t, kaynakMetin)) return false;
          let n = t.length;
          if (!son) { n = 0; for (const m of t.matchAll(/[.!?:](?=\s)|\n/g)) n = m.index! + 1; }
          // Temizlik sonradan metnin başını değiştirdiyse (ör. geç kapanan bir etiket) tümü yeniden yazılır
          if (!t.startsWith(giden)) { giden = t.slice(0, n); yolla({ t: 'degistir', m: giden }); }
          else if (n > giden.length) { yolla({ t: 'parca', m: t.slice(giden.length, n) }); giden = t.slice(0, n); }
          return true;
        };
        let uygun = true;
        for await (const p of sagla.sor({ mesajlar: mesajKur(soru, bulgu, gecmis, soran), enFazlaCevap: CEVAP_SINIRI, iptal: durdur.signal })) {
          if (p.giris !== undefined) giris = p.giris;
          if (p.cikis !== undefined) cikis = p.cikis;
          if (p.kesildi) kesildi = true;
          if (!p.metin) continue;
          clearTimeout(ilk); ilk = undefined;
          tam += p.metin;
          uygun = ilerlet(false);
          if (!uygun || isaret === 'Y' || isaret === 'D') { durdur.abort(); break; }
          if (tam.length > CEVAP_HARF) { kesildi = true; durdur.abort(); break; }
        }
        if (uygun) uygun = ilerlet(true);
        if (!uygun) {
          await bitir('denetim', { model: sagla.model, giris, cikis });
          yolla({ t: 'degistir', m: HAZIR.ilac });
          yolla({ t: 'bitti', kaynaklar: kaynaklar(bulgu), kalan, tur: 'ilac' });
        } else if (isaret === 'Y') { // yardım yazısı eksikliği bizdendir: hak geri verilir
          await bitir('bulunamadi', { model: sagla.model, giris, cikis });
          yolla({ t: 'parca', m: HAZIR.kullanim });
          yolla({ t: 'bitti', kaynaklar: [], kalan: kalan + 1, tur: 'bulunamadi' });
        } else if (isaret === 'D') {
          await bitir('tamam', { model: sagla.model, giris, cikis });
          yolla({ t: 'parca', m: HAZIR.konudisi });
          yolla({ t: 'bitti', kaynaklar: [], kalan, tur: 'hazir' });
        } else if (!isaretSil(cevapTemizle(tam)).trim()) throw new SaglayiciHatasi('saglayici', 'boş cevap');
        else {
          if (kesildi) yolla({ t: 'parca', m: ' …' });
          await bitir('tamam', { model: sagla.model, giris, cikis });
          yolla({ t: 'bitti', kaynaklar: isaret === 'K' ? kaynaklar(bulgu) : [], kalan, tur: isaret === 'K' ? 'cevap' : 'genel' });
        }
      } catch (e) {
        const kod = doldu ? 'zaman' : e instanceof SaglayiciHatasi ? e.kod : 'saglayici';
        await bitir('hata', { hata: kod, model: sagla?.model });
        yolla({ t: 'hata', kod, mesaj: SERVIS_HATA[kod] ?? GENEL_HATA, kalan: kalan + 1 });
      } finally { clearTimeout(toplam); clearTimeout(ilk); kapat(); }
    },
    /** Kullanıcı "Durdur"a bastı veya ekranı kapattı: sağlayıcı isteği kesilir, hak geri verilmez */
    cancel() { void bitir('iptal'); durdur.abort(); },
  });
  return new Response(akis, { headers: { ...CORS, 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } });
}

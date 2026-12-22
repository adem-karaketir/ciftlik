/**
 * Agrovia AI – isteğin işlenmesi. Ortam (adres, anahtar, sağlayıcı) dışarıdan verilir; böylece aynı kod Deno'da ve testte çalışır.
 *
 * İstek (POST, JSON): { farm veya koop (yalnız biri), soru, gecmis?: [{ kim: 'ben'|'asistan', metin }] } + Authorization: Bearer <oturum>
 * Cevap: hata varsa JSON { kod, mesaj, kalan }; yoksa olay akışı (SSE), her satır bir JSON:
 *   { t: 'parca', m } metnin devamı • { t: 'degistir', m } o ana kadarki metin yerine bu gösterilir
 *   { t: 'bitti', kaynaklar: [{ baslik, adres, alinti? }], kalan, dolu, tur, silinen } • { t: 'hata', kod, mesaj, kalan, dolu }
 *
 * Güvenlik (74. dosya ile): oturum Supabase Auth'a doğrulatılır; soru hakkı ve servis yeri yalnız sunucu anahtarıyla, o doğrulanmış kişi adına ayrılır
 * (kullanıcı bu işlevleri kendisi çağıramaz). İşletme veya kooperatif kimliği yalnız üyelik denetiminden geçerse kabul edilir; görev de oradan gelir.
 * Gerçek servis çağrısından hemen önce ai_servis_ayir yayın ayarını, kişinin yetkisini ve gizlilik onaylarını YENİDEN denetler ve yer ayırır; olmazsa çağrı
 * yapılmaz, başka (ücretli) servise geçilmez. Hayvan sağlığına değen cevap parça parça değil, bütünü ve kaynağı denetlendikten sonra gösterilir.
 * Dışarı giden tek şey temizlenmiş soru, en çok 2 eski SORU ve bilgi bankası yazısıdır; istemciden gelen eski cevaplar kullanılmaz. Metinler kayda yazılmaz.
 */
import type { Belge } from './arama.ts';
import { cevapTemizle, SORU_SINIRI } from './denetim.ts';
import { sizintiVar, temizle } from './gizlilik.ts';
import type { Soran } from './kapsam.ts';
import { bekletilir, cevapDenetle, metinBekletir, onKarar, sonKarar } from './karar.ts';
import type { Kaynak } from './kaynak.ts';
import { type HataKodu, parcaTahmin, type Saglayici, SaglayiciHatasi } from './saglayici.ts';
import { GECMIS_ADET } from './sinir.ts';
import { isaretBul, isaretSil, type Isaret, mesajKur } from './talimat.ts';

export interface Ortam {
  url: string; anon: string; servis: string; bilgi: Belge[];
  saglayici: (ad: string, model: string) => Saglayici;
  getir?: typeof fetch;
  /** cevap bittikten sonra da sürmesi gereken iş (EdgeRuntime.waitUntil) */
  arkaplan?: (p: Promise<unknown>) => void;
  /** toplam süre ve ilk parça sınırı (ms) */
  sure?: number; ilkSure?: number;
  /** kapanış yazılamazsa yeniden deneme araları (ms) */
  tekrar?: number[];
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
/** Soru başladıktan sonra yetki veya yayın değiştiyse dönen sebepler */
const YETKI = ['giris', 'uye_degil', 'kapali', 'isletme_kapali', 'abonelik'];
const SERVIS_HATA: Record<string, string> = {
  sinir: 'Yapay zekâ servisi şu an yoğun. Biraz sonra yeniden deneyin.',
  servis_dk: 'Yapay zekâ servisi şu an yoğun. Bir dakika sonra yeniden deneyin.',
  servis_bekle: 'Yapay zekâ servisi şu an yoğun. Biraz sonra yeniden deneyin.',
  servis_gun: 'Yapay zekâ servisinin günlük sınırı doldu. Birkaç saat sonra yeniden deneyin. Bilgi bankası ve yardım yazıları açık.',
  servis_buyuk: 'Soru çok uzun geldi. Daha kısa yazıp yeniden deneyin.',
  zaman: 'Cevap gelmesi çok uzun sürdü. Yeniden deneyin.',
};
const GENEL_HATA = 'Yapay zekâ servisine ulaşılamadı. Biraz sonra yeniden deneyin. Uygulamanın geri kalanı çalışıyor.';
const GOVDE_SINIRI = 12_000, GECMIS_HARF = 400, CEVAP_SINIRI = 1200, CEVAP_HARF = 4000;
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
  const { metin: soru, silinen } = temizle(g.soru);
  if (soru.length < 2) return hata('bos', 'Sorunuzu yazın.', 400);
  // Yalnız kullanıcının kendi eski soruları; ilaç ve teşhis soruları bağlam olarak da gitmez (devam.ts)
  const eski = (Array.isArray(g.gecmis) ? g.gecmis : []).filter((x): x is { metin: string } => !!x && x.kim === 'ben' && typeof x.metin === 'string')
    .slice(-GECMIS_ADET).map((x) => temizle(x.metin.slice(0, GECMIS_HARF)).metin);

  const servis = { apikey: o.servis, Authorization: `Bearer ${o.servis}`, 'Content-Type': 'application/json' };
  const cagir = (ad: string, b: unknown, signal?: AbortSignal) => getir(`${o.url}/rest/v1/rpc/${ad}`, { method: 'POST', headers: servis, body: JSON.stringify(b), signal });
  let id: string, kalan: number, p_kim: unknown, dolu: string | null = null, soran: Soran = 'ciftlik';
  try {
    const u = await getir(`${o.url}/auth/v1/user`, { headers: { apikey: o.servis, Authorization: `Bearer ${jeton}` } });
    if (!u.ok) { await u.body?.cancel(); return hata('giris', SEBEP.giris[1], 401); }
    const kim = await u.json() as { id?: string; role?: string; email?: string; app_metadata?: unknown };
    if (!kim?.id || !UUID.test(kim.id)) return hata('giris', SEBEP.giris[1], 401);
    // 2) İzin ve kota: sunucu anahtarıyla, doğrulanmış kişi adına
    p_kim = { sub: kim.id, role: kim.role, email: kim.email, app_metadata: kim.app_metadata ?? {} };
    const b = await cagir('ai_sunucu_baslat', { p_kim, p_farm: koop ? null : yer, p_koop: koop ? yer : null });
    if (!b.ok) { await b.body?.cancel(); return hata('sunucu', GENEL_HATA, 503); }
    const j = await b.json() as { izin?: boolean; id?: string; sebep?: string; kalan?: number; rol?: string };
    if (!j?.izin || !j.id) { const [d, m] = SEBEP[j?.sebep ?? ''] ?? SEBEP.kapali; return hata(j?.sebep ?? 'kapali', (koop && SEBEP_KOOP[j?.sebep ?? '']) || m, d, j?.kalan ?? 0); }
    id = j.id; kalan = j.kalan ?? 0;
    if (koop) soran = j.rol === 'yonetici' ? 'yonetici' : 'personel'; // bilinmeyen görev: en dar yetki
  } catch { return hata('sunucu', GENEL_HATA, 503); }

  const bas = Date.now();
  let kapanis: Promise<void> | null = null;
  // Servis tarafı: null = yer ayrılmadı • ret = ayrıldı ama harcanmadı • belirsiz = çağrıldı, kullanım bilinmiyor • bitti = kullanım bildirildi
  let servisDurum: 'ret' | 'belirsiz' | 'bitti' | null = null;
  const olcu: { model?: string; giris?: number; cikis?: number; bekle?: number; sinirIstek?: number; sinirParca?: number; sinirDkIstek?: number; sinirGunParca?: number } = {};
  /** Soruyu bir kez kapatır; yazılamazsa yeniden dener (veritabanında ikinci kapanış etkisizdir). Hiç yazılamazsa 3 dakika sonra veritabanı kapatır. */
  const bitir = (sonuc: string, hataKod?: string): Promise<void> => {
    if (kapanis) return kapanis;
    const b = { p_id: id, p_sonuc: sonuc, p_hata: hataKod ?? null, p_model: olcu.model ?? null, p_giris: olcu.giris ?? null, p_cikis: olcu.cikis ?? null, p_sure: Date.now() - bas,
      p_servis: servisDurum, p_bekle: olcu.bekle ?? null, p_sinir_istek: olcu.sinirIstek ?? null, p_sinir_parca: olcu.sinirParca ?? null,
      p_sinir_dk_istek: olcu.sinirDkIstek ?? null, p_sinir_gun_parca: olcu.sinirGunParca ?? null };
    kapanis = (async () => {
      for (const ara of [0, ...(o.tekrar ?? [300, 1500])]) {
        if (ara) await new Promise((c) => setTimeout(c, ara));
        try {
          const r = await cagir('ai_sunucu_bitir', b, AbortSignal.timeout(5000));
          if (r.ok) { const j = await r.json() as { kalan?: number; dolu?: string | null } | null; if (typeof j?.kalan === 'number') { kalan = j.kalan; dolu = j.dolu ?? null; } return; }
          await r.body?.cancel();
          if (r.status < 500 && r.status !== 429) return; // istek hatalı: tekrar etmenin yararı yok
        } catch { /* yeniden dene */ }
      }
    })();
    o.arkaplan?.(kapanis);
    return kapanis;
  };

  // 3) Yapay zekâya gider mi, hangi yazılarla gider (karar.ts); gitmeyen cevapta hak geri verilir
  const K = onKarar(o.bilgi, soran, soru, eski), { hazir, bulgu, onceki: gecmis, acil } = K;

  const durdur = new AbortController();
  const kodla = new TextEncoder();
  const akis = new ReadableStream<Uint8Array>({
    async start(c) {
      const yolla = (x: unknown) => { try { c.enqueue(kodla.encode(`data: ${JSON.stringify(x)}\n\n`)); } catch { /* bağlantı kapandı */ } };
      const kapat = () => { try { c.close(); } catch { /* zaten kapalı */ } };
      const bitti = (kaynaklar: Kaynak[], tur: string) => yolla({ t: 'bitti', kaynaklar, kalan, dolu, tur, silinen });
      if (hazir) {
        await bitir('hazir');
        yolla({ t: 'parca', m: hazir.metin });
        bitti(hazir.kaynaklar, hazir.tur);
        return kapat();
      }
      if (acil) yolla({ t: 'parca', m: acil });
      let doldu = false;
      const sureDoldu = () => { doldu = true; durdur.abort(); };
      const toplam = setTimeout(sureDoldu, o.sure ?? 45_000);
      let ilk: ReturnType<typeof setTimeout> | undefined = setTimeout(sureDoldu, o.ilkSure ?? 20_000);
      let tam = '', giden = '', kesildi = false;
      try {
        const mesajlar = mesajKur(K.giden, bulgu, gecmis, soran, K.konu);
        if (sizintiVar([soru, ...gecmis], [yer, jeton, o.servis, o.anon])) throw new SaglayiciHatasi('saglayici', 'gizlilik denetimi');
        // 4) Servis yeri ayrılır; hangi servisin kullanılacağı da yalnız buradan gelir
        const r = await cagir('ai_servis_ayir', { p_id: id, p_parca: parcaTahmin(mesajlar, CEVAP_SINIRI), p_kim }, durdur.signal);
        const yerSonuc = r.ok ? await r.json() as { izin?: boolean; sebep?: string; saglayici?: string; model?: string } : null;
        if (!r.ok) await r.body?.cancel();
        if (!yerSonuc?.izin || !yerSonuc.saglayici || !yerSonuc.model) {
          const k = yerSonuc?.sebep;
          throw new SaglayiciHatasi(k === 'servis_dk' || k === 'servis_gun' || k === 'servis_bekle' || k === 'servis_buyuk' || k && YETKI.includes(k) ? k as HataKodu : 'ayar', 'servis yeri yok');
        }
        servisDurum = 'ret';
        const sagla: Saglayici = o.saglayici(yerSonuc.saglayici, yerSonuc.model);
        olcu.model = sagla.model;
        // Cevap cümle cümle gönderilir: ilaç/doz denetiminden geçmeyen cümle ekrana hiç çıkmaz.
        // Sağlık, kayıt, ekran tarifi ve süt toplayıcı cevaplarında hiçbir cümle beklemeden gösterilmez: önce bütünü denetlenir (sonKarar).
        let beklet = bekletilir(K);
        let isaret = null as Isaret | null;
        const ilerlet = (): boolean => {
          const ham = cevapTemizle(tam);
          isaret ??= isaretBul(ham, bulgu.length > 0, false);
          if (!isaret || isaret === 'Y' || isaret === 'D') return true;
          const t = isaretSil(ham);
          if (cevapDenetle(t, K)) return false;
          beklet ||= metinBekletir(t);
          if (beklet) return true;
          let n = 0; for (const m of t.matchAll(/[.!?:](?=\s)|\n/g)) n = m.index! + 1;
          // Temizlik sonradan metnin başını değiştirdiyse (ör. geç kapanan bir etiket) tümü yeniden yazılır
          if (!t.startsWith(giden)) { giden = t.slice(0, n); yolla({ t: 'degistir', m: giden }); }
          else if (n > giden.length) { yolla({ t: 'parca', m: t.slice(giden.length, n) }); giden = t.slice(0, n); }
          return true;
        };
        if (durdur.signal.aborted) throw new SaglayiciHatasi('iptal');
        servisDurum = 'belirsiz';
        for await (const p of sagla.sor({ mesajlar, enFazlaCevap: CEVAP_SINIRI, iptal: durdur.signal })) {
          olcu.giris = p.giris ?? olcu.giris; olcu.cikis = p.cikis ?? olcu.cikis;
          olcu.sinirIstek = p.sinirIstek ?? olcu.sinirIstek; olcu.sinirParca = p.sinirParca ?? olcu.sinirParca;
          if (olcu.giris !== undefined && olcu.cikis !== undefined) servisDurum = 'bitti';
          if (p.kesildi) kesildi = true;
          if (!p.metin) continue;
          clearTimeout(ilk); ilk = undefined;
          tam += p.metin;
          // [Y]/[D] cevabı kısadır: gerçek kullanım öğrenilsin diye sonu beklenir, metni gösterilmez
          if (!ilerlet()) { durdur.abort(); break; }
          if (tam.length > CEVAP_HARF) { kesildi = true; durdur.abort(); break; }
        }
        // Kullanıcının göreceği metnin tamamı burada kesinleşir; o ana kadar gösterilenin devamı değilse yerine yazılır
        const S = sonKarar(K, tam, kesildi);
        if (S.sonuc === 'hata') throw new SaglayiciHatasi('saglayici', 'boş cevap');
        const gosterilen = acil + giden;
        if (!S.metin.startsWith(gosterilen)) yolla({ t: 'degistir', m: S.metin });
        else if (S.metin.length > gosterilen.length) yolla({ t: 'parca', m: S.metin.slice(gosterilen.length) });
        await bitir(S.sonuc, S.kod);
        bitti(S.kaynaklar, S.tur);
      } catch (e) {
        const kod = doldu ? 'zaman' : e instanceof SaglayiciHatasi ? e.kod : 'saglayici';
        if (e instanceof SaglayiciHatasi) { if (e.ret) servisDurum = 'ret'; olcu.bekle = e.bekle;
          olcu.sinirIstek = e.sinir?.gunIstek ?? olcu.sinirIstek; olcu.sinirParca = e.sinir?.dkParca ?? olcu.sinirParca; olcu.sinirDkIstek = e.sinir?.dkIstek; olcu.sinirGunParca = e.sinir?.gunParca; }
        await bitir(kod === 'iptal' ? 'iptal' : 'hata', kod);
        yolla({ t: 'hata', kod, mesaj: YETKI.includes(kod) ? (koop && SEBEP_KOOP[kod]) || SEBEP[kod][1] : SERVIS_HATA[kod] ?? GENEL_HATA, kalan, dolu });
      } finally { clearTimeout(toplam); clearTimeout(ilk); kapat(); }
    },
    /** Kullanıcı "Durdur"a bastı veya ekranı kapattı: sağlayıcı isteği kesilir, hak geri verilmez */
    cancel() { void bitir('iptal'); durdur.abort(); },
  });
  return new Response(akis, { headers: { ...CORS, 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } });
}

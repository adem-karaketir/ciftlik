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
 * Gerçek servis çağrısından hemen önce ai_servis_ayir ile yer ayrılır; yer yoksa çağrı yapılmaz, başka (ücretli) servise geçilmez.
 * Dışarı giden tek şey temizlenmiş soru, en çok 2 eski SORU ve bilgi bankası yazısıdır; istemciden gelen eski cevaplar kullanılmaz. Metinler kayda yazılmaz.
 */
import { ara, type Belge, type Bulgu } from './arama.ts';
import { acilMi, cevapSorunu, cevapTemizle, ilacDevamiMi, ilacSorusuMu, SORU_SINIRI, teshisSorusuMu } from './denetim.ts';
import { sizintiVar, temizle, yerTutucusuz } from './gizlilik.ts';
import { belgeSec, type Soran } from './kapsam.ts';
import { type Kaynak, kaynakDogrula } from './kaynak.ts';
import { parcaTahmin, type Saglayici, SaglayiciHatasi } from './saglayici.ts';
import { hazirMetin, isaretBul, isaretSil, mesajKur, selamMi, talimatSizdi, type Isaret } from './talimat.ts';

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
const SERVIS_HATA: Record<string, string> = {
  sinir: 'Yapay zekâ servisi şu an yoğun. Biraz sonra yeniden deneyin.',
  servis_dk: 'Yapay zekâ servisi şu an yoğun. Bir dakika sonra yeniden deneyin.',
  servis_bekle: 'Yapay zekâ servisi şu an yoğun. Biraz sonra yeniden deneyin.',
  servis_gun: 'Yapay zekâ servisinin günlük sınırı doldu. Birkaç saat sonra yeniden deneyin. Bilgi bankası ve yardım yazıları açık.',
  servis_buyuk: 'Soru çok uzun geldi. Daha kısa yazıp yeniden deneyin.',
  zaman: 'Cevap gelmesi çok uzun sürdü. Yeniden deneyin.',
};
const GENEL_HATA = 'Yapay zekâ servisine ulaşılamadı. Biraz sonra yeniden deneyin. Uygulamanın geri kalanı çalışıyor.';
const GOVDE_SINIRI = 12_000, GECMIS_ADET = 2, GECMIS_HARF = 400, CEVAP_SINIRI = 1200, CEVAP_HARF = 4000;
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
  // Yalnız kullanıcının kendi eski soruları; ilaç ve teşhis soruları bağlam olarak da gitmez
  const sorular = (Array.isArray(g.gecmis) ? g.gecmis : []).filter((x): x is { metin: string } => !!x && x.kim === 'ben' && typeof x.metin === 'string')
    .slice(-GECMIS_ADET).map((x) => temizle(x.metin.slice(0, GECMIS_HARF)).metin);
  const once = sorular[sorular.length - 1];
  const gecmis = sorular.filter((x) => !ilacSorusuMu(x) && !teshisSorusuMu(x));

  const servis = { apikey: o.servis, Authorization: `Bearer ${o.servis}`, 'Content-Type': 'application/json' };
  const cagir = (ad: string, b: unknown, signal?: AbortSignal) => getir(`${o.url}/rest/v1/rpc/${ad}`, { method: 'POST', headers: servis, body: JSON.stringify(b), signal });
  let id: string, kalan: number, dolu: string | null = null, soran: Soran = 'ciftlik';
  try {
    const u = await getir(`${o.url}/auth/v1/user`, { headers: { apikey: o.servis, Authorization: `Bearer ${jeton}` } });
    if (!u.ok) { await u.body?.cancel(); return hata('giris', SEBEP.giris[1], 401); }
    const kim = await u.json() as { id?: string; role?: string; email?: string; app_metadata?: unknown };
    if (!kim?.id || !UUID.test(kim.id)) return hata('giris', SEBEP.giris[1], 401);
    // 2) İzin ve kota: sunucu anahtarıyla, doğrulanmış kişi adına
    const b = await cagir('ai_sunucu_baslat', { p_kim: { sub: kim.id, role: kim.role, email: kim.email, app_metadata: kim.app_metadata ?? {} }, p_farm: koop ? null : yer, p_koop: koop ? yer : null });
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
  const olcu: { model?: string; giris?: number; cikis?: number; bekle?: number; sinirIstek?: number; sinirParca?: number } = {};
  /** Soruyu bir kez kapatır; yazılamazsa yeniden dener (veritabanında ikinci kapanış etkisizdir). Hiç yazılamazsa 3 dakika sonra veritabanı kapatır. */
  const bitir = (sonuc: string, hataKod?: string): Promise<void> => {
    if (kapanis) return kapanis;
    const b = { p_id: id, p_sonuc: sonuc, p_hata: hataKod ?? null, p_model: olcu.model ?? null, p_giris: olcu.giris ?? null, p_cikis: olcu.cikis ?? null, p_sure: Date.now() - bas,
      p_servis: servisDurum, p_bekle: olcu.bekle ?? null, p_sinir_istek: olcu.sinirIstek ?? null, p_sinir_parca: olcu.sinirParca ?? null };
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

  // 3) Yapay zekâya gitmeyen cevaplar: hak geri verilir
  const HAZIR = hazirMetin(soran), bilgi = belgeSec(o.bilgi, soran);
  let hazir: { m: string; tur: string; kaynaklar: Kaynak[] } | null = null;
  let bulgu: Bulgu[] = [];
  const acil = acilMi(soru) ? HAZIR.acil + '\n' : '';
  const kisa = (L: Belge[]): Kaynak[] => L.map((b) => ({ baslik: b.baslik, adres: b.adres }));
  if (selamMi(soru)) hazir = { m: HAZIR.selam, tur: 'hazir', kaynaklar: [] };
  else if (ilacSorusuMu(soru) || once && ilacDevamiMi(soru, once)) hazir = { m: HAZIR.ilac, tur: 'ilac', kaynaklar: kisa(bilgi.filter((b) => b.id === 'bilgi-bekleme')) };
  else if (teshisSorusuMu(soru)) hazir = { m: HAZIR.teshis, tur: 'teshis', kaynaklar: [] };
  else {
    const S = yerTutucusuz(soru), son = gecmis[gecmis.length - 1];
    bulgu = ara(bilgi, S);
    // Devam sorusu ("peki düvede?"): bir önceki soruyla birlikte aranır
    if (!bulgu.length && son) bulgu = ara(bilgi, yerTutucusuz(son) + ' ' + S);
    // Yazı bulunmazsa da yapay zekâya gider: hayvancılık sorusunu genel bilgisiyle, kaynaksız olduğu belirtilerek cevaplar
  }

  const durdur = new AbortController();
  const kodla = new TextEncoder();
  const akis = new ReadableStream<Uint8Array>({
    async start(c) {
      const yolla = (x: unknown) => { try { c.enqueue(kodla.encode(`data: ${JSON.stringify(x)}\n\n`)); } catch { /* bağlantı kapandı */ } };
      const kapat = () => { try { c.close(); } catch { /* zaten kapalı */ } };
      const bitti = (kaynaklar: Kaynak[], tur: string) => yolla({ t: 'bitti', kaynaklar, kalan, dolu, tur, silinen });
      if (acil) yolla({ t: 'parca', m: acil });
      if (hazir) {
        await bitir('hazir');
        yolla({ t: 'parca', m: hazir.m });
        bitti(hazir.kaynaklar, hazir.tur);
        return kapat();
      }
      let doldu = false;
      const sureDoldu = () => { doldu = true; durdur.abort(); };
      const toplam = setTimeout(sureDoldu, o.sure ?? 45_000);
      let ilk: ReturnType<typeof setTimeout> | undefined = setTimeout(sureDoldu, o.ilkSure ?? 20_000);
      let tam = '', giden = '', kesildi = false;
      try {
        const mesajlar = mesajKur(soru, bulgu, gecmis, soran);
        if (sizintiVar([soru, ...gecmis], [yer, jeton, o.servis, o.anon])) throw new SaglayiciHatasi('saglayici', 'gizlilik denetimi');
        // 4) Servis yeri ayrılır; hangi servisin kullanılacağı da yalnız buradan gelir
        const r = await cagir('ai_servis_ayir', { p_id: id, p_parca: parcaTahmin(mesajlar, CEVAP_SINIRI) }, durdur.signal);
        const yerSonuc = r.ok ? await r.json() as { izin?: boolean; sebep?: string; saglayici?: string; model?: string } : null;
        if (!r.ok) await r.body?.cancel();
        if (!yerSonuc?.izin || !yerSonuc.saglayici || !yerSonuc.model) {
          const k = yerSonuc?.sebep;
          throw new SaglayiciHatasi(k === 'servis_dk' || k === 'servis_gun' || k === 'servis_bekle' || k === 'servis_buyuk' ? k : 'ayar', 'servis yeri yok');
        }
        servisDurum = 'ret';
        const sagla: Saglayici = o.saglayici(yerSonuc.saglayici, yerSonuc.model);
        olcu.model = sagla.model;
        const kaynakMetin = bulgu.map((b) => b.belge.baslik + '\n' + b.metin).join('\n');
        // Cevap cümle cümle gönderilir: ilaç/doz denetiminden geçmeyen cümle ekrana hiç çıkmaz
        let isaret = null as Isaret | null, sorun = null as 'ilac' | 'teshis' | 'konu' | null;
        const ilerlet = (son: boolean): boolean => {
          const ham = cevapTemizle(tam);
          isaret ??= isaretBul(ham, bulgu.length > 0, son);
          if (!isaret || isaret === 'Y' || isaret === 'D') return true;
          const t = isaretSil(ham);
          sorun = cevapSorunu(t, kaynakMetin) ?? (talimatSizdi(t, soran) ? 'konu' : null);
          if (sorun) return false;
          let n = t.length;
          if (!son) { n = 0; for (const m of t.matchAll(/[.!?:](?=\s)|\n/g)) n = m.index! + 1; }
          // Temizlik sonradan metnin başını değiştirdiyse (ör. geç kapanan bir etiket) tümü yeniden yazılır
          if (!t.startsWith(giden)) { giden = t.slice(0, n); yolla({ t: 'degistir', m: acil + giden }); }
          else if (n > giden.length) { yolla({ t: 'parca', m: t.slice(giden.length, n) }); giden = t.slice(0, n); }
          return true;
        };
        let uygun = true;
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
          uygun = ilerlet(false);
          // [Y]/[D] cevabı kısadır: gerçek kullanım öğrenilsin diye sonu beklenir, metni gösterilmez
          if (!uygun) { durdur.abort(); break; }
          if (tam.length > CEVAP_HARF) { kesildi = true; durdur.abort(); break; }
        }
        if (uygun) uygun = ilerlet(true);
        if (!uygun) {
          await bitir('denetim', sorun ?? undefined);
          yolla({ t: 'degistir', m: acil + (sorun === 'teshis' ? HAZIR.teshis : sorun === 'konu' ? HAZIR.konudisi : HAZIR.ilac) });
          bitti(sorun === 'ilac' ? kisa(bilgi.filter((b) => b.id === 'bilgi-bekleme')) : [], sorun === 'konu' ? 'hazir' : sorun ?? 'ilac');
        } else if (isaret === 'Y') { // yardım yazısı eksikliği bizdendir: hak geri verilir
          await bitir('bulunamadi');
          yolla({ t: 'parca', m: HAZIR.kullanim });
          bitti([], 'bulunamadi');
        } else if (isaret === 'D') {
          await bitir('tamam');
          yolla({ t: 'parca', m: HAZIR.konudisi });
          bitti([], 'hazir');
        } else if (!isaretSil(cevapTemizle(tam)).trim()) throw new SaglayiciHatasi('saglayici', 'boş cevap');
        else {
          if (kesildi) yolla({ t: 'parca', m: ' …' });
          await bitir('tamam');
          // Kaynak yalnız cevap yazıyla karşılaştırılıp doğrulanırsa gösterilir
          const kaynaklar = isaret === 'K' ? kaynakDogrula(cevapTemizle(tam), bulgu, soru) : null;
          bitti(kaynaklar ?? [], kaynaklar ? 'cevap' : 'genel');
        }
      } catch (e) {
        const kod = doldu ? 'zaman' : e instanceof SaglayiciHatasi ? e.kod : 'saglayici';
        if (e instanceof SaglayiciHatasi) { if (e.ret) servisDurum = 'ret'; olcu.bekle = e.bekle; }
        await bitir(kod === 'iptal' ? 'iptal' : 'hata', kod);
        yolla({ t: 'hata', kod, mesaj: SERVIS_HATA[kod] ?? GENEL_HATA, kalan, dolu });
      } finally { clearTimeout(toplam); clearTimeout(ilk); kapat(); }
    },
    /** Kullanıcı "Durdur"a bastı veya ekranı kapattı: sağlayıcı isteği kesilir, hak geri verilmez */
    cancel() { void bitir('iptal'); durdur.abort(); },
  });
  return new Response(akis, { headers: { ...CORS, 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } });
}

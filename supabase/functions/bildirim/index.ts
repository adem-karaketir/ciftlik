/**
 * Agrovia – telefona bildirim (Sürüm 4.37; 58. veritabanı dosyası ile birlikte).
 *
 * Çağrı biçimleri (POST, JSON):
 *  {}                → yalnız bildirim anahtarının hazır olduğunu sağlar (ilk çalışmada üretir).
 *  {"gonder": true}  → pg_cron her sabah 07:30'da "x-agrovia-cron" jetonuyla çağırır (Sürüm 4.51; jetonsuz çağrı reddedilir,
 *                      Sürüm 4.69'dan beri jeton okunamazsa da): bugünün push_plan satırları telefonlara gönderilir.
 *                       Saat 07:00'den önce çalışmaz; gönderilen satır işaretlenir, ikinci çağrı aynı bildirimi yollamaz.
 *  {"anlik": true}   → Sürüm 4.68 (70. dosya): veritabanı tetikleyicisi aynı jetonla hemen çağırır; push_anlik kuyruğundaki
 *                       bekleyen bildirimler (ör. antibiyotik pozitif / reddedilen süt) yüksek öncelikle gönderilir.
 *                       Sabah gönderimi de kuyrukta kalanları yollar. Son 24 saatten eski bekleyen bildirim gönderilmez.
 *  {"deneme": true}  → giriş yapmış kullanıcı (Authorization: Bearer <oturum>) kendi telefonlarına deneme bildirimi alır.
 *
 * Gizli anahtar: VAPID anahtarı ilk çalışmada burada üretilir ve push_anahtar tablosuna yazılır. Bu tabloya yalnız sunucu
 * erişir; anahtar hiçbir dosyada, depoda veya Vercel'de bulunmaz. SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY Supabase'in
 * kendisinin Edge Function'a verdiği ortam değişkenleridir (elle konmaz).
 */
import * as webpush from "jsr:@negrel/webpush@0.5.0";
import { kuyrukGonder } from "./kuyruk.ts";

const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BAS = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });

async function rest<T = unknown>(yol: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(`${SB}/rest/v1/${yol}`, { ...init, headers: { ...BAS, ...(init.headers ?? {}) } });
  if (!r.ok) throw new Error(`${yol.split("?")[0]}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  const t = await r.text();
  return (t ? JSON.parse(t) : null) as T;
}

/** VAPID anahtarı: varsa okunur, yoksa üretilip yazılır (iki çağrı aynı anda gelirse ilk yazılan kalır) */
async function vapid(): Promise<CryptoKeyPair> {
  const oku = () => rest<{ private_jwk: { publicKey: JsonWebKey; privateKey: JsonWebKey } }[]>("push_anahtar?id=eq.1&select=private_jwk");
  let L = await oku();
  if (!L.length) {
    const k = await webpush.generateVapidKeys({ extractable: true });
    const jwk = await webpush.exportVapidKeys(k);
    const pub = await webpush.exportApplicationServerKey(k);
    await rest("push_anahtar", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify({ id: 1, public_key: pub, private_jwk: jwk }) });
    L = await oku();
  }
  return await webpush.importVapidKeys(L[0].private_jwk, { extractable: false });
}

interface Abone { id: string; user_id: string; endpoint: string; p256dh: string; auth: string }
interface Mesaj { baslik: string; metin: string; hedef: string; /** telefonda bildirimin etiketi (aynı etiket öncekinin yerine geçer) */ etiket?: string }

async function gonder(sunucu: webpush.ApplicationServer, a: Abone, m: Mesaj, ttl: number, acil = false): Promise<"tamam" | "silindi" | "hata"> {
  try {
    const s = sunucu.subscribe({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } });
    await s.pushTextMessage(JSON.stringify(m), { ttl, urgency: acil ? webpush.Urgency.High : webpush.Urgency.Normal });
    // Bildirim gitti: yalnız bu bilgi yazılamadıysa "hata" sayılmaz, yoksa aynı bildirim ikinci kez giderdi (Sürüm 5.10)
    await rest(`push_abonelik?id=eq.${a.id}`, { method: "PATCH", body: JSON.stringify({ son_basari: new Date().toISOString(), son_hata: null }) }).catch(() => undefined);
    return "tamam";
  } catch (e) {
    if (e instanceof webpush.PushMessageError && e.isGone()) {
      await rest(`push_abonelik?id=eq.${a.id}`, { method: "DELETE" });
      return "silindi";
    }
    await rest(`push_abonelik?id=eq.${a.id}`, { method: "PATCH", body: JSON.stringify({ son_hata: String(e).slice(0, 300) }) }).catch(() => undefined);
    return "hata";
  }
}

async function aboneler(kullanicilar: string[]): Promise<Map<string, Abone[]>> {
  const M = new Map<string, Abone[]>();
  for (let i = 0; i < kullanicilar.length; i += 100) {
    const L = await rest<Abone[]>(`push_abonelik?user_id=in.(${kullanicilar.slice(i, i + 100).join(",")})&select=id,user_id,endpoint,p256dh,auth`);
    for (const a of L) M.set(a.user_id, [...(M.get(a.user_id) ?? []), a]);
  }
  return M;
}

/** Anlık kuyruk (push_anlik): bekleyenleri gönderir, işaretler; 30 günden eski satırları temizler. Tablo yoksa (70. dosya
 *  çalıştırılmadıysa) sessizce geçer. */
async function anlikGonder(sunucu: webpush.ApplicationServer) {
  const once = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const L = await rest<{ id: string; user_id: string; baslik: string; metin: string; hedef: string; gonderildi?: string | null }[]>(
    `push_anlik?gonderildi=is.null&olusturma=gt.${once}&select=id,user_id,baslik,metin,hedef&order=olusturma&limit=500`).catch(() => null);
  if (!L) return { anlik: 0, tamam: 0, silindi: 0, hata: 0 };
  const A = await aboneler([...new Set(L.map((p) => p.user_id))]);
  // Sürüm 5.10: satır gönderilmeden hemen önce işaretlenir, geçici hatada kısa ara sonra bir kez daha denenir (kuyruk.ts).
  // Yine ulaşmazsa işaret geri alınır; sonraki çağrıda (en geç sabah) denenir. 24 saatten eski satırlar seçilmez, sonsuz deneme olmaz.
  const { alinan, ...s } = await kuyrukGonder({
    satirlar: L,
    sahiplen: async (p) => (await rest<(typeof p)[]>(`push_anlik?id=eq.${p.id}&gonderildi=is.null`, {
      method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ gonderildi: new Date().toISOString() }) }))[0] ?? null,
    birak: (p) => rest(`push_anlik?id=eq.${p.id}${kendi(p)}`, { method: "PATCH", body: JSON.stringify({ gonderildi: null }) }),
    telefonlar: (p) => A.get(p.user_id) ?? [],
    yolla: (p, a) => gonder(sunucu, a, { baslik: p.baslik, metin: p.metin, hedef: p.hedef, etiket: `agrovia-anlik-${p.id}` }, 6 * 3600, true),
    bekle: ara,
  });
  await rest(`push_anlik?olusturma=lt.${new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString()}`, { method: "DELETE" }).catch(() => undefined);
  return { anlik: alinan, ...s };
}

/** Yalnız bu çağrının koyduğu işaret kaldırılır: arada başka çağrı satırı aldıysa onunki durur (yoksa iki kez giderdi) */
const kendi = (p: { gonderildi?: string | null }) => `&gonderildi=eq.${encodeURIComponent(p.gonderildi ?? "")}`;

/** Geçici hatadan sonra ikinci denemeye kadar */
const ara = () => new Promise((coz) => setTimeout(coz, 15_000));

/** Türkiye saati (UTC+3, yaz saati yok) */
const turkiye = () => new Date(Date.now() + 3 * 3600 * 1000);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ hata: "POST bekleniyor" }, 405);
  const govde = await req.json().catch(() => ({})) as { gonder?: boolean; deneme?: boolean; anlik?: boolean };
  try {
    const anahtar = await vapid();
    const sunucu = await webpush.ApplicationServer.new({ contactInformation: "mailto:destek@agrovia.com.tr", vapidKeys: anahtar });

    if (govde.deneme) {
      const jeton = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
      const u = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: KEY, Authorization: `Bearer ${jeton}` } });
      if (!u.ok) return json({ hata: "Giriş yapın." }, 401);
      const { id } = await u.json() as { id: string };
      const L = (await aboneler([id])).get(id) ?? [];
      if (!L.length) return json({ hata: "Bu hesapta bildirim açık telefon yok." }, 404);
      const S = await Promise.all(L.slice(0, 10).map((a) => gonder(sunucu, a, { baslik: "Agrovia deneme bildirimi", metin: "Bildirimler çalışıyor. Hatırlatmalar her sabah 07:30'da gelecek.", hedef: "/gorevler" }, 600)));
      return json({ tamam: S.filter((x) => x === "tamam").length, toplam: S.length });
    }

    if (!govde.gonder && !govde.anlik) return json({ hazir: true });
    // Sürüm 4.51: gönderimi yalnız zamanlanmış görev ve veritabanı tetikleyicisi yapar (65. dosyanın ürettiği jeton).
    // Sürüm 4.69: jeton okunamazsa veya yoksa da reddedilir (eskiden jetonsuz çağrıya açıktı).
    const J = await rest<{ deger: string }[]>("sistem_jeton?ad=eq.bildirim_cron&select=deger").catch(() => null);
    const jeton = req.headers.get("x-agrovia-cron");
    if (!J?.length || !J[0].deger || !jeton || jeton !== J[0].deger) return json({ hata: "Yetkisiz." }, 403);
    if (govde.anlik) return json(await anlikGonder(sunucu));
    const kuyruk = await anlikGonder(sunucu).catch(() => null);
    const t = turkiye();
    if (t.getUTCHours() < 7) return json({ erken: true });
    const gun = t.toISOString().slice(0, 10);
    const plan = await rest<{ user_id: string; farm_id: string; baslik: string; metin: string; hedef: string; gonderildi?: string | null }[]>(
      `push_plan?gun=eq.${gun}&gonderildi=is.null&select=user_id,farm_id,baslik,metin,hedef&limit=5000`);
    const A = await aboneler([...new Set(plan.map((p) => p.user_id))]);
    // Sürüm 5.10: sabah hatırlatması da geçici hatada bir kez daha denenir (önceden o gün hiç gitmiyordu)
    const yer = (p: typeof plan[number]) => `push_plan?user_id=eq.${p.user_id}&farm_id=eq.${p.farm_id}&gun=eq.${gun}`;
    const { tamam, silindi, hata } = await kuyrukGonder({
      satirlar: plan,
      sahiplen: async (p) => (await rest<(typeof p)[]>(`${yer(p)}&gonderildi=is.null`, {
        method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ gonderildi: new Date().toISOString() }) }))[0] ?? null,
      birak: (p) => rest(yer(p) + kendi(p), { method: "PATCH", body: JSON.stringify({ gonderildi: null }) }),
      telefonlar: (p) => A.get(p.user_id) ?? [],
      yolla: (p, a) => gonder(sunucu, a, { baslik: p.baslik, metin: p.metin, hedef: p.hedef }, 12 * 3600),
      bekle: ara,
    });
    return json({ gun, plan: plan.length, tamam, silindi, hata, kuyruk });
  } catch (e) {
    console.error(e);
    return json({ hata: "Bildirim gönderilemedi." }, 500);
  }
});

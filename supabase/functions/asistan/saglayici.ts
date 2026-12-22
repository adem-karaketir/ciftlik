/**
 * Agrovia AI – yapay zekâ sağlayıcısı adaptörleri. Tek arayüz: sor() → parça parça metin + kullanım bilgisi.
 * Yeni sağlayıcı eklemek için kur() içine bir satır yazılır. Hata olursa KENDİLİĞİNDEN başka şirkete geçilmez.
 */
import { olaylar } from './akis.ts';
import type { Mesaj } from './talimat.ts';

export interface Parca { metin?: string; giris?: number; cikis?: number; /** cevap uzunluk sınırında kesildi */ kesildi?: boolean;
  /** servisin bildirdiği hesap sınırları: günlük istek, dakikalık metin parçası */ sinirIstek?: number; sinirParca?: number }
/** Hesaba özel sınırlar: dakikalık/günlük istek ve metin parçası */
export interface Sinir { dkIstek?: number; gunIstek?: number; dkParca?: number; gunParca?: number }
export interface Istek { mesajlar: Mesaj[]; enFazlaCevap: number; iptal: AbortSignal }
export interface Saglayici { ad: string; model: string; sor(i: Istek): AsyncIterable<Parca> }
export type HataKodu = 'sinir' | 'yetki' | 'zaman' | 'saglayici' | 'ayar' | 'servis_buyuk' | 'servis_bekle' | 'servis_dk' | 'servis_gun' | 'iptal'
  | 'giris' | 'uye_degil' | 'kapali' | 'isletme_kapali' | 'abonelik';
/** `ret`: servis cevap üretmeden reddetti (metin parçası harcanmadı) • `bekle`: kaç saniye sonra denenebilir • `sinir`: ret cevabında yazan hesap sınırları */
export class SaglayiciHatasi extends Error {
  kod: HataKodu; ret: boolean; bekle?: number; sinir?: Sinir;
  constructor(kod: HataKodu, mesaj: string = kod, ek: { ret?: boolean; bekle?: number; sinir?: Sinir } = {}) { super(mesaj); this.kod = kod; this.ret = ek.ret ?? false; this.bekle = ek.bekle; this.sinir = ek.sinir; }
}

type Getir = typeof fetch;
const sayiOku = (s: string | null): number | undefined => { const n = Math.ceil(Number(s)); return s && Number.isFinite(n) && n > 0 ? n : undefined; };
/** Tahmine eklenen güvenlik payı: girişin %15'i ve sabit 250 parça (mesaj kalıbı, servisin kendi eklediği talimat) */
const PAY = 1.15, SABIT = 250;
/** İsteğin en çok kaç metin parçası (token) tutabileceği: Türkçede 2,5 harf bir parça sayılır (güvenli yönde), artı pay ve cevap sınırı */
export const parcaTahmin = (M: Mesaj[], enFazlaCevap: number): number => Math.ceil(M.reduce((t, m) => t + m.metin.length, 0) / 2.5 * PAY) + SABIT + enFazlaCevap;

const RET_OKU = 2048;
/** Ret cevabından yalnız sınır sayıları okunur ("… per day (TPD): Limit 200000 …"); metnin kendisi saklanmaz ve gösterilmez */
async function retSinir(r: Response): Promise<Sinir> {
  const sinir: Sinir = {}, o = r.body?.getReader(), c = new TextDecoder();
  let t = '';
  try { while (o && t.length < RET_OKU) { const { done, value } = await o.read(); if (done) break; t += c.decode(value, { stream: true }); } } catch { /* okunamadı */ }
  await o?.cancel().catch(() => undefined);
  const AD = { RPM: 'dkIstek', RPD: 'gunIstek', TPM: 'dkParca', TPD: 'gunParca' } as const;
  for (const m of t.slice(0, RET_OKU).matchAll(/\b(RPM|RPD|TPM|TPD)\)?\s*:?\s*Limit:?\s*([\d,]{1,12})/g)) { const n = Number(m[2].replace(/,/g, '')); if (n > 0) sinir[AD[m[1] as keyof typeof AD]] = n; }
  return sinir;
}

/** OpenAI biçimiyle konuşan servisler (Groq; ileride Cloudflare, Gemini, Ollama) */
export function openaiUyumlu(a: { ad: string; adres: string; anahtar: string; model: string; ek?: Record<string, unknown>; getir?: Getir }): Saglayici {
  const getir = a.getir ?? fetch;
  return {
    ad: a.ad, model: a.model,
    async *sor(i) {
      const r = await getir(a.adres, {
        method: 'POST', signal: i.iptal, headers: { Authorization: `Bearer ${a.anahtar}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: a.model, stream: true, stream_options: { include_usage: true }, temperature: 0.2, max_completion_tokens: i.enFazlaCevap,
          messages: i.mesajlar.map((m) => ({ role: m.rol === 'sistem' ? 'system' : 'user', content: m.metin })), ...a.ek }),
      });
      if (!r.ok || !r.body) {
        const oku = r.status === 429 || r.status === 413, sinir = oku ? await retSinir(r) : {};
        if (!oku) await r.body?.cancel().catch(() => undefined);
        sinir.gunIstek ??= sayiOku(r.headers.get('x-ratelimit-limit-requests')); sinir.dkParca ??= sayiOku(r.headers.get('x-ratelimit-limit-tokens'));
        // Sağlayıcının hata metni kullanıcıya veya kayda geçmez (içinde istek bilgisi olabilir)
        throw new SaglayiciHatasi(r.status === 429 ? 'sinir' : r.status === 413 ? 'servis_buyuk' : r.status === 401 || r.status === 403 ? 'yetki' : 'saglayici', `durum ${r.status}`,
          { ret: r.status >= 400 && r.status < 500, bekle: r.status === 429 ? sayiOku(r.headers.get('retry-after')) ?? 60 : undefined, sinir });
      }
      const sinirIstek = sayiOku(r.headers.get('x-ratelimit-limit-requests')), sinirParca = sayiOku(r.headers.get('x-ratelimit-limit-tokens'));
      if (sinirIstek || sinirParca) yield { sinirIstek, sinirParca };
      let bitti = false;
      for await (const s of olaylar(r.body)) {
        if (s === '[DONE]') { bitti = true; break; }
        let j: { choices?: { delta?: { content?: string | null }; finish_reason?: string | null }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } | null; error?: unknown };
        try { j = JSON.parse(s); } catch { continue; }
        if (j.error) throw new SaglayiciHatasi('saglayici', 'akışta hata');
        const c = j.choices?.[0];
        if (c?.delta?.content) yield { metin: c.delta.content };
        if (c?.finish_reason) { bitti = true; if (c.finish_reason === 'length') yield { kesildi: true }; }
        if (j.usage) yield { giris: j.usage.prompt_tokens, cikis: j.usage.completion_tokens };
      }
      if (!bitti) throw new SaglayiciHatasi('saglayici', 'akış yarıda kesildi');
    },
  };
}

/**
 * Taklit sağlayıcı: dışarı hiç bağlanmaz; ilk kaynağın ilk satırlarını cevap gibi parça parça verir. Testlerde ve gerçek anahtar
 * girilmeden canlı kurulumu denemede kullanılır (ai_ayar.saglayici = 'taklit'; yalnız platform yöneticisi seçebilir).
 */
export function taklit(gecikme = 25): Saglayici {
  return {
    ad: 'taklit', model: 'taklit',
    async *sor(i) {
      const k = i.mesajlar[i.mesajlar.length - 1].metin;
      const L = (/KAYNAKLAR:\n\[1\][^\n]*\n([\s\S]*?)(?:\n\n\[2\]|\n\nÖNCEKİ|\n\nSORU:)/.exec(k)?.[1] ?? '').split('\n').filter((s) => s.length > 25 && !s.endsWith(':')).slice(0, 4);
      const metin = L.length ? '[K] Deneme cevabı (yapay zekâ bağlı değil):\n' + L.map((s) => '- ' + s + ' [1]').join('\n') : '[G] Deneme cevabı (yapay zekâ bağlı değil): bu konuda kaynak yazı yok.';
      for (const p of metin.match(/\S+\s*/g) ?? []) {
        if (i.iptal.aborted) throw new DOMException('iptal', 'AbortError');
        await new Promise((c) => setTimeout(c, gecikme));
        yield { metin: p };
      }
      yield { giris: Math.round(k.length / 3), cikis: Math.round(metin.length / 3) };
    },
  };
}

export function kur(ad: string, model: string, anahtar: (ad: string) => string | undefined, getir?: Getir): Saglayici {
  if (ad === 'taklit') return taklit();
  if (ad === 'groq') {
    const k = anahtar('GROQ_API_KEY');
    if (!k) throw new SaglayiciHatasi('ayar', 'GROQ_API_KEY yok');
    // Düşünme metni istenmez ve kısa tutulur (GPT-OSS)
    const ek = model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low', include_reasoning: false } : undefined;
    return openaiUyumlu({ ad, adres: 'https://api.groq.com/openai/v1/chat/completions', anahtar: k, model, ek, getir });
  }
  throw new SaglayiciHatasi('ayar', 'bilinmeyen sağlayıcı');
}

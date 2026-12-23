/**
 * Sürüm 4.94: çıkış, internet olmasa da tamamlanır. Supabase'in olağan çıkışı sunucuya ulaşamazsa oturumu telefonda bırakır ve
 * sayfa yenilenince önceki kişi yeniden girmiş olur (ortak telefonda sorun). Bu yüzden:
 *   1. çıkış istenir istenmez telefona işaret konur; işaret dururken kayıtlı oturum kullanılmaz,
 *   2. sunucuya ulaşılırsa eskisi gibi bütün cihazlardaki oturum kapanır, ulaşılamazsa yalnız bu telefondaki silinir,
 *   3. uygulama arada kapatılırsa kalan iş bir sonraki açılışta bitirilir.
 * Sürüm 4.98: işaret, oturumun telefondan gerçekten silindiği GÖRÜLÜNCE kalkar. Supabase silemezse kayıtlı oturum doğrudan silinir; o da
 * olmazsa işaret durur: eski oturum açılmaz, bir sonraki açılışta yeniden denenir.
 */
const ISARET = 'agrovia_cikis';
interface Auth { signOut: (o?: { scope: 'global' | 'local' }) => Promise<{ error: unknown }> }

export const cikisYarim = (): boolean => { try { return localStorage.getItem(ISARET) === '1'; } catch { return false; } };
export const cikisIsaretiKoy = () => { try { localStorage.setItem(ISARET, '1'); } catch { /* depolama kapalı: oturum zaten saklanmıyor */ } };
export const cikisIsaretiSil = () => { try { localStorage.removeItem(ISARET); } catch { /* yok say */ } };

/**
 * Sürüm 5.2: e-postadaki bağlantıyla (davet, şifre yenileme, onay) açılan sayfada yarım çıkış, Supabase istemcisi KURULMADAN bitirilir: önceki kişinin
 * oturumu silinir, sonra bağlantıdaki oturum kurulur. Böylece bağlantı geçersiz çıkarsa önceki hesap açılmaz; geçerliyse yeni oturum silinmez.
 * Adresteki yazıya bakılarak işaret kaldırılmaz; yalnız eski oturumun silindiği görülünce kalkar. `kapat`: silinen oturumun anahtarını sunucuda da kapatır.
 */
export function baglantidaCikisiBitir(kapat: (erisim: string) => void): void {
  if (!cikisYarim()) return;
  const eski: string[] = [];
  try { for (const D of [localStorage, globalThis.sessionStorage].filter(Boolean)) for (let i = 0; i < D.length; i++) { const k = D.key(i); if (k && /^sb-.+-auth-token$/.test(k)) { const a = (JSON.parse(D.getItem(k)!) as { access_token?: unknown } | null)?.access_token; if (typeof a === 'string') eski.push(a); } } } catch { /* yalnız telefondan silinir */ }
  if (!oturumSilindi()) return;
  cikisIsaretiSil();
  eski.forEach(kapat);
}

/** Kayıtlı oturum kaldıysa siler; telefonda oturum kalmadıysa true */
function oturumSilindi(): boolean {
  const bak = (D: Storage) => { const L: string[] = []; for (let i = 0; i < D.length; i++) { const k = D.key(i); if (k && /^sb-.+-auth-token/.test(k) && !/-code-verifier$/.test(k)) L.push(k); } return L; };
  try {
    return [globalThis.localStorage, globalThis.sessionStorage].filter(Boolean).every((D) => { bak(D).forEach((k) => D.removeItem(k)); return !bak(D).length; });
  } catch { return false; }
}

/**
 * Açılışta kullanılacak oturum. Yarım çıkış önce tamamlanır; işaret yine duruyorsa (oturum telefondan silinemedi) kayıtlı oturum
 * okunabilse de KULLANILMAZ: önceki kişinin hesabı açılmaz (Sürüm 5.1).
 */
export async function acilisOturumu<S>(auth: Auth & { getSession: () => Promise<{ data: { session: S | null } }> }): Promise<S | null> {
  if (cikisYarim()) await cikisTamamla(auth, 'local');
  const { data } = await auth.getSession();
  return cikisYarim() ? null : data.session;
}

let surec: Promise<void> | null = null;
/** Yeni giriş, süren çıkış bitmeden başlamasın (yoksa geç biten çıkış yeni kişinin oturumunu siler) */
export const cikisBitsin = (): Promise<void> => surec ?? Promise.resolve();

export function cikisTamamla(auth: Auth, kapsam: 'global' | 'local' = 'global'): Promise<void> {
  if (surec) return surec;
  cikisIsaretiKoy();
  const dene = async (scope: 'global' | 'local') => { try { return !(await auth.signOut({ scope })).error; } catch { return false; } };
  surec = (async () => {
    if (kapsam === 'local' || !(await dene('global'))) await dene('local');
    if (oturumSilindi()) cikisIsaretiSil();
  })().finally(() => { surec = null; });
  return surec;
}

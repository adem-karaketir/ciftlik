/**
 * Sürüm 4.94: çıkış, internet olmasa da tamamlanır. Supabase'in olağan çıkışı sunucuya ulaşamazsa oturumu telefonda bırakır ve
 * sayfa yenilenince önceki kişi yeniden girmiş olur (ortak telefonda sorun). Bu yüzden:
 *   1. çıkış istenir istenmez telefona işaret konur; işaret dururken kayıtlı oturum kullanılmaz,
 *   2. sunucuya ulaşılırsa eskisi gibi bütün cihazlardaki oturum kapanır, ulaşılamazsa yalnız bu telefondaki silinir,
 *   3. uygulama arada kapatılırsa kalan iş bir sonraki açılışta bitirilir.
 */
const ISARET = 'agrovia_cikis';
interface Auth { signOut: (o?: { scope: 'global' | 'local' }) => Promise<{ error: unknown }> }

export const cikisYarim = (): boolean => { try { return localStorage.getItem(ISARET) === '1'; } catch { return false; } };
export const cikisIsaretiSil = () => { try { localStorage.removeItem(ISARET); } catch { /* yok say */ } };

let surec: Promise<void> | null = null;
/** Yeni giriş, süren çıkış bitmeden başlamasın (yoksa geç biten çıkış yeni kişinin oturumunu siler) */
export const cikisBitsin = (): Promise<void> => surec ?? Promise.resolve();

export function cikisTamamla(auth: Auth, kapsam: 'global' | 'local' = 'global'): Promise<void> {
  if (surec) return surec;
  try { localStorage.setItem(ISARET, '1'); } catch { /* depolama kapalı: oturum zaten saklanmıyor */ }
  const dene = async (scope: 'global' | 'local') => { try { return !(await auth.signOut({ scope })).error; } catch { return false; } };
  surec = (async () => {
    if (kapsam === 'local' || !(await dene('global'))) await dene('local');
    cikisIsaretiSil();
  })().finally(() => { surec = null; });
  return surec;
}

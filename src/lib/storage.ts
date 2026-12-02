/** Yalnızca kullanıcı kolaylıkları (tema, son seçilen dönem) için yerel saklama. Gerçek veriler sunucudadır. */
const P = 'agrovia_';
export const store = {
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem(P + k);
      return v == null ? d : (JSON.parse(v) as T);
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(P + k, JSON.stringify(v));
    } catch {
      /* saklama kapalıysa yok say */
    }
  },
};

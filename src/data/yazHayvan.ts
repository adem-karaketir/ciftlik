/** Hayvan, fotoğraf, üreme, doğum, tedavi ve aşı – yazma işlemleri (Sürüm 4.59'da yaz.ts'ten ayrıldı). */
import { fotoKucult, kareFoto } from '../lib/foto';
import { isoD, today } from '../lib/format';
import { hayvanFoto, hayvanTuret } from './kaynak';
import { isimAnahtar, kupeAnahtar, kupeBuyuk } from '../domain/hayvan';
import { listeAnahtar } from '../domain/edevletListe';
import { ozettenOlaylar } from '../domain/ureme';
import { LISTE_NOTU, dogumHatasi, gebelikHatasi, tamamlaOlaylari, yarimHatasi, type TamamlaGirdi } from '../domain/tamamla';
import { soyKontrol } from '../domain/soy';
import { dogumBabasi, dogumKontrol, dogumNotu, geciciKupeler, type DogumGirdi } from '../domain/dogum';
import type { Asi, AsiTuru } from '../domain/asi';
import type { Cinsiyet, Hayvan } from '../domain/types';
import { type AsiGirdi, DOGUM_EK, SOY_EK, GG_EK, PROFIL_EK, ASI_EK, type HayvanGirdi, type CikisGirdi, type UremeGirdi, type TedaviGirdi, type PgHata, hataMesaji, satirDenetle, fonksiyonYok, d, bos, fotoHatasi, type YaziciBaglam } from './yazOrtak';

export function hayvanYazici(c: YaziciBaglam) {
  const { veri, setVeri, tazele, sb, farm, calistir, hayvanDegistir, yenidenTuret } = c;
  return {

    /** Yeni hayvan (id yoksa) veya düzenleme. Başarılıysa yeni/var olan id döner. */
    async hayvanKaydet(g: HayvanGirdi, id?: string): Promise<{ hata: string | null; id?: string }> {
      const satir = {
        kupe: kupeBuyuk(g.kupe.trim()) as string, kupe_gecici: g.kupeGecici, isim: bos(g.isim), cinsiyet: g.cins, dogum_tarihi: isoD(g.dob), dogum_tahmini: g.dogumTahmini,
        irk: g.irk.trim() || 'Melez', giris: g.giris, anne_id: g.anne ?? null, amac: g.amac ?? null, laktasyon: g.cins === 'D' ? g.lakt ?? null : null, notlar: bos(g.notlar),
        anne_metin: g.anne ? null : bos(g.anneMetin), baba_metin: g.baba ? null : bos(g.babaMetin),
      } as Record<string, unknown>;
      const eski0 = id ? veri.hayvanlar.find((a) => a.id === id) : undefined;
      // baba_id yalnız gerektiğinde gönderilir: soy eki çalıştırılmadıysa diğer kayıtlar bozulmasın
      if (g.baba || eski0?.baba) satir.baba_id = g.baba ?? null;
      // alış fiyatı/tarihi yalnız girildiyse ya da önceden varsa gönderilir (gelir-gider eki çalıştırılmadıysa diğer kayıtlar bozulmasın)
      const alis = g.giris === 'Satın alındı' && g.alisFiyati ? g.alisFiyati : undefined;
      if (alis || eski0?.alisFiyati) { satir.alis_fiyati = alis ?? null; satir.alis_tarihi = alis ? d(g.alisTarihi) : null; }
      const soyHata = soyKontrol(veri.hayvanlar, { id, cins: g.cins, dob: g.dob, anne: g.anne, baba: g.baba });
      if (soyHata) return { hata: soyHata };
      const kupeVar = veri.hayvanlar.some((a) => a.id !== id && kupeAnahtar(a.kupe) === kupeAnahtar(satir.kupe as string));
      if (kupeVar) return { hata: 'Bu küpe numarası zaten kayıtlı. Başka bir numara girin.' };
      const isimVar = !!satir.isim && veri.hayvanlar.some((a) => a.id !== id && a.yasam === 'Aktif' && !!a.isim && isimAnahtar(a.isim) === isimAnahtar(satir.isim as string));
      if (isimVar) return { hata: 'Bu isimde bir hayvan zaten var. Farklı bir isim verin.' };
      const eski = id ? veri.hayvanlar.find((a) => a.id === id) : undefined;
      if (!sb) {
        const yeniId = id ?? 'y' + Date.now();
        const ortak = { kupe: satir.kupe as string, kupeGecici: g.kupeGecici, isim: g.isim.trim(), cins: g.cins, dob: g.dob, dogumTahmini: g.dogumTahmini, irk: satir.irk as string, giris: g.giris, anne: g.anne, baba: g.baba,
          anneMetin: (satir.anne_metin as string | null) ?? undefined, babaMetin: (satir.baba_metin as string | null) ?? undefined, amac: g.amac, lakt: (satir.laktasyon as Hayvan['lakt'] | null) ?? undefined, notlar: bos(g.notlar) ?? undefined,
          alisFiyati: alis, alisTarihi: alis ? g.alisTarihi : undefined };
        if (eski) hayvanDegistir(eski.id, (a) => yenidenTuret({ ...a, ...ortak }));
        else setVeri({ ...veri, hayvanlar: [...veri.hayvanlar, hayvanTuret({ id: yeniId, yasam: 'Aktif', saglikKolon: 'Sağlıklı', isDemo: false, olaylar: [], tedaviler: [], ...ortak })] });
        return { hata: null, id: yeniId };
      }
      let yeniId = id;
      const hata = await calistir(async () => {
        if (eski) {
          const r = await sb.from('animals').update(satir).eq('id', eski.id).select('id');
          if (r.error && /baba_id/.test(r.error.message)) return { error: { code: 'X', message: SOY_EK } };
          if (r.error && /alis_/.test(r.error.message)) return { error: { code: 'X', message: GG_EK } };
          const s = satirDenetle(r);
          if (s.error) return s;
          if (eski.kupe !== satir.kupe) await sb.from('ear_tag_history').insert({ farm_id: farm, animal_id: eski.id, eski: eski.kupe, yeni: satir.kupe, gerekce: bos(g.kupeGerekce) });
          return { error: null };
        }
        const r = await sb.from('animals').insert({ farm_id: farm, ...satir }).select('id').single();
        if (r.error && /baba_id/.test(r.error.message)) return { error: { code: 'X', message: SOY_EK } };
        if (r.error && /alis_/.test(r.error.message)) return { error: { code: 'X', message: GG_EK } };
        if (!r.error) yeniId = r.data.id as string;
        return r;
      });
      return { hata, id: yeniId };
    },

    /**
     * Sürüm 4.16: e-Devlet hayvan listesinden toplu ekleme. Kayıtlı küpeler atlanır. Anne küpesi sürüde (ya da aynı listede) varsa
     * anne bağı kurulur ve hayvan "İşletmede doğdu" sayılır; yoksa annenin küpesi not olarak yazılır ve "Satın alındı" sayılır.
     */
    async hayvanTopluEkle(L: { kupe: string; dob: Date; cins: Cinsiyet; irk?: string; anneKupe?: string }[]): Promise<{ hata: string | null; eklenen: number; ids: string[] }> {
      const mevcut = new Set(veri.hayvanlar.map((a) => listeAnahtar(a.kupe)));
      const gorulen = new Set<string>();
      const yeni = L.filter((h) => { const k = listeAnahtar(h.kupe); if (mevcut.has(k) || gorulen.has(k)) return false; gorulen.add(k); return true; });
      if (!yeni.length) return { hata: null, eklenen: 0, ids: [] };
      const listede = new Map(yeni.map((h) => [listeAnahtar(h.kupe), h]));
      const surude = new Map(veri.hayvanlar.map((a) => [listeAnahtar(a.kupe), a]));
      // Anne dişi ve yavrudan en az 300 gün büyük olmalı (soy kontrolüyle aynı mantık)
      const anneUygun = (h: (typeof yeni)[number]) => {
        if (!h.anneKupe) return false;
        const k = listeAnahtar(h.anneKupe), a = surude.get(k), b = listede.get(k);
        const cins = a?.cins ?? b?.cins, dob = a?.dob ?? b?.dob;
        return cins === 'D' && !!dob && (h.dob.getTime() - dob.getTime()) / 864e5 >= 300;
      };
      const not = LISTE_NOTU;
      const satir = (h: (typeof yeni)[number]) => ({
        kupe: kupeBuyuk(h.kupe.trim()), kupe_gecici: false, isim: null, cinsiyet: h.cins, dogum_tarihi: isoD(h.dob), dogum_tahmini: false,
        irk: h.irk?.trim() || 'Melez', giris: anneUygun(h) ? 'İşletmede doğdu' : 'Satın alındı', anne_id: null, amac: null, laktasyon: null, notlar: not,
        anne_metin: h.anneKupe ?? null,
      });
      if (!sb) {
        const idler = new Map<string, string>();
        const eklenen = yeni.map((h, i) => {
          const id = 'ye' + Date.now() + i; idler.set(listeAnahtar(h.kupe), id);
          return { h, id };
        });
        const hayvanlar = eklenen.map(({ h, id }) => {
          const r = satir(h), anneK = h.anneKupe ? listeAnahtar(h.anneKupe) : '';
          const anne = anneUygun(h) ? surude.get(anneK)?.id ?? idler.get(anneK) : undefined;
          return hayvanTuret({ id, yasam: 'Aktif', saglikKolon: 'Sağlıklı', isDemo: false, olaylar: [], tedaviler: [], kupe: r.kupe, kupeGecici: false, isim: '', cins: h.cins, dob: h.dob,
            dogumTahmini: false, irk: r.irk, giris: r.giris as HayvanGirdi['giris'], anne, anneMetin: anne ? undefined : h.anneKupe, notlar: not });
        });
        setVeri((v) => ({ ...v, hayvanlar: [...v.hayvanlar, ...hayvanlar] }));
        return { hata: null, eklenen: yeni.length, ids: eklenen.map((x) => x.id) };
      }
      let eklenen = 0, ids: string[] = [];
      const hata = await calistir(async () => {
        const r = await sb.from('animals').insert(yeni.map((h) => ({ farm_id: farm, ...satir(h) }))).select('id, kupe');
        if (r.error) return r;
        eklenen = r.data.length; ids = r.data.map((x) => x.id as string);
        const idler = new Map<string, string>([...veri.hayvanlar.map((a) => [listeAnahtar(a.kupe), a.id] as [string, string]), ...r.data.map((x) => [listeAnahtar(x.kupe as string), x.id as string] as [string, string])]);
        const yeniId = new Map(r.data.map((x) => [listeAnahtar(x.kupe as string), x.id as string]));
        for (const h of yeni.filter(anneUygun)) {
          const anne = idler.get(listeAnahtar(h.anneKupe!)), id = yeniId.get(listeAnahtar(h.kupe));
          if (anne && id) await sb.from('animals').update({ anne_id: anne, anne_metin: null }).eq('id', id);
        }
        return { error: null };
      });
      return { hata, eklenen, ids };
    },

    /** Sürüm 5.23: toplu eklenen dişinin isim, son doğum, gebelik ve sağmal/kuru bilgisi tek seferde. Boş bırakılan alan değiştirilmez. */
    async hayvanTamamla(id: string, g: TamamlaGirdi): Promise<string | null> {
      const a = veri.hayvanlar.find((h) => h.id === id);
      if (!a) return 'Hayvan bulunamadı. Sayfayı yenileyip tekrar deneyin.';
      const T = today(), isim = g.isim?.trim();
      const hata = dogumHatasi(a, g, T) || gebelikHatasi(a, g, T) || yarimHatasi(g, T);
      if (hata) return hata;
      if (isim && veri.hayvanlar.some((h) => h.id !== id && h.yasam === 'Aktif' && !!h.isim && isimAnahtar(h.isim) === isimAnahtar(isim))) return 'Bu isimde bir hayvan zaten var. Farklı bir isim verin.';
      const olaylar = tamamlaOlaylari(g, T);
      if (!sb) {
        hayvanDegistir(id, (h) => yenidenTuret({ ...h, isim: isim || h.isim, lakt: g.lakt ?? h.lakt, olaylar: [...(h.olaylar ?? []), ...olaylar.map((o, i) => ({ ...o, id: 't' + Date.now() + id + i }))] }));
        return null;
      }
      const alan = { ...(isim ? { isim } : {}), ...(g.lakt ? { laktasyon: g.lakt } : {}) };
      return calistir(async () => {
        // Önce hayvanın alanları: olay kaydı yarıda kalırsa yeniden denemek kaydı çoğaltmaz
        if (Object.keys(alan).length) { const r = satirDenetle(await sb.from('animals').update(alan).eq('id', id).select('id')); if (r.error) return r; }
        if (!olaylar.length) return { error: null };
        return sb.from('breeding_events').insert(olaylar.map((o) => ({ farm_id: farm, animal_id: id, olay: o.olay, tarih: isoD(o.tarih), sonuc: o.sonuc ?? null, notlar: o.notlar ?? null })));
      });
    },

    /** Fotoğraf yükle / değiştir: küçültülür, işletme klasörüne yüklenir, eskisi silinir */
    async fotoYukle(id: string, dosya: File): Promise<string | null> {
      let blob: Blob;
      try { blob = await fotoKucult(dosya); } catch (e) { return (e as Error).message; }
      if (!sb) { hayvanDegistir(id, (a) => ({ ...a, foto: URL.createObjectURL(blob), fotoYolu: 'yerel' })); return null; }
      const eski = veri.hayvanlar.find((a) => a.id === id)?.fotoYolu;
      const yol = `${farm}/${id}/${Date.now()}.jpg`;
      return calistir(async () => {
        const up = await sb.storage.from('hayvan-foto').upload(yol, blob, { contentType: 'image/jpeg', upsert: false });
        if (up.error) return { error: { code: 'P0001', message: fotoHatasi(up.error.message) } };
        const r = satirDenetle(await sb.from('animals').update({ foto_yolu: yol }).eq('id', id).select('id'));
        if (r.error) { await sb.storage.from('hayvan-foto').remove([yol]); return r; }
        if (eski) await sb.storage.from('hayvan-foto').remove([eski]);
        return { error: null };
      });
    },

    /** Kendi profil fotoğrafını yükle / değiştir (Sürüm 3.60): kare kırpılır, kendi klasörüne yüklenir, eskisi silinir */
    async profilFotoYukle(dosya: File): Promise<string | null> {
      let blob: Blob;
      try { blob = await kareFoto(dosya); } catch (e) { return (e as Error).message; }
      const ben = veri.benId;
      if (!sb) { setVeri((v) => ({ ...v, uyeler: v.uyeler.map((u) => (u.id === ben ? { ...u, foto: URL.createObjectURL(blob), fotoYolu: 'yerel' } : u)) })); return null; }
      if (!veri.profilEki) return PROFIL_EK;
      const eski = veri.uyeler.find((u) => u.id === ben)?.fotoYolu;
      const yol = `${ben}/${Date.now()}.jpg`;
      return calistir(async () => {
        const up = await sb.storage.from('profil-foto').upload(yol, blob, { contentType: 'image/jpeg', upsert: false });
        if (up.error) return { error: { code: 'P0001', message: /bucket not found/i.test(up.error.message) ? PROFIL_EK : fotoHatasi(up.error.message) } };
        const r = await sb.from('user_preferences').upsert({ user_id: ben, profil_foto: yol, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
        if (r.error) { await sb.storage.from('profil-foto').remove([yol]); return /profil_foto/.test(r.error.message) ? { error: { code: 'P0001', message: PROFIL_EK } } : r; }
        if (eski) await sb.storage.from('profil-foto').remove([eski]);
        return { error: null };
      });
    },

    /** Sürüm 4.40: kişi kendi adını değiştirir (59. veritabanı dosyası: adimi_degistir) */
    async adimiDegistir(ad: string): Promise<string | null> {
      const ben = veri.benId, temiz = ad.trim().replace(/\s+/g, ' ');
      if (temiz.length < 2) return 'Adınızı ve soyadınızı yazın.';
      if (!sb) { setVeri((v) => ({ ...v, uyeler: v.uyeler.map((u) => (u.id === ben ? { ...u, ad: temiz } : u)) })); return null; }
      return calistir(async () => {
        const r = await sb.rpc('adimi_degistir', { p_ad: temiz });
        if (r.error && (r.error.code === 'PGRST202' || /adimi_degistir/.test(r.error.message)))
          return { error: { code: 'P0001', message: 'Ad değiştirmek için Supabase\'te 20270127000001_adimi_degistir.sql dosyası çalıştırılmalı.' } };
        return r;
      });
    },

    async profilFotoKaldir(): Promise<string | null> {
      const ben = veri.benId;
      const eski = veri.uyeler.find((u) => u.id === ben)?.fotoYolu;
      if (!sb) { setVeri((v) => ({ ...v, uyeler: v.uyeler.map((u) => (u.id === ben ? { ...u, foto: undefined, fotoYolu: undefined } : u)) })); return null; }
      return calistir(async () => {
        const r = satirDenetle(await sb.from('user_preferences').update({ profil_foto: null, updated_at: new Date().toISOString() }).eq('user_id', ben).select('user_id'));
        if (!r.error && eski) await sb.storage.from('profil-foto').remove([eski]);
        return r;
      });
    },

    async fotoKaldir(id: string): Promise<string | null> {
      const a = veri.hayvanlar.find((h) => h.id === id);
      if (!sb) { hayvanDegistir(id, (h) => ({ ...h, foto: hayvanFoto(h.id, h.irk, h.dob), fotoYolu: undefined })); return null; }
      return calistir(async () => {
        const r = satirDenetle(await sb.from('animals').update({ foto_yolu: null }).eq('id', id).select('id'));
        if (!r.error && a?.fotoYolu) await sb.storage.from('hayvan-foto').remove([a.fotoYolu]);
        return r;
      });
    },

    /**
     * Sürüm 4.25: Sağmal / Kuru toplu ayarı. Sağmaldan kuruya geçen inek için "Kuruya çıkarma" olayı yazılır (geçmiş tutulur);
     * bilgisi olmayan inekte yalnız laktasyon alanı değişir.
     */
    async laktasyonToplu(L: { id: string; lakt: 'Sağmal' | 'Kuru' }[]): Promise<string | null> {
      const H = new Map(veri.hayvanlar.map((a) => [a.id, a]));
      const kuruyaCik = L.filter((x) => x.lakt === 'Kuru' && H.get(x.id)?.lakt === 'Sağmal').map((x) => x.id);
      const sadeKuru = L.filter((x) => x.lakt === 'Kuru' && !kuruyaCik.includes(x.id)).map((x) => x.id);
      const sagmal = L.filter((x) => x.lakt === 'Sağmal').map((x) => x.id);
      const T = today();
      if (!sb) {
        setVeri((v) => ({ ...v, hayvanlar: v.hayvanlar.map((a) => {
          if (kuruyaCik.includes(a.id)) return yenidenTuret({ ...a, lakt: 'Kuru', isDemo: false, olaylar: [...(a.olaylar?.length || !a.isDemo ? a.olaylar ?? [] : ozettenOlaylar(a)), { id: 'k' + Date.now() + a.id, olay: 'kuruya_cikarma', tarih: T, notlar: 'Sağmal / Kuru ekranından' }] });
          if (sadeKuru.includes(a.id)) return { ...a, lakt: 'Kuru' };
          if (sagmal.includes(a.id)) return { ...a, lakt: 'Sağmal' };
          return a;
        }) }));
        return null;
      }
      return calistir(async () => {
        if (kuruyaCik.length) {
          const r = await sb.from('breeding_events').insert(kuruyaCik.map((id) => ({ farm_id: farm, animal_id: id, olay: 'kuruya_cikarma', tarih: isoD(T), notlar: 'Sağmal / Kuru ekranından' })));
          if (r.error) return r;
        }
        for (const [ids, lakt] of [[[...kuruyaCik, ...sadeKuru], 'Kuru'], [sagmal, 'Sağmal']] as const) {
          if (!ids.length) continue;
          const r = satirDenetle(await sb.from('animals').update({ laktasyon: lakt }).in('id', ids).select('id'), ids.length);
          if (r.error) return r;
        }
        return { error: null };
      });
    },

    async hayvanCikis(id: string, c: CikisGirdi): Promise<string | null> {
      const tutar = (c.yasam === 'Satıldı' || c.yasam === 'Kesildi') && c.tutar && c.tutar > 0 ? Math.round(c.tutar * 100) / 100 : undefined;
      if (!sb) { hayvanDegistir(id, (a) => ({ ...a, yasam: c.yasam, cikis: { tarih: c.tarih, neden: c.neden, not: c.not, tutar } })); return null; }
      const satir: Record<string, unknown> = { yasam: c.yasam, cikis_tarihi: isoD(c.tarih), cikis_nedeni: bos(c.neden), cikis_notu: bos(c.not) };
      if (tutar || veri.ggEki) satir.cikis_tutari = tutar ?? null;
      return calistir(async () => {
        const r = await sb.from('animals').update(satir).eq('id', id).select('id');
        return r.error && /cikis_tutari/.test(r.error.message) ? { error: { code: 'X', message: GG_EK } } : satirDenetle(r);
      });
    },

    /**
     * Sürüm 3.84: yanlış/çift girilmiş hayvanı kalıcı siler (3.86'dan beri işletme sahibi ve yönetici; veritabanı dosyası 33).
     * Süt, üreme, tedavi, aşı, tartım kayıtları da silinir; gelir-gider satırları kalır (hayvan bağı kalkar).
     * Başka hayvanın annesi olarak kayıtlıysa silinmez. Satılan/ölen hayvan için "Sürüden çıkar" kullanılır.
     */
    async hayvanSil(id: string): Promise<string | null> {
      const a = veri.hayvanlar.find((h) => h.id === id);
      if (veri.hayvanlar.some((h) => h.anne === id)) return 'Bu hayvan başka hayvanların annesi olarak kayıtlı, silinemez. Önce yavrularının anne bilgisini değiştirin.';
      if (!sb) {
        setVeri((v) => ({ ...v, hayvanlar: v.hayvanlar.filter((h) => h.id !== id).map((h) => (h.baba === id ? { ...h, baba: undefined } : h)), asilar: v.asilar.filter((x) => x.hayvanId !== id) }));
        return null;
      }
      try {
        // Sürüm 4.14: görevdeki hayvan bağı veritabanında kendiliğinden boşalır (50. dosya). Eski veritabanında görev bağı
        // silmeyi engellerse bağ kaldırılıp yeniden denenir (önceden bağ silmeden önce kaldırılıyordu; silme olmazsa görev bağsız kalıyordu).
        let r = await sb.from('animals').delete().eq('id', id).select('id');
        if (r.error?.code === '23503' && /tasks/.test(r.error.message + (r.error.details ?? ''))) {
          await sb.from('tasks').update({ animal_id: null }).eq('animal_id', id);
          r = await sb.from('animals').delete().eq('id', id).select('id');
        }
        if (r.error) return r.error.code === '23503' ? 'Bu hayvana bağlı başka kayıtlar olduğu için silinemedi. Satıldı/öldüyse "Sürüden çıkar"ı kullanın.' : hataMesaji(r.error);
        if (!r.data?.length) return veri.isletme.rol === 'yonetici' ? 'Silme yetkiniz henüz açılmadı: işletme sahibinin 33. veritabanı dosyasını (hayvan silme) çalıştırması gerekiyor.' : 'Bu hayvanı silme yetkiniz yok.';
        if (a?.fotoYolu) await sb.storage.from('hayvan-foto').remove([a.fotoYolu]);
        await tazele().catch(() => undefined); // silindi: ekranın yenilenememesi hata değildir (Sürüm 4.92)
        return null;
      } catch (e) { return hataMesaji(e as PgHata); }
    },

    async hayvanGeriAl(id: string): Promise<string | null> {
      if (!sb) { hayvanDegistir(id, (a) => ({ ...a, yasam: 'Aktif', cikis: undefined })); return null; }
      return calistir(async () => satirDenetle(await sb.from('animals').update({ yasam: 'Aktif', cikis_tarihi: null, cikis_nedeni: null, cikis_notu: null, ...(veri.ggEki ? { cikis_tutari: null } : {}) }).eq('id', id).select('id')));
    },

    async uremeEkle(id: string, o: UremeGirdi): Promise<string | null> {
      const lakt = o.olay === 'dogum' ? 'Sağmal' : o.olay === 'kuruya_cikarma' ? 'Kuru' : undefined;
      if (!sb) {
        hayvanDegistir(id, (a) => yenidenTuret({ ...a, lakt: lakt ?? a.lakt, isDemo: false, olaylar: [...(a.olaylar?.length || !a.isDemo ? a.olaylar ?? [] : ozettenOlaylar(a)), { id: 'y' + Date.now() + id, olay: o.olay, tarih: o.tarih, sonuc: o.sonuc, boga: o.boga, yontem: o.yontem, notlar: o.notlar, maliyet: o.maliyet }] }));
        return null;
      }
      return calistir(async () => {
        const r = await sb.from('breeding_events').insert({ farm_id: farm, animal_id: id, olay: o.olay, tarih: isoD(o.tarih), sonuc: o.sonuc ?? null, boga: bos(o.boga), yontem: o.yontem ?? null, notlar: bos(o.notlar), maliyet: o.maliyet && o.maliyet > 0 ? o.maliyet : null });
        if (r.error || !lakt) return r;
        return satirDenetle(await sb.from('animals').update({ laktasyon: lakt }).eq('id', id).select('id'));
      });
    },

    /**
     * Doğum ekranı (Bölüm 15.8): doğum olayı + yavrular (ikiz/üçüz, ölü yavru arşive) + anne güncellemesi
     * (Sağmal) ya da anne kaybı (Öldü). Hepsi tek seferde; deneme modunda tek güncellemeyle.
     */
    async dogumKaydet(anneId: string, g: DogumGirdi): Promise<{ hata: string | null; yavruIds: string[] }> {
      const anne = veri.hayvanlar.find((h) => h.id === anneId);
      if (!anne) return { hata: 'Anne bulunamadı.', yavruIds: [] };
      const kontrol = dogumKontrol(anne, g, veri.hayvanlar, today());
      if (kontrol) return { hata: kontrol, yavruIds: [] };
      const baba = dogumBabasi(anne, veri.hayvanlar);
      const kayit = g.yavrular.filter((v) => v.canli || v.kaydet);
      const gecici = geciciKupeler(anne, veri.hayvanlar, kayit.filter((v) => !v.kupe.trim()).length);
      const satirlar = kayit.map((v) => {
        const kupe = v.kupe.trim() ? kupeBuyuk(v.kupe.trim()) : gecici.shift()!;
        return { kupe, kupe_gecici: !v.kupe.trim(), isim: bos(v.isim), cinsiyet: v.cins, dogum_tarihi: isoD(g.tarih), irk: v.irk.trim() || 'Melez', giris: 'İşletmede doğdu',
          anne_id: anne.id, baba_metin: baba.id ? null : baba.ad ?? null, ...(baba.id ? { baba_id: baba.id } : {}),
          notlar: v.agirlik ? `Doğum ağırlığı: ${String(v.agirlik).replace('.', ',')} kg` : null,
          ...(v.canli ? {} : { yasam: 'Öldü' as const, cikis_tarihi: isoD(g.tarih), cikis_nedeni: 'Ölü doğum' }) };
      });
      const yavruVar = g.yavrular.length > 0;
      const olay = { olay: 'dogum' as const, tarih: g.tarih, sonuc: g.sonuc === 'olu' || (yavruVar && g.yavrular.every((v) => !v.canli)) ? 'olu_dogum' : g.sonuc === 'anne_oldu' ? 'anne_oldu' : undefined,
        notlar: dogumNotu(g) || undefined };
      if (!sb) {
        const ids = satirlar.map((_, i) => 'y' + Date.now() + '-' + i);
        setVeri((v) => ({ ...v, hayvanlar: [...v.hayvanlar.map((a) => {
          if (a.id !== anne.id) return a;
          const olaylar = [...(a.olaylar?.length || !a.isDemo ? a.olaylar ?? [] : ozettenOlaylar(a)), ...(yavruVar || g.sonuc !== 'anne_oldu' ? [{ id: 'y' + Date.now() + a.id, ...olay }] : [])];
          const yeni = yenidenTuret({ ...a, isDemo: false, olaylar, lakt: g.sonuc === 'anne_oldu' ? a.lakt : 'Sağmal' });
          return g.sonuc === 'anne_oldu' ? { ...yeni, yasam: 'Öldü' as const, cikis: { tarih: g.tarih, neden: g.anneNeden?.trim() || 'Doğumda öldü' } } : yeni;
        }), ...satirlar.map((r, i) => {
          const h = hayvanTuret({ id: ids[i], kupe: r.kupe, kupeGecici: r.kupe_gecici, isim: r.isim ?? '', cins: r.cinsiyet, dob: g.tarih, irk: r.irk, yasam: r.yasam ?? 'Aktif', giris: 'İşletmede doğdu',
            anne: anne.id, baba: baba.id, babaMetin: r.baba_metin ?? undefined, notlar: r.notlar ?? undefined, saglikKolon: 'Sağlıklı', isDemo: false, olaylar: [], tedaviler: [] });
          return r.yasam ? { ...h, cikis: { tarih: g.tarih, neden: 'Ölü doğum' } } : h;
        })] }));
        return { hata: null, yavruIds: ids.filter((_, i) => !satirlar[i].yasam) };
      }
      const yavruIds: string[] = [];
      const hata = await calistir(async () => {
        // Sürüm 4.30 (rapor 4, H-03): doğum olayı, yavrular ve annenin durumu tek işlemde; yarıda kesilirse hiçbiri yazılmaz.
        // 54. dosya henüz çalıştırılmadıysa eski yoldan (adım adım) devam edilir.
        const rpc = await sb.rpc('dogum_kaydet', { p_farm: farm, p_anne: anne.id, p_tarih: isoD(g.tarih), p_olay: yavruVar || g.sonuc !== 'anne_oldu',
          p_sonuc: olay.sonuc ?? null, p_notlar: olay.notlar ?? null, p_yavrular: satirlar, p_anne_oldu: g.sonuc === 'anne_oldu', p_anne_neden: g.anneNeden?.trim() || null });
        if (!fonksiyonYok(rpc.error)) {
          if (!rpc.error && Array.isArray(rpc.data)) yavruIds.push(...(rpc.data as string[]));
          return rpc;
        }
        if (yavruVar || g.sonuc !== 'anne_oldu') {
          const e = await sb.from('breeding_events').insert({ farm_id: farm, animal_id: anne.id, olay: 'dogum', tarih: isoD(g.tarih), sonuc: olay.sonuc ?? null, notlar: olay.notlar ?? null });
          if (e.error) return e;
        }
        for (const r of satirlar) {
          let x = await sb.from('animals').insert({ farm_id: farm, ...r }).select('id').single();
          // soy eki yoksa babayı adıyla yaz
          if (x.error && /baba_id/.test(x.error.message)) { const { baba_id: _b, ...r2 } = r as typeof r & { baba_id?: string }; void _b; x = await sb.from('animals').insert({ farm_id: farm, ...r2, baba_metin: baba.ad ?? null }).select('id').single(); }
          if (x.error) return x;
          if (!r.yasam) yavruIds.push(x.data.id as string);
        }
        return satirDenetle(await (g.sonuc === 'anne_oldu'
          ? sb.from('animals').update({ yasam: 'Öldü', cikis_tarihi: isoD(g.tarih), cikis_nedeni: g.anneNeden?.trim() || 'Doğumda öldü' }).eq('id', anne.id).select('id')
          : sb.from('animals').update({ laktasyon: 'Sağmal' }).eq('id', anne.id).select('id')));
      });
      return { hata, yavruIds };
    },

    /** "Henüz doğmadı": doğum uyarısını 1–3 gün ertele (Bölüm 15.8) */
    async dogumErtele(id: string, gun: 1 | 2 | 3): Promise<string | null> {
      const o = { olay: 'dogum_erteleme' as const, tarih: today(), sonuc: String(gun) };
      if (!sb) {
        hayvanDegistir(id, (a) => yenidenTuret({ ...a, isDemo: false, olaylar: [...(a.olaylar?.length || !a.isDemo ? a.olaylar ?? [] : ozettenOlaylar(a)), { id: 'y' + Date.now() + id, ...o }] }));
        return null;
      }
      return calistir(async () => {
        const r = await sb.from('breeding_events').insert({ farm_id: farm, animal_id: id, olay: o.olay, tarih: isoD(o.tarih), sonuc: o.sonuc });
        if (r.error && /dogum_erteleme|invalid input value for enum/.test(r.error.message)) return { error: { code: 'X', message: DOGUM_EK } };
        return r;
      });
    },

    /** Toplu kızgınlık / tohumlama (Bölüm 15.3–15.4): her hayvana ayrı olay */
    async uremeTopluEkle(ids: string[], o: UremeGirdi): Promise<string | null> {
      if (!ids.length) return 'En az bir hayvan seçin.';
      if (!sb) {
        for (const id of ids) hayvanDegistir(id, (a) => yenidenTuret({ ...a, isDemo: false, olaylar: [...(a.olaylar?.length || !a.isDemo ? a.olaylar ?? [] : ozettenOlaylar(a)), { id: 'y' + Date.now() + id, olay: o.olay, tarih: o.tarih, sonuc: o.sonuc, boga: o.boga, yontem: o.yontem, notlar: o.notlar, maliyet: o.maliyet }] }));
        return null;
      }
      return calistir(() => sb.from('breeding_events').insert(ids.map((id) => ({ farm_id: farm, animal_id: id, olay: o.olay, tarih: isoD(o.tarih), sonuc: o.sonuc ?? null, boga: bos(o.boga), yontem: o.yontem ?? null, notlar: bos(o.notlar), maliyet: o.maliyet && o.maliyet > 0 ? o.maliyet : null }))));
    },

    async tedaviEkle(id: string, t: TedaviGirdi): Promise<string | null> {
      if (!sb) {
        // örnek hayvanın üreme özeti olaylara çevrilir; yoksa yeniden türetmede son doğum kaybolur ve inek "Düve"ye döner (Sürüm 3.50)
        hayvanDegistir(id, (a) => yenidenTuret({ ...a, isDemo: false, olaylar: a.olaylar?.length || !a.isDemo ? a.olaylar : ozettenOlaylar(a), tedaviler: [{ id: 'y' + Date.now(), ...t }, ...(a.tedaviler ?? [])] }));
        return null;
      }
      return calistir(() => sb.from('treatments').insert({ farm_id: farm, animal_id: id, ilac: t.ilac.trim(), baslangic: isoD(t.baslangic), bitis: d(t.bitis),
        sut_bekleme_bitis: d(t.sutBitis), et_bekleme_bitis: d(t.etBitis), notlar: bos(t.notlar), maliyet: t.maliyet && t.maliyet > 0 ? t.maliyet : null }));
    },

    /* ---------- Gelir-gider (Bölüm 11; Sürüm 3.32) – yalnız sahip/yönetici ---------- */
    async asiKaydet(g: AsiGirdi): Promise<string | null> {
      if (!g.hayvanIds.length) return 'En az bir hayvan seçin.';
      if (!sb) {
        const yeni: Asi[] = g.hayvanIds.map((h, i) => ({ id: 'ya' + Date.now() + i, hayvanId: h, turId: g.turId, ad: g.ad.trim(), tarih: g.tarih, doz: g.doz, lot: g.lot, uygulayan: g.uygulayan, sonraki: g.sonraki, notlar: g.notlar }));
        setVeri((v) => ({ ...v, asilar: [...yeni, ...v.asilar] }));
        return null;
      }
      if (!veri.asiEki) return ASI_EK;
      return calistir(() => sb.from('vaccinations').insert(g.hayvanIds.map((h) => ({ farm_id: farm, animal_id: h, vaccine_type_id: g.turId ?? null, asi_adi: g.ad.trim(), tarih: isoD(g.tarih),
        doz: bos(g.doz), lot: bos(g.lot), uygulayan: bos(g.uygulayan), sonraki_tarih: d(g.sonraki), notlar: bos(g.notlar) }))));
    },
    /** Sürüm 5.23: bir hayvanın e-Devlet'teki aşıları tek seferde. Arka planda çalıştığı için bütün veriler yeniden yüklenmez, yalnız yeni aşılar ekrana eklenir. */
    async asilariEkle(hayvanId: string, L: { turId?: string; ad: string; tarih: Date }[]): Promise<string | null> {
      const not = 'e-Devlet kaydından';
      const ekle = (ids: string[]) => setVeri((v) => ({ ...v, asilar: [...L.map((x, i): Asi => ({ id: ids[i], hayvanId, turId: x.turId, ad: x.ad, tarih: x.tarih, notlar: not })), ...v.asilar] }));
      if (!sb) { ekle(L.map((_, i) => 'ye' + Date.now() + i)); return null; }
      if (!veri.asiEki) return ASI_EK;
      try {
        const r = await sb.from('vaccinations').insert(L.map((x) => ({ farm_id: farm, animal_id: hayvanId, vaccine_type_id: x.turId ?? null, asi_adi: x.ad, tarih: isoD(x.tarih), notlar: not }))).select('id');
        if (r.error) return hataMesaji(r.error);
        ekle(r.data.map((x) => x.id as string));
        return null;
      } catch (e) { return hataMesaji(e as PgHata); }
    },
    async asiSil(id: string): Promise<string | null> {
      if (!sb) { setVeri((v) => ({ ...v, asilar: v.asilar.filter((x) => x.id !== id) })); return null; }
      return calistir(async () => satirDenetle(await sb.from('vaccinations').delete().eq('id', id).select('id')));
    },
    /** Aşı türü ekle/düzelt (yalnız yönetici/sahip) */
    async asiTuruKaydet(t: Omit<AsiTuru, 'id'> & { id?: string }): Promise<string | null> {
      const ad = t.ad.trim().toLocaleLowerCase('tr-TR');
      if (veri.asiTurleri.some((x) => x.id !== t.id && x.ad.trim().toLocaleLowerCase('tr-TR') === ad)) return 'Bu adla bir aşı zaten var.';
      if (!sb) {
        setVeri((v) => ({ ...v, asiTurleri: t.id ? v.asiTurleri.map((x) => (x.id === t.id ? { ...x, ...t, id: x.id } : x)) : [...v.asiTurleri, { ...t, id: 'yt' + Date.now() }] }));
        return null;
      }
      if (!veri.asiEki) return ASI_EK;
      const satir = { farm_id: farm, ad: t.ad.trim(), tekrar_gun: t.tekrarGun ?? null, hatirlatma_gun: t.hatirlatmaGun, kimlere: t.kimlere, notlar: bos(t.notlar), aktif: t.aktif };
      return calistir(async () => (t.id ? satirDenetle(await sb.from('vaccine_types').update(satir).eq('id', t.id).select('id')) : sb.from('vaccine_types').insert(satir)));
    },
    async onerilenAsilariEkle(L: Omit<AsiTuru, 'id'>[]): Promise<string | null> {
      const var_ = new Set(veri.asiTurleri.map((t) => t.ad.toLocaleLowerCase('tr-TR')));
      const yeni = L.filter((t) => !var_.has(t.ad.toLocaleLowerCase('tr-TR')));
      if (!yeni.length) return null;
      if (!sb) { setVeri((v) => ({ ...v, asiTurleri: [...v.asiTurleri, ...yeni.map((t, i) => ({ ...t, id: 'yt' + Date.now() + i }))] })); return null; }
      if (!veri.asiEki) return ASI_EK;
      return calistir(() => sb.from('vaccine_types').insert(yeni.map((t) => ({ farm_id: farm, ad: t.ad, tekrar_gun: t.tekrarGun ?? null, hatirlatma_gun: t.hatirlatmaGun, kimlere: t.kimlere, notlar: bos(t.notlar), aktif: t.aktif }))));
    },

    /* ---------- Yem ---------- */
  };
}

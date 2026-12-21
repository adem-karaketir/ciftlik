/** Ayarlar, besi/tartım, sağım sırası, ilk kurulum ve görevler – yazma işlemleri (Sürüm 4.59'da yaz.ts'ten ayrıldı). */
import { fotoKucult } from '../lib/foto';
import { isoD, today, addDays } from '../lib/format';
import { type IsletmeAyar } from './kaynak';
import { uremeAyarNormal, uremeAyarUygula, type UremeAyar } from '../domain/hayvan';
import { sonrakiTarih } from '../domain/gorev';
import { tartimHatasi, type Tartim } from '../domain/besi';
import type { Gorev } from '../domain/types';
import { SAGIM_EK, OLCUM_AYAR_EK, BESI_HEDEF_EK, PERSONEL_CIKIS_EK, BESI_AYAR_EK, TARTIM_EK, type TartimGirdi, type KurulumGirdi, type GorevGirdi, bos, GOREV_EK, AYAR_EK, fotoHatasi, type YaziciBaglam } from './yazOrtak';
import { finansYazici } from './yazFinans';

export function ayarYazici(c: YaziciBaglam) {
  const { veri, setVeri, sb, farm, calistir, yenidenTuret } = c;
  return {
    async ayarKaydet(p: Partial<Omit<IsletmeAyar, 'ek'>>): Promise<string | null> {
      if (!sb) { setVeri((v) => ({ ...v, isletme: { ...v.isletme, ayar: { ...v.isletme.ayar, ...p } } })); return null; }
      const satir: Record<string, unknown> = {};
      if (p.sutTakip) satir.sut_takip = p.sutTakip;
      if (p.yemTakip) satir.yem_takip = p.yemTakip;
      if (p.gorev !== undefined) satir.gorev_acik = p.gorev;
      if (p.gorevFoto) satir.gorev_foto = p.gorevFoto;
      if (p.besi !== undefined) satir.besi_acik = p.besi;
      if (p.personelCikis !== undefined) satir.personel_cikis = p.personelCikis;
      if (p.sagimSayisi) satir.sagim_sayisi = p.sagimSayisi;
      if (p.olcumGunu !== undefined) satir.olcum_gunu = p.olcumGunu;
      if (p.besiHedef !== undefined) satir.besi_hedef_kg = p.besiHedef;
      return calistir(async () => {
        const r = await sb.from('farm_settings').update(satir).eq('farm_id', farm).select('farm_id');
        if (r.error && /besi_acik/.test(r.error.message)) return { error: { code: 'X', message: BESI_AYAR_EK } };
        if (r.error && /personel_cikis/.test(r.error.message)) return { error: { code: 'X', message: PERSONEL_CIKIS_EK } };
        if (r.error && /besi_hedef/.test(r.error.message)) return { error: { code: 'X', message: BESI_HEDEF_EK } };
        if (r.error && /sagim_sayisi|olcum_gunu/.test(r.error.message)) return { error: { code: 'X', message: OLCUM_AYAR_EK } };
        if (r.error && /gorev_acik|gorev_foto/.test(r.error.message)) return { error: { code: 'X', message: AYAR_EK } };
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },

    /** Üreme süreleri (Bölüm 15.1; Sürüm 3.31) – yalnız sahip/yönetici. Hayvanların üreme durumu yeni sürelerle yeniden hesaplanır. */
    async uremeAyarKaydet(u: UremeAyar): Promise<string | null> {
      const n = uremeAyarNormal(u);
      if (!sb) {
        uremeAyarUygula(n);
        setVeri((v) => ({ ...v, isletme: { ...v.isletme, ayar: { ...v.isletme.ayar, ureme: { ...n } } }, hayvanlar: v.hayvanlar.map(yenidenTuret) }));
        return null;
      }
      return calistir(async () => {
        const r = await sb.from('farm_settings').update({ ureme: n }).eq('farm_id', farm).select('farm_id');
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },

    /* ---------- Besi ve tartım (Sürüm 3.57) ---------- */
    /** Tartım kaydeder; aynı hayvana aynı gün ikinci ölçüm öncekini günceller */
    async tartimKaydet(g: TartimGirdi): Promise<string | null> {
      if (!g.olcumler.length) return 'En az bir hayvanın ağırlığını girin.';
      if (g.tarih > today()) return 'İleri bir tarihe tartım girilemez.';
      for (const o of g.olcumler) { const h = tartimHatasi(o.kg); if (h) return h; }
      const notlar = bos(g.notlar) ?? undefined;
      if (!sb) {
        const t = isoD(g.tarih);
        setVeri((v) => {
          const ids = new Set(g.olcumler.map((o) => o.hayvanId));
          const kalan = v.tartimlar.filter((x) => !(ids.has(x.hayvanId) && isoD(x.tarih) === t));
          const yeni: Tartim[] = g.olcumler.map((o, i) => ({ id: 'yw' + Date.now() + i, hayvanId: o.hayvanId, tarih: g.tarih, kg: o.kg, yontem: g.yontem, notlar }));
          return { ...v, tartimlar: [...kalan, ...yeni] };
        });
        return null;
      }
      if (!veri.tartimEki) return TARTIM_EK;
      return calistir(() => sb.from('weighings').upsert(g.olcumler.map((o) => ({ farm_id: farm, animal_id: o.hayvanId, tarih: isoD(g.tarih), kg: o.kg, yontem: g.yontem, notlar: notlar ?? null })),
        { onConflict: 'animal_id,tarih' }));
    },
    async tartimSil(id: string): Promise<string | null> {
      if (!sb) { setVeri((v) => ({ ...v, tartimlar: v.tartimlar.filter((x) => x.id !== id) })); return null; }
      return calistir(async () => {
        const r = await sb.from('weighings').delete().eq('id', id).select('id');
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },
    /** Karkas randımanı (%), yalnız sahip/yönetici */
    async karkasRandimanKaydet(n: number): Promise<string | null> {
      if (!Number.isFinite(n) || n < 40 || n > 75) return 'Karkas randımanı %40 ile %75 arasında olmalı.';
      const r1 = Math.round(n * 10) / 10;
      if (!sb) { setVeri((v) => ({ ...v, isletme: { ...v.isletme, ayar: { ...v.isletme.ayar, karkasRandiman: r1 } } })); return null; }
      if (!veri.tartimEki) return TARTIM_EK;
      return calistir(async () => {
        const r = await sb.from('farm_settings').update({ karkas_randiman: r1 }).eq('farm_id', farm).select('farm_id');
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },

    /** Hayvan bazlı süt girişinde sağım sırası (Sürüm 3.26) – yalnız sahip/yönetici */
    async sagimSirasiKaydet(ids: string[]): Promise<string | null> {
      if (!sb) { setVeri((v) => ({ ...v, isletme: { ...v.isletme, ayar: { ...v.isletme.ayar, sagimSirasi: ids } } })); return null; }
      if (!veri.isletme.ayar.sagimEki) return SAGIM_EK;
      return calistir(async () => {
        const r = await sb.from('farm_settings').update({ sagim_sirasi: ids }).eq('farm_id', farm).select('farm_id');
        if (r.error && /sagim_sirasi/.test(r.error.message)) return { error: { code: 'X', message: SAGIM_EK } };
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },

    /* ---------- İşletme kurulumu ---------- */
    /** Genişletilmiş kurulum sihirbazının sonunda tek seferde kaydeder (Sürüm 3.10). Boş bırakılan adımlar varsayılanda kalır. */
    async kurulumTamamla(g: KurulumGirdi): Promise<string | null> {
      const temizAd = g.ad.trim().replace(/\s+/g, ' ');
      if (!sb) {
        setVeri((v) => ({ ...v, isletme: { ...v.isletme, ad: temizAd, konum: g.konum, kurulumTamam: true, tipi: g.tipi ?? v.isletme.tipi, sutAlici: g.sutAlici ?? v.isletme.sutAlici, yemTedarik: g.yemTedarik ?? v.isletme.yemTedarik,
          ayar: { ...v.isletme.ayar, sutTakip: g.sutTakip ?? v.isletme.ayar.sutTakip, yemTakip: g.yemTakip ?? v.isletme.ayar.yemTakip } },
          tank: g.tankKapasite ? { ...v.tank, kapasite: g.tankKapasite } : v.tank }));
      } else {
        const EK = 'Kayıt eki (SQL) henüz çalıştırılmamış. Supabase\'te kayıt SQL dosyasını çalıştırın.';
        const e1 = await calistir(async () => {
          const r = await sb.from('farms').update({ ad: temizAd, ulke: g.konum.ulke, il: g.konum.il ?? null, ilce: bos(g.konum.ilce), mahalle: bos(g.konum.mahalle),
            enlem: g.konum.enlem ?? null, boylam: g.konum.boylam ?? null, kurulum_tamam: true, ...(g.tipi ? { isletme_tipi: g.tipi } : {}) }).eq('id', farm).select('id');
          if (r.error) return /isletme_tipi/.test(r.error.message) ? { error: { code: 'X', message: EK } }
            : /ulke|mahalle|enlem|kurulum_tamam/.test(r.error.message) ? { error: { code: 'X', message: 'Kurulum eki (SQL) henüz çalıştırılmamış. Supabase\'te kurulum SQL dosyasını çalıştırın.' } } : r;
          if (!r.data?.length) return { error: { code: '42501', message: 'permission' } };
          return r;
        });
        if (e1) return e1;
        const ayar: Record<string, unknown> = {};
        if (g.tankKapasite) ayar.tank_kapasite_l = g.tankKapasite;
        if (g.sutTakip) ayar.sut_takip = g.sutTakip;
        if (g.yemTakip) ayar.yem_takip = g.yemTakip;
        if (g.sutAlici) ayar.sut_alici = g.sutAlici;
        if (g.yemTedarik) ayar.yem_tedarik = g.yemTedarik;
        if (Object.keys(ayar).length) {
          const e2 = await calistir(async () => {
            const r = await sb.from('farm_settings').update(ayar).eq('farm_id', farm).select('farm_id');
            if (r.error && /sut_alici|yem_tedarik/.test(r.error.message)) return { error: { code: 'X', message: EK } };
            return r;
          });
          if (e2) return 'İşletme kaydedildi ama ayarlar kaydedilemedi: ' + e2;
        }
      }
      if (g.sutFiyati) { const e = await finansYazici(c).fiyatGir({ kod: 'sut', fiyat: g.sutFiyati, tarih: today(), not: 'Kurulumda girildi' }); if (e) return 'Süt fiyatı kaydedilemedi: ' + e; }
      if (g.acilisBakiye) { const e = await finansYazici(c).koopEkle({ tur: 'acilis', tarih: today(), tutar: g.acilisBakiye, aciklama: 'Açılış bakiyesi (kurulum)' }); if (e) return 'Açılış bakiyesi kaydedilemedi: ' + e; }
      return null;
    },

    /* ---------- Görevler (Bölüm 14) ---------- */
    async gorevKaydet(g: GorevGirdi, id?: string): Promise<string | null> {
      const satir = { baslik: g.baslik.trim().replace(/\s+/g, ' '), aciklama: bos(g.aciklama), atanan: g.atanan ?? null, animal_id: g.hayvanId ?? null,
        baslangic: isoD(g.baslangic), son_tarih: g.sonTarih ? isoD(g.sonTarih) : null, oncelik: g.oncelik, tekrar: g.tekrar };
      if (!sb) {
        const yeni: Partial<Gorev> = { baslik: satir.baslik, aciklama: satir.aciklama ?? undefined, atanan: g.atanan, hayvanId: g.hayvanId, baslangic: g.baslangic, sonTarih: g.sonTarih, oncelik: g.oncelik, tekrar: g.tekrar };
        setVeri((v) => ({ ...v, gorevler: id ? v.gorevler.map((x) => (x.id === id ? { ...x, ...yeni } : x))
          : [...v.gorevler, { ...(yeni as Gorev), id: 'y' + Date.now(), durum: 'bekliyor', olusturan: v.benId, olusturma: new Date() }] }));
        return null;
      }
      return calistir(async () => {
        const r = id ? await sb.from('tasks').update(satir).eq('id', id).select('id') : await sb.from('tasks').insert({ farm_id: farm, ...satir }).select('id');
        if (r.error && (r.error.code === '42P01' || /relation .*tasks|tasks.* does not exist|schema cache/i.test(r.error.message))) return { error: { code: 'X', message: GOREV_EK } };
        if (!r.error && !r.data?.length) return { error: { code: '42501', message: 'permission' } };
        return r;
      });
    },
    /** Görevi tamamlar; fotoğraf verilirse küçültülüp işletmenin görev klasörüne yüklenir (Sürüm 3.18) */
    async gorevTamamla(g: Gorev, not?: string, foto?: File): Promise<string | null> {
      let blob: Blob | undefined;
      if (foto) { try { blob = await fotoKucult(foto); } catch (e) { return (e as Error).message; } }
      if (!sb) {
        setVeri((v) => {
          const L = v.gorevler.map((x) => (x.id === g.id ? { ...x, durum: 'yapildi' as const, yapan: v.benId, yapildiZaman: new Date(), yapildiNot: bos(not) ?? undefined,
            yapildiFoto: blob ? URL.createObjectURL(blob) : undefined } : x));
          const s2 = sonrakiTarih(g);
          if (s2 && !L.some((x) => x.id === g.id + '-s')) {
            const sure = g.sonTarih ? Math.round((g.sonTarih.getTime() - g.baslangic.getTime()) / 86400000) : null;
            L.push({ ...g, id: g.id + '-s', baslangic: s2, sonTarih: sure == null ? undefined : addDays(s2, sure), durum: 'bekliyor', yapan: undefined, yapildiZaman: undefined, yapildiNot: undefined });
          }
          return { ...v, gorevler: L };
        });
        return null;
      }
      if (!blob) return calistir(() => sb.rpc('gorev_tamamla', { p_id: g.id, p_not: bos(not) }));
      const yol = `${farm}/${g.id}/${Date.now()}.jpg`;
      return calistir(async () => {
        const up = await sb.storage.from('gorev-foto').upload(yol, blob, { contentType: 'image/jpeg', upsert: false });
        if (up.error) return { error: { code: 'P0001', message: /bucket not found/i.test(up.error.message) ? AYAR_EK : fotoHatasi(up.error.message) } };
        const r = await sb.rpc('gorev_tamamla', { p_id: g.id, p_not: bos(not), p_foto: yol });
        if (r.error) await sb.storage.from('gorev-foto').remove([yol]);
        return r;
      });
    },
    /** Tamamlanmış görevin fotoğrafını göstermek için geçici adres */
    async gorevFotoAdres(g: Gorev): Promise<string | null> {
      if (!g.yapildiFoto) return null;
      if (!sb) return g.yapildiFoto;
      const { data } = await sb.storage.from('gorev-foto').createSignedUrl(g.yapildiFoto, 3600);
      return data?.signedUrl ?? null;
    },
    async gorevGeriAl(g: Gorev): Promise<string | null> {
      if (!sb) { setVeri((v) => ({ ...v, gorevler: v.gorevler.map((x) => (x.id === g.id ? { ...x, durum: 'bekliyor', yapan: undefined, yapildiZaman: undefined, yapildiNot: undefined, yapildiFoto: undefined } : x)) })); return null; }
      return calistir(() => sb.rpc('gorev_geri_al', { p_id: g.id }));
    },
    async gorevIptal(g: Gorev, gerekce?: string): Promise<string | null> {
      if (!sb) { setVeri((v) => ({ ...v, gorevler: v.gorevler.map((x) => (x.id === g.id ? { ...x, durum: 'iptal', iptalGerekce: bos(gerekce) ?? undefined } : x)) })); return null; }
      return calistir(() => sb.rpc('gorev_iptal', { p_id: g.id, p_gerekce: bos(gerekce) }));
    },

    /* ---------- Fiyat listesi ---------- */
  };
}

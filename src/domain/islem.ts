/**
 * İşlem geçmişi (Bölüm 39; Sürüm 3.17): veritabanının denetim kaydı (audit_log) satırlarını
 * "kim, ne zaman, ne yaptı" biçiminde sade Türkçe cümleye çevirir.
 */
import { nf, tl } from '../lib/format';

export interface DenetimSatiri {
  id: number;
  tablo: string;
  islem: 'INSERT' | 'UPDATE' | 'DELETE';
  eski: Record<string, unknown> | null;
  yeni: Record<string, unknown> | null;
  kullanici: string | null;
  zaman: Date;
}
export type IslemTur = 'hayvan' | 'ureme' | 'saglik' | 'sut' | 'yem' | 'finans' | 'fiyat' | 'gorev' | 'ayar';
export interface IslemMetni {
  baslik: string;
  detay?: string;
  tur: IslemTur;
  /** sistemin kendiliğinden yaptığı (günlük yem tüketimi, tekrarlayan görevin yenisi) */
  otomatik?: boolean;
  /** iptal / silme / geri alma */
  geriAlma?: boolean;
}
export interface IslemBaglam {
  kupe: (animalId: string) => string | undefined;
  yem: (feedId: string) => string | undefined;
}

const s = (v: unknown) => (v == null ? '' : String(v));
const n = (v: unknown) => Number(v ?? 0);
/** 405 → "405", 412,5 → "412,5" */
const sayi = (x: number) => nf(x, x % 1 ? 1 : 0);
const tarihMetni = (v: unknown) => {
  const t = s(v).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return '';
  const [y, m, d] = t.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
};
const OLAY: Record<string, string> = {
  kizginlik: 'Kızgınlık', tohumlama: 'Tohumlama', gebelik_kontrol: 'Gebelik kontrolü', dogum: 'Doğum', yavru_atma: 'Yavru atma',
  kuruya_cikarma: 'Kuruya çıkarma', sutten_kesme: 'Sütten kesme', veteriner_muayene: 'Veteriner muayenesi',
};
const KOOP: Record<string, string> = { acilis: 'Açılış bakiyesi', sut: 'Süt alacağı', yem: 'Yem borcu', tahsil: 'Tahsilat', odeme: 'Ödeme', kesinti: 'Kesinti', mahsup: 'Mahsup' };
const URUN: Record<string, string> = { sut: 'Süt', sut_yemi: 'Süt yemi', besi_yemi: 'Besi yemi', buzagi_yemi: 'Buzağı yemi', dana_bicak: 'Dana bıçak' };
const ROL: Record<string, string> = { sahip: 'sahip', yonetici: 'yönetici', personel: 'personel' };
/** Düzenlemede gösterilecek alan adları (listede olmayanlar sayılmaz) */
const ALAN: Record<string, string> = {
  kupe: 'küpe', isim: 'isim', cinsiyet: 'cinsiyet', dogum_tarihi: 'doğum tarihi', irk: 'ırk', laktasyon: 'sağmal/kuru', saglik: 'sağlık',
  anne_id: 'anne', amac: 'amaç', notlar: 'not', foto_yolu: 'fotoğraf', kupe_gecici: 'küpe durumu',
  sabah_l: 'sabah', aksam_l: 'akşam', toplam_l: 'toplam', buzagi_l: 'buzağıya', harici_l: 'eve/dışarı', dokulen_l: 'dökülen', ilacli_l: 'ilaçlı',
  baslik: 'iş', aciklama: 'açıklama', atanan: 'kime', son_tarih: 'son tarih', baslangic: 'başlangıç', oncelik: 'öncelik', tekrar: 'tekrar', animal_id: 'hayvan',
  ad: 'ad', il: 'il', ilce: 'ilçe', mahalle: 'köy/mahalle', min_stok_kg: 'en az stok', torba_kg: 'torba ağırlığı', aktif: 'durum',
};
const degisen = (e: Record<string, unknown> | null, y: Record<string, unknown> | null) =>
  !e || !y ? [] : Object.keys(ALAN).filter((k) => k in y && JSON.stringify(e[k] ?? null) !== JSON.stringify(y[k] ?? null)).map((k) => ALAN[k]);
const alanlar = (L: string[]) => (L.length ? 'Değişen: ' + L.join(', ') : undefined);

export function islemMetni(r: DenetimSatiri, c: IslemBaglam): IslemMetni {
  const y = r.yeni ?? {}, e = r.eski ?? {}, v = r.islem === 'DELETE' ? e : y;
  const hay = (id: unknown) => c.kupe(s(id)) ?? s(v.kupe) ?? 'hayvan';
  const ekle = r.islem === 'INSERT', sil = r.islem === 'DELETE';
  switch (r.tablo) {
    case 'animals': {
      const k = s(v.kupe) || 'hayvan';
      if (ekle) return { tur: 'hayvan', baslik: `Hayvan eklendi: ${k}${y.isim ? ` (${s(y.isim)})` : ''}`, detay: `Doğum tarihi ${tarihMetni(y.dogum_tarihi)}` };
      if (sil) return { tur: 'hayvan', baslik: `Hayvan kaydı silindi: ${k}`, geriAlma: true };
      if (e.yasam !== y.yasam) return y.yasam === 'Aktif'
        ? { tur: 'hayvan', baslik: `Hayvan çıkışı geri alındı: ${k}`, geriAlma: true }
        : { tur: 'hayvan', baslik: `Hayvan çıkışı: ${k} – ${s(y.yasam)}`, detay: [tarihMetni(y.cikis_tarihi), s(y.cikis_nedeni)].filter(Boolean).join(' • ') || undefined };
      const d = degisen(e, y);
      if (d.length === 1 && d[0] === 'fotoğraf') return { tur: 'hayvan', baslik: `Fotoğraf ${y.foto_yolu ? 'eklendi' : 'kaldırıldı'}: ${k}` };
      return { tur: 'hayvan', baslik: `Hayvan bilgisi düzenlendi: ${k}`, detay: alanlar(d) };
    }
    case 'breeding_events': {
      const o = OLAY[s(v.olay)] ?? 'Üreme kaydı';
      if (sil) return { tur: 'ureme', baslik: `${o} kaydı silindi: ${hay(v.animal_id)}`, geriAlma: true };
      const sonuc = v.olay === 'gebelik_kontrol' && v.sonuc ? ` – ${s(v.sonuc)}` : '';
      return { tur: 'ureme', baslik: `${o}${ekle ? '' : ' düzeltildi'}: ${hay(v.animal_id)}${sonuc}`, detay: [tarihMetni(v.tarih), v.boga ? `Boğa: ${s(v.boga)}` : ''].filter(Boolean).join(' • ') || undefined };
    }
    case 'finance_entries': {
      const ne = `${v.tur === 'gelir' ? 'Gelir' : 'Gider'}: ${s(v.kategori)} ${Number(v.tutar).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;
      if (sil) return { tur: 'finans', baslik: `${v.tur === 'gelir' ? 'Gelir' : 'Gider'} kaydı silindi: ${s(v.kategori)}`, detay: ne + (v.aciklama ? ` • ${s(v.aciklama)}` : ''), geriAlma: true };
      return { tur: 'finans', baslik: ekle ? ne : `Gelir-gider düzeltildi: ${s(v.kategori)}`, detay: ekle ? (v.aciklama ? s(v.aciklama) : undefined) : alanlar(degisen(e, y)) };
    }
    case 'treatments':
      if (sil) return { tur: 'saglik', baslik: `Tedavi kaydı silindi: ${hay(v.animal_id)}`, geriAlma: true };
      return { tur: 'saglik', baslik: `Tedavi${ekle ? '' : ' düzeltildi'}: ${hay(v.animal_id)} – ${s(v.ilac) || 'ilaç'}`,
        detay: v.sut_bekleme_bitis ? `Süt bekleme ${tarihMetni(v.sut_bekleme_bitis)} tarihine kadar` : undefined };
    case 'milk_days': {
      const t = tarihMetni(v.tarih);
      if (sil) return { tur: 'sut', baslik: `Süt kaydı silindi: ${t}`, geriAlma: true };
      if (ekle) return { tur: 'sut', baslik: `Süt girildi: ${t} – ${sayi(n(y.toplam_l))} L` };
      if (n(e.toplam_l) !== n(y.toplam_l)) return { tur: 'sut', baslik: `Süt kaydı düzeltildi: ${t}`, detay: `${sayi(n(e.toplam_l))} L → ${sayi(n(y.toplam_l))} L` };
      const d = degisen(e, y);
      return { tur: 'sut', baslik: `Süt kaydı düzenlendi: ${t}`, detay: alanlar(d) };
    }
    case 'cow_milk_records': {
      const sg = v.sagim === 'sabah' ? 'sabah' : v.sagim === 'aksam' ? 'akşam' : 'tek sağım';
      const L = (x: unknown) => (x == null ? 'ölçülmedi' : `${sayi(n(x))} L`);
      if (sil) return { tur: 'sut', baslik: `Hayvan süt ölçümü silindi: ${hay(v.animal_id)}`, detay: `${tarihMetni(v.tarih)} ${sg}`, geriAlma: true };
      if (ekle) return { tur: 'sut', baslik: `Süt ölçümü: ${hay(v.animal_id)} – ${L(y.litre)}`, detay: `${tarihMetni(v.tarih)} ${sg}${y.ilacli ? ' • ilaçlı, tanka katılmadı' : ''}` };
      return { tur: 'sut', baslik: `Süt ölçümü düzeltildi: ${hay(v.animal_id)}`, detay: `${tarihMetni(v.tarih)} ${sg}: ${L(e.litre)} → ${L(y.litre)}` };
    }
    case 'milk_deliveries':
      if (sil) return { tur: 'sut', baslik: `Süt teslimi silindi: ${tarihMetni(v.tarih)}`, geriAlma: true };
      return { tur: 'sut', baslik: `Süt teslim edildi${ekle ? '' : ' (düzeltme)'}: ${tarihMetni(v.tarih)}`,
        detay: `${sayi(n(v.kabul_kg || v.teslim_kg))} L${v.tutar ? ' • ' + tl(n(v.tutar)) : ''}${v.alici ? ' • ' + s(v.alici) : ''}` };
    case 'price_entries':
      return { tur: 'fiyat', baslik: `Fiyat ${sil ? 'silindi' : ekle ? 'girildi' : 'düzeltildi'}: ${URUN[s(v.urun)] ?? s(v.urun)}`,
        detay: `${tl(n(v.fiyat))}${v.urun === 'sut' || v.urun === 'dana_bicak' ? '/kg' : '/torba'} • ${tarihMetni(v.gecerlilik)} itibarıyla`, geriAlma: sil };
    case 'coop_ledger': {
      const t = KOOP[s(v.tur)] ?? 'Cari kaydı';
      if (ekle && y.ters_kayit_id) return { tur: 'finans', baslik: `Cari kaydı iptal edildi: ${t}`, detay: `${tl(Math.abs(n(y.tutar)))} • ${tarihMetni(y.tarih)}`, geriAlma: true };
      return { tur: 'finans', baslik: `${t}${sil ? ' silindi' : ekle ? '' : ' düzeltildi'}: ${tl(Math.abs(n(v.tutar)))}`,
        detay: [tarihMetni(v.tarih), s(v.aciklama)].filter(Boolean).join(' • ') || undefined, otomatik: v.kaynak_tablo === 'stock_movements', geriAlma: sil };
    }
    case 'coop_month_close': {
      const ay = s(v.ay).slice(0, 7);
      const [yy, mm] = ay.split('-').map(Number);
      const ad = yy ? new Date(yy, mm - 1, 1).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }) : '';
      const acildi = !sil && y.durum && y.durum !== 'kapali' && e.durum === 'kapali';
      return { tur: 'finans', baslik: `${acildi || sil ? 'Ay yeniden açıldı' : 'Ay kapatıldı'}: ${ad}`, detay: s(v.gerekce) || undefined, geriAlma: !!(acildi || sil) };
    }
    case 'feeds':
      return { tur: 'yem', baslik: `${ekle ? 'Yeni yem tanımlandı' : sil ? 'Yem silindi' : 'Yem bilgisi düzenlendi'}: ${s(v.ad)}`, detay: ekle ? undefined : alanlar(degisen(e, y)) };
    case 'stock_movements': {
      const ad = c.yem(s(v.feed_id)) ?? 'yem';
      const kg = `${nf(Math.abs(n(v.kg)))} kg`;
      if (ekle && y.ters_kayit_id) return { tur: 'yem', baslik: `Yem hareketi iptal edildi: ${ad}`, detay: kg, geriAlma: true };
      if (v.tur === 'tuketim') return { tur: 'yem', baslik: `Günlük yem tüketimi: ${ad}`, detay: `${kg} • ${tarihMetni(v.tarih)}`, otomatik: true };
      const t = v.tur === 'alim' ? 'Yem alımı' : v.tur === 'duzeltme' ? 'Yem sayımı (düzeltme)' : v.tur === 'fire' ? 'Yem firesi' : v.tur === 'iade' ? 'Yem iadesi' : 'Yem hareketi';
      return { tur: 'yem', baslik: `${t}${sil ? ' silindi' : ''}: ${ad}`,
        detay: [kg, v.torba_adet ? `${sayi(n(v.torba_adet))} torba` : '', v.tedarikci ? s(v.tedarikci) : '', tarihMetni(v.tarih)].filter(Boolean).join(' • '), geriAlma: sil };
    }
    case 'rations': case 'ration_items': return { tur: 'yem', baslik: 'Rasyon değiştirildi', detay: v.grup_adi ? s(v.grup_adi) : undefined };
    case 'tasks': {
      const b = s(v.baslik);
      if (ekle) return y.onceki_id ? { tur: 'gorev', baslik: `Tekrarlayan görev yenilendi: ${b}`, otomatik: true } : { tur: 'gorev', baslik: `Görev verildi: ${b}`, detay: y.son_tarih ? `Son tarih ${tarihMetni(y.son_tarih)}` : undefined };
      if (e.durum !== y.durum) {
        if (y.durum === 'yapildi') return { tur: 'gorev', baslik: `Görev yapıldı: ${b}`, detay: s(y.yapildi_not) || undefined };
        if (y.durum === 'iptal') return { tur: 'gorev', baslik: `Görev iptal edildi: ${b}`, detay: s(y.iptal_gerekce) || undefined, geriAlma: true };
        return { tur: 'gorev', baslik: `Görev geri alındı: ${b}`, geriAlma: true };
      }
      return { tur: 'gorev', baslik: `Görev düzenlendi: ${b}`, detay: alanlar(degisen(e, y)) };
    }
    case 'farm_members': {
      const ad = s(v.ad_soyad) || 'kullanıcı';
      if (ekle) return { tur: 'ayar', baslik: `Kullanıcı eklendi: ${ad} (${ROL[s(y.rol)] ?? s(y.rol)})` };
      if (e.aktif !== y.aktif) return { tur: 'ayar', baslik: `Kullanıcı ${y.aktif ? 'yeniden etkinleştirildi' : 'pasifleştirildi'}: ${ad}`, geriAlma: !y.aktif };
      if (e.rol !== y.rol) return { tur: 'ayar', baslik: `Kullanıcının rolü değişti: ${ad}`, detay: `${ROL[s(e.rol)] ?? ''} → ${ROL[s(y.rol)] ?? ''}` };
      return { tur: 'ayar', baslik: `Kullanıcı bilgisi düzenlendi: ${ad}` };
    }
    case 'farms': return { tur: 'ayar', baslik: ekle ? `İşletme kuruldu: ${s(y.ad)}` : 'İşletme bilgileri değiştirildi', detay: ekle ? undefined : alanlar(degisen(e, y)) };
    case 'farm_settings': {
      const D: string[] = [];
      if (e.gorev_acik !== undefined && e.gorev_acik !== y.gorev_acik) D.push(`Görev atama ${y.gorev_acik ? 'açıldı' : 'kapatıldı'}`);
      if (e.gorev_foto !== undefined && e.gorev_foto !== y.gorev_foto) D.push(`İş bitince fotoğraf: ${({ kapali: 'kapalı', istege: 'isteğe bağlı', zorunlu: 'zorunlu' } as Record<string, string>)[s(y.gorev_foto)] ?? s(y.gorev_foto)}`);
      if (e.sut_takip !== y.sut_takip && !ekle) D.push(`Süt takibi: ${y.sut_takip === 'hayvan' ? 'hayvan bazlı' : 'tank bazlı'}`);
      if (e.sagim_sayisi !== undefined && e.sagim_sayisi !== y.sagim_sayisi && !ekle) D.push(`Sağım: ${Number(y.sagim_sayisi) === 1 ? 'günde tek sağım' : 'sabah ve akşam'}`);
      if (e.olcum_gunu !== undefined && e.olcum_gunu !== y.olcum_gunu && !ekle) D.push(`İnek inek ölçüm: ${y.olcum_gunu == null ? 'her gün' : 'haftada bir, ' + (['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'][Number(y.olcum_gunu)] ?? '')}`);
      if (e.besi_hedef_kg !== undefined && e.besi_hedef_kg !== y.besi_hedef_kg && !ekle) D.push(y.besi_hedef_kg == null ? 'Besi hedef ağırlığı kaldırıldı' : `Besi hedef ağırlığı: ${e.besi_hedef_kg ?? '–'} → ${y.besi_hedef_kg} kg`);
      if (e.personel_cikis !== undefined && e.personel_cikis !== y.personel_cikis && !ekle) D.push(`Personelin sürüden çıkarması ${y.personel_cikis ? 'açıldı' : 'kapatıldı'}`);
      if (e.yem_takip !== y.yem_takip && !ekle) D.push(`Yem takibi: ${y.yem_takip === 'hayvan' ? 'hayvan bazlı' : 'grup bazlı'}`);
      if (!ekle && e.ureme && y.ureme && JSON.stringify(e.ureme) !== JSON.stringify(y.ureme)) {
        const ad: Record<string, string> = { tohumYasAy: 'tohumlama yaşı', dongu: 'kızgınlık döngüsü', kontrolGun: 'gebelik kontrolü', gebelik: 'gebelik süresi', kuruOnce: 'kuruya çıkarma', dinlenme: 'dinlenme', sutKesmeGun: 'sütten kesme', sorunluEsik: 'sorunlu eşiği' };
        const eu = e.ureme as Record<string, unknown>, yu = y.ureme as Record<string, unknown>;
        const f = Object.keys(ad).filter((k) => yu[k] !== undefined && eu[k] !== yu[k]).map((k) => `${ad[k]} ${eu[k] ?? '–'} → ${yu[k]}`);
        D.push('Üreme süreleri değişti' + (f.length ? ': ' + f.join(', ') : ''));
      }
      return D.length ? { tur: 'ayar', baslik: D[0], detay: D.slice(1).join(' • ') || undefined } : { tur: 'ayar', baslik: 'İşletme ayarları değiştirildi' };
    }
    default: return { tur: 'ayar', baslik: `Kayıt ${ekle ? 'eklendi' : sil ? 'silindi' : 'değiştirildi'} (${r.tablo})` };
  }
}

/** Anlamsız güncellemeleri ele: yalnız iç alanlar (güncelleme zamanı, sürüm) değişmişse göstermeye gerek yok */
export function anlamli(r: DenetimSatiri): boolean {
  if (r.islem !== 'UPDATE' || !r.eski || !r.yeni) return true;
  const ic = new Set(['updated_at', 'updated_by', 'version']);
  return Object.keys(r.yeni).some((k) => !ic.has(k) && JSON.stringify(r.eski![k] ?? null) !== JSON.stringify(r.yeni![k] ?? null));
}

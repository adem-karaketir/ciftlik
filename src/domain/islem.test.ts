import { describe, expect, it } from 'vitest';
import { anlamli, islemMetni, type DenetimSatiri } from './islem';

const c = { kupe: (id: string) => (id === 'a1' ? 'TR34 0001 (Sarıkız)' : undefined), yem: (id: string) => (id === 'y1' ? 'Süt yemi' : undefined) };
const r = (tablo: string, islem: DenetimSatiri['islem'], yeni: Record<string, unknown> | null, eski: Record<string, unknown> | null = null): DenetimSatiri =>
  ({ id: 1, tablo, islem, yeni, eski, kullanici: 'u', zaman: new Date() });

describe('işlem geçmişi metinleri', () => {
  it('hayvan, üreme, süt', () => {
    expect(islemMetni(r('animals', 'INSERT', { kupe: 'TR34 0099', isim: 'Pamuk', dogum_tarihi: '2026-12-03' }), c).baslik).toBe('Hayvan eklendi: TR34 0099 (Pamuk)');
    expect(islemMetni(r('animals', 'UPDATE', { kupe: 'TR1', yasam: 'Satıldı' }, { kupe: 'TR1', yasam: 'Aktif' }), c).baslik).toBe('Hayvan çıkışı: TR1 – Satıldı');
    expect(islemMetni(r('animals', 'UPDATE', { kupe: 'TR1', yasam: 'Aktif', isim: 'B', irk: 'X' }, { kupe: 'TR1', yasam: 'Aktif', isim: 'A', irk: 'X' }), c).detay).toBe('Değişen: isim');
    expect(islemMetni(r('breeding_events', 'INSERT', { animal_id: 'a1', olay: 'tohumlama', tarih: '2026-12-04' }), c).baslik).toBe('Tohumlama: TR34 0001 (Sarıkız)');
    const s = islemMetni(r('milk_days', 'UPDATE', { tarih: '2026-12-03', toplam_l: 405 }, { tarih: '2026-12-03', toplam_l: 398 }), c);
    expect(s.baslik).toBe('Süt kaydı düzeltildi: 3 Aralık');
    expect(s.detay).toBe('398 L → 405 L');
    expect(islemMetni(r('cow_milk_records', 'INSERT', { animal_id: 'a1', tarih: '2026-12-04', sagim: 'sabah', litre: 14.5, ilacli: true }), c))
      .toMatchObject({ baslik: 'Süt ölçümü: TR34 0001 (Sarıkız) – 14,5 L', detay: '4 Aralık sabah • ilaçlı, tanka katılmadı' });
    expect(islemMetni(r('cow_milk_records', 'UPDATE', { animal_id: 'a1', tarih: '2026-12-04', sagim: 'aksam', litre: null }, { animal_id: 'a1', tarih: '2026-12-04', sagim: 'aksam', litre: 12 }), c).detay)
      .toBe('4 Aralık akşam: 12 L → ölçülmedi');
  });
  it('yem, cari, görev; otomatik ve geri alma işaretleri', () => {
    expect(islemMetni(r('stock_movements', 'INSERT', { feed_id: 'y1', tur: 'tuketim', kg: -180, tarih: '2026-12-03' }), c)).toMatchObject({ baslik: 'Günlük yem tüketimi: Süt yemi', otomatik: true });
    expect(islemMetni(r('stock_movements', 'INSERT', { feed_id: 'y1', tur: 'alim', kg: 500, ters_kayit_id: 'x' }), c)).toMatchObject({ baslik: 'Yem hareketi iptal edildi: Süt yemi', geriAlma: true });
    expect(islemMetni(r('coop_ledger', 'INSERT', { tur: 'tahsil', tutar: 2500, tarih: '2026-12-01' }), c).baslik).toBe('Tahsilat: ₺2.500,00');
    expect(islemMetni(r('tasks', 'UPDATE', { baslik: 'Ahırı temizle', durum: 'yapildi', yapildi_not: 'Tamam' }, { baslik: 'Ahırı temizle', durum: 'bekliyor' }), c))
      .toMatchObject({ baslik: 'Görev yapıldı: Ahırı temizle', detay: 'Tamam' });
    expect(islemMetni(r('tasks', 'INSERT', { baslik: 'Yem karıştır', onceki_id: 'x' }), c).otomatik).toBe(true);
    expect(islemMetni(r('farm_members', 'UPDATE', { ad_soyad: 'Hasan', aktif: false, rol: 'personel' }, { ad_soyad: 'Hasan', aktif: true, rol: 'personel' }), c).baslik).toBe('Kullanıcı pasifleştirildi: Hasan');
  });
  it('ayar değişikliği adıyla yazılır', () => {
    expect(islemMetni(r('farm_settings', 'UPDATE', { gorev_acik: true, gorev_foto: 'zorunlu', sut_takip: 'tank' }, { gorev_acik: true, gorev_foto: 'kapali', sut_takip: 'tank' }), c).baslik).toBe('İş bitince fotoğraf: zorunlu');
    expect(islemMetni(r('farm_settings', 'UPDATE', { gorev_acik: false, sut_takip: 'hayvan' }, { gorev_acik: true, sut_takip: 'tank' }), c)).toMatchObject({ baslik: 'Görev atama kapatıldı', detay: 'Süt takibi: hayvan bazlı' });
  });
  it('yalnız iç alanı değişen güncelleme gösterilmez', () => {
    expect(anlamli(r('animals', 'UPDATE', { kupe: 'A', updated_at: '2', version: 2 }, { kupe: 'A', updated_at: '1', version: 1 }))).toBe(false);
    expect(anlamli(r('animals', 'UPDATE', { kupe: 'B', version: 2 }, { kupe: 'A', version: 1 }))).toBe(true);
  });
});

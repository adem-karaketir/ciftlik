/**
 * Kooperatif işlemlerinin hata metinleri (Sürüm 4.47: döngüsel içe aktarmayı kaldırmak için koopKaynak.ts'ten ayrıldı;
 * koopKaynak.ts bunları aynen dışa verir).
 */
export const KOOP_EK = 'Kooperatif eki (SQL) henüz çalıştırılmamış. Supabase SQL Editor\'de 20261231000001_kooperatif.sql dosyasını çalıştırın.';
export const CALISAN_EK = 'Çalışan hesapları için Supabase SQL Editor\'de 20270105000001_kooperatif_calisan.sql (37. dosya) çalıştırılmalı.';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function koopHata(e: any): string {
  const m = String(e?.message ?? '');
  if (/koop_calisan|koop_uye_ata|toplayici_id/.test(m) && (e?.code === 'PGRST202' || e?.code === '42703' || /does not exist|schema cache|could not find/i.test(m))) return CALISAN_EK;
  if (e?.code === 'PGRST202' || e?.code === 'PGRST205' || /kooperatif_/.test(m) && /does not exist|schema cache/.test(m)) return KOOP_EK;
  if (/gerekçe|İtiraz bulunamadı/.test(m)) return m;
  if (e?.code === '23505') return 'Bu üye no zaten kayıtlı. Başka bir numara yazın.';
  // Sürüm 4.71: güncellenen/silinen satır yok (yetki kuralı engelledi ya da kayıt başka yerden silindi)
  if (e?.code === 'PGRST116') return 'Kaydedilmedi. Bu işlem için yetkiniz olmayabilir ya da kayıt silinmiş olabilir. Sayfayı yenileyip bakın.';
  if (/row-level|permission denied/i.test(m)) return 'Bu işlem için yetkiniz yok.';
  // Veritabanının Türkçe açıklamalı hataları olduğu gibi gösterilir (Sürüm 3.91: toplayıcı ve çalışan kuralları)
  if (['42501', 'P0001', 'P0002', '22023', '23503', '54000'].includes(e?.code) && m && !/violates|constraint|function|column/i.test(m)) return m;
  if (e?.code === '42501') return 'Bu işlem için yetkiniz yok.';
  if (e?.code === '23514') return 'Değer geçersiz (ör. kilo 0\'dan büyük olmalı, tarih ileri olamaz).';
  if (/fetch|network/i.test(m)) return 'İnternet bağlantısı yok. Bağlantı gelince yeniden deneyin.';
  return m || 'Beklenmeyen bir hata oldu.';
}

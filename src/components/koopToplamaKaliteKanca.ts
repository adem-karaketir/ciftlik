/** Sürüm 4.58: toplamada kalite – ayar ve son 7 günün kayıtları (Süt alımı ve Özet); 4.62: antibiyotik hızlı testi */
import { useCallback, useEffect, useState } from 'react';
import { addDays, isoD, today } from '../lib/format';
import { agHatasiMi } from '../lib/baglanti';
import { kaliteAyarGetir, kaliteAyarKaydet, kaliteKayitlari, kaliteYaz, VARSAYILAN_AYAR } from '../data/koopToplamaKalite';
import { kaliteHaritasi, type KaliteAyar, type ToplamaKalite } from '../domain/toplamaKalite';

const hataYazi = (e: unknown) => (agHatasiMi(e) ? 'İnternet bağlantısı yok. Kalite kaydı için bağlantı gerekir.' : e instanceof Error ? e.message : 'Kaydedilemedi.');

/** Ayar + son 7 günün kayıtları. ayar null: 68. dosya henüz çalıştırılmadı */
export function useToplamaKalite(koopId: string, demo: boolean) {
  const [ayar, setAyar] = useState<KaliteAyar | null>(demo ? VARSAYILAN_AYAR : null);
  const [kayit, setKayit] = useState<ToplamaKalite[]>([]);
  const [yuklendi, setYuklendi] = useState(false);
  const yenile = useCallback(async () => {
    try {
      const a = await kaliteAyarGetir(koopId, demo);
      setAyar(a);
      setKayit(a?.acik ? await kaliteKayitlari(koopId, isoD(addDays(today(), -7)), demo, a.antibiyotik !== undefined) : []);
    } catch { /* gösterilecek bir şey yok; özellik görünmez */ }
    setYuklendi(true);
  }, [koopId, demo]);
  useEffect(() => { void yenile(); }, [yenile]);
  const ayarKaydet = async (a: KaliteAyar): Promise<string | null> => {
    try { await kaliteAyarKaydet(koopId, a, demo); await yenile(); return null; } catch (e) { return hataYazi(e); }
  };
  const yaz = async (k: ToplamaKalite, yazan?: string): Promise<string | null> => {
    try { await kaliteYaz(koopId, k, demo, yazan, ayar?.antibiyotik !== undefined); await yenile(); return null; } catch (e) { return hataYazi(e); }
  };
  return { ayar, kayit, yuklendi, harita: kaliteHaritasi(kayit), ayarKaydet, yaz };
}


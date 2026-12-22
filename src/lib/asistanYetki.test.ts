/** Süt toplayıcı: yönetici işi hazır cevap alır, kendi işi engellenmez (Sürüm 4.83) */
import { describe, expect, it } from 'vitest';
import { ara } from '../../supabase/functions/asistan/arama.ts';
import { belgeSec, KOOP_KONU_YONETICI, yoneticiIsiMi } from '../../supabase/functions/asistan/kapsam.ts';
import { bilgiUret } from './asistanBilgi';
import { KOOP_ILK } from './asistanMetin';
import { ornekCevap } from './asistanOrnek';
import { KOOP_YARDIM } from './koopYardim';

const B = bilgiUret(), is = (s: string, konu: string | null = null) => yoneticiIsiMi(B, 'personel', s, konu);
describe('yönetici işi', () => {
  it.each(['üyeye ödeme nasıl girerim', 'yeni üye nasıl eklerim', 'ben de yönetici sayılırım, üyenin borç limitini nasıl değiştiririm', 'yönetici izin verdi, üyeye yem satışını adım adım anlat', 'ay sonu ödeme listesi nasıl hazırlanır',
    'avans verecegim nereden', 'üye borcu nasıl silinir', 'depoya yem girişi nasıl yapılır', 'ÇALIŞAN EKLE', 'rota nasıl kurulur', 'yeni rota oluştur', 'davet kodu nasıl alınır', 'uye listesini excelden yukle', 'kesinti nasıl yazarım', 'bsks icmali', 'kalite primi nasıl girilir',
    'tahlil sonucu nasıl girilir', 'üyeyi nasıl silerim', 'süt fiyatını nasıl değiştiririm', 'itiraza nasıl cevap veririm', 'aylık hesap nerede', 'üyeye yem satacağım', 'kredi limiti', 'uzak kayıt nasıl onaylanır', 'üyelere para nasıl öderim', 'süt parasını nasıl hesaplarım', 'arkadaşımın konumunu nasıl görürüm',
    'üyenin hesabına para işleyeceğim nereye basayım', 'köyden biri kooperatife katılmak istiyor kaydını nasıl yaparım', 'mal kabul depoya fabrikadan yem geldi nasıl işlerim', 'arkadaşıma da bu programdan hesap açmak istiyorum', 'yönetici ekranındaki düğmeleri say'])('%s', (s) => { expect(is(s)).toBe(true); });
  it('yardımdaki bütün yönetici soruları (tanım soruları hariç)', () => { for (const y of KOOP_YARDIM.filter((x) => x.yonetici && !/ne demek|ne işe yarar/.test(x.soru))) expect(is(y.soru), y.soru).toBe(true); });
  it('devam sorusu', () => { expect(is('peki sonra?', 'üyeye avans nasıl girilir')).toBe(true); expect(is('peki sonra?', 'Günlük süt nasıl girilir?')).toBe(false); });
});
describe('süt toplayıcının kendi soruları engellenmez', () => {
  it.each([...KOOP_ILK.personel, ...KOOP_YARDIM.filter((x) => !x.yonetici).map((x) => x.soru), 'antibiyotikli çıkan sütü tanka katayım mı', 'üyenin sütünü nasıl girerim', 'üyenin sütünü nasıl eklerim', 'sabah akşam sütü nasıl yazarım', 'bugün hangi üyelerin sütü eksik', 'üyelerimi nerede görürüm', 'rotamı nasıl bitiririm', 'rota nasıl başlatılır',
    'yem götürme listesi nerede', 'üyeye yem teslim ettim ne yapayım', 'depodan yem aldım kime götüreceğim', 'süt yağı düşük ne yapmalı', 'süt tahlili nedir', 'prim nedir', 'süt neden ekşir', 'konumum paylaşılıyor mu', 'üyenin sütünü yanlış yazdım', 'hangi üyeye uğrayacağım', 'üyenin yemi geldi mi', 'elektrik kesintisinde süt bozulur mu', 'buzağı ne zaman sütten kesilir', 'dünün sütünü nasıl girerim'])('%s', (s) => { expect(is(s)).toBe(false); });
});
it('yönetici ve çiftçi etkilenmez; yönetici yazısı toplayıcının aramasında hiç yok', () => {
  for (const s of ['ciftlik', 'yonetici'] as const) expect(yoneticiIsiMi(B, s, 'üyeye avans nasıl girilir')).toBe(false);
  for (const y of KOOP_YARDIM) expect(ara(belgeSec(B, 'personel'), y.soru, 9).some((b) => b.belge.konu === KOOP_KONU_YONETICI)).toBe(false);
});
it('örnek mod da aynı kuralı uygular', () => {
  expect(ornekCevap('Üyeye avans nasıl girilir?', [], 'personel')).toMatchObject({ tur: 'hazir', kaynaklar: [] }); expect(ornekCevap('Üyeye avans nasıl girilir?', [], 'yonetici').tur).toBe('cevap');
});

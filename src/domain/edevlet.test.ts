import { describe, expect, it } from 'vitest';
import { asiAdi, asiTuruBul, edevletOku, irkEsle } from './edevlet';

// iPhone Safari'de "Tümünü seç → Kopyala" ile gelen biçim (etiket ve değer ayrı satırlarda)
const SATIRLI = `Sorgulanan küpe numarasına sahip büyükbaş hayvana ait bilgiler aşağıda görüntülenmektedir.
Büyükbaş Hayvan Bilgileri
Küpe No
TR500000542986
Doğum Tarihi
23/01/2019
Irkı
Simental
Türü
Sığır
Cinsiyeti
Dişi
Durumu
Canlı
Son Aşı Bilgileri
Aşı Tarihi	Aşı Grubu
16/09/2026	ŞAP
17/03/2026	ŞAP
29/04/2021	LSD
05/06/2020	LSD
16/09/2026	BRUCELLA
15/04/2019	BRUCELLA
Bu hizmeti e-Devlet Kapısı mobil uygulamasından kullanmak ister misiniz?
e-Devlet Uygulamasında Aç`;

// Masaüstü tarayıcıda tablo satırları sekmeyle gelir
const SEKMELI = 'Küpe No\tTR 50 0000542986\r\nDoğum Tarihi\t23.01.2019\r\nIrkı\tHOLŞTAYN\r\nCinsiyeti\tErkek\r\nDurumu\tKesildi\r\n';

describe('e-Devlet sorgu sonucu okuma', () => {
  it('satırlı biçimi okur', () => {
    const r = edevletOku(SATIRLI)!;
    expect(r.kupe).toBe('TR500000542986');
    expect(r.dob).toEqual(new Date(2019, 0, 23));
    expect(r.irk).toBe('Simental');
    expect(r.tur).toBe('Sığır');
    expect(r.cins).toBe('D');
    expect(r.durum).toBe('Canlı');
    expect(r.asilar).toHaveLength(6);
    expect(r.asilar[0].tarih).toEqual(new Date(2026, 8, 16));
    expect(r.asilar.map((a) => a.grup)).toEqual(['ŞAP', 'BRUCELLA', 'ŞAP', 'LSD', 'LSD', 'BRUCELLA']);
  });
  it('sekmeli biçimi, boşluklu küpeyi ve noktalı tarihi okur', () => {
    const r = edevletOku(SEKMELI)!;
    expect(r.kupe).toBe('TR500000542986');
    expect(r.dob).toEqual(new Date(2019, 0, 23));
    expect(r.irk).toBe('Holstein');
    expect(r.cins).toBe('E');
    expect(r.durum).toBe('Kesildi');
    expect(r.asilar).toEqual([]);
  });
  it('alakasız metinde null döner', () => {
    expect(edevletOku('merhaba dünya')).toBeNull();
    expect(edevletOku('')).toBeNull();
  });
  it('aynı aşı iki kez yapıştırılırsa bir kez sayılır, geçersiz tarih atlanır', () => {
    const r = edevletOku('Küpe No TR12345678\nAşı Tarihi Aşı Grubu\n01/02/2024 ŞAP\n01/02/2024 ŞAP\n31/02/2024 LSD')!;
    expect(r.asilar).toHaveLength(1);
  });
  it('ırk eşleme', () => {
    expect(irkEsle('SİMENTAL')).toBe('Simental');
    expect(irkEsle('Esmer')).toBe('Montofon (Esmer)');
    expect(irkEsle('Siyah Alaca')).toBe('Holstein');
    expect(irkEsle('KÜLTÜR MELEZİ')).toBe('Melez');
    expect(irkEsle('zavot')).toBe('Zavot');
  });
  it('aşı grubunu işletmenin aşı türüne eşler', () => {
    const t = [{ id: '1', ad: 'Şap' }, { id: '2', ad: 'Nodüler ekzantem (LSD)' }, { id: '3', ad: 'Brusella' }];
    expect(asiTuruBul('ŞAP', t)?.id).toBe('1');
    expect(asiTuruBul('LSD', t)?.id).toBe('2');
    expect(asiTuruBul('BRUCELLA', t)?.id).toBe('3');
    expect(asiTuruBul('KUDUZ', t)).toBeUndefined();
    expect(asiAdi('BRUCELLA')).toBe('Brusella');
    expect(asiAdi('KUDUZ AŞISI')).toBe('Kuduz aşısı');
  });
});

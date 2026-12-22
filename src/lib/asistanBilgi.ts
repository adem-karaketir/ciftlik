/**
 * Agrovia AI'nın bilgi kaynağı: bilgi bankası, yardım soruları, sözlük ve başlangıç rehberi tek biçime (Belge) çevrilir.
 * Sunucu işlevi bunu supabase/functions/asistan/bilgi.json olarak okur (`npm run ai:bilgi` üretir); örnek modda doğrudan
 * buradan alınır. Metin değişip dosya yenilenmezse asistanBilgi.test.ts hata verir.
 * Kooperatif yardımı (koopYardim.ts) Faz 1'de bilerek yoktur.
 */
import type { Belge } from '../../supabase/functions/asistan/arama.ts';
import { BILGI, bilgiKatAd } from './bilgi';
import { REHBER, SOZLUK, YARDIM } from './yardim';

export function bilgiUret(): Belge[] {
  const makale = BILGI.map((m): Belge => ({
    id: 'bilgi-' + m.id, tur: 'bilgi', baslik: m.baslik, adres: '/bilgi/' + m.id, konu: bilgiKatAd(m.kat), etiket: m.etiket, ozet: m.ozet,
    bolumler: m.bolumler.map((b) => ({
      baslik: b.baslik,
      metin: [...b.maddeler, ...(b.tablo ? b.tablo.satirlar.map((s) => s.map((h, i) => (i ? `${b.tablo!.basliklar[i]} ${h}` : h)).join(', ')) : [])].join('\n'),
    })),
  }));
  const yardim = YARDIM.flatMap((k) => k.nasil.map((n, i): Belge => ({
    id: `yardim-${k.id}-${i + 1}`, tur: 'yardim', baslik: n.soru, adres: '/yardim?konu=' + k.id, konu: k.baslik, etiket: [k.baslik], ozet: '',
    bolumler: [{ baslik: 'Uygulamada yapılışı', metin: n.adimlar.join('\n') }],
  })));
  const rehber = REHBER.filter((a) => a.adimlar.length).map((a): Belge => ({
    id: 'rehber-' + a.id, tur: 'rehber', baslik: a.baslik, adres: '/yardim', konu: 'Başlangıç rehberi', etiket: [], ozet: a.ozet,
    bolumler: [{ baslik: 'Uygulamada yapılışı', metin: a.adimlar.join('\n') }],
  }));
  const sozluk = SOZLUK.map(([t, d], i): Belge => ({
    id: `sozluk-${i + 1}`, tur: 'sozluk', baslik: t, adres: '/yardim?konu=sozluk', konu: 'Sözlük', etiket: [], ozet: '', bolumler: [{ baslik: 'Anlamı', metin: d }],
  }));
  return [...makale, ...yardim, ...rehber, ...sozluk];
}
